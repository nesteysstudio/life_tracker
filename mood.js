let moodFormVal = 4;
let moodEnergyVal = 4;
let moodStressVal = 2;
let moodSelectedTags = [];
let moodChartMetric = 'mood'; // 'mood' | 'energy' | 'stress'

// Дыхательный таймер 4-4-4-4
let breathTimer = null;
let breathRunning = false;
let breathPhaseIdx = 0;
let breathSecLeft = 4;
let breathCycles = 0;

const BREATH_PHASES = [
  { label: 'Вдох носом', sec: 4, color: 'var(--mint)' },
  { label: 'Задержка',   sec: 4, color: 'var(--blue)' },
  { label: 'Выдох ртом', sec: 4, color: 'var(--purple)' },
  { label: 'Пауза',      sec: 4, color: 'var(--muted)' }
];

const MOOD_LEVELS = [
  { v: 1, icon: '😫', label: 'Тяжело',   color: 'var(--danger)' },
  { v: 2, icon: '😕', label: 'Так себе', color: 'var(--amber)' },
  { v: 3, icon: '😐', label: 'Ровно',    color: 'var(--blue)' },
  { v: 4, icon: '🙂', label: 'Хорошо',   color: 'var(--mint)' },
  { v: 5, icon: '🤩', label: 'Отлично',  color: 'var(--mint)' }
];

const DEFAULT_MOOD_TAGS = [
  'Работа', 'Отдых', 'Продуктивность', 'Спорт', 'Сон',
  'Деньги', 'Отношения', 'Друзья', 'Погода', 'Дорога / Пробки',
  'Кофеин', 'Усталость', 'Конфликт', 'Болезнь'
];

function updateFloatingMoodBtn() {
  const wrap = document.getElementById('fab-mood-wrap');
  if (!wrap) return;
  wrap.classList.toggle('visible', currentTab === 'spheres' && activeSphere === 'mood');
}

function getAllMoodTags() {
  const custom = Array.isArray(state.customMoodTags) ? state.customMoodTags : [];
  const seen = new Set();
  const out = [];
  custom.concat(DEFAULT_MOOD_TAGS).forEach(t => {
    const clean = String(t || '').trim();
    const key = clean.toLowerCase();
    if (clean && !seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
  });
  return out;
}

function calcMoodEntryScore(m) {
  const mood = Number(m.mood || 3);
  const energy = Number(m.energy || 3);
  const stressInv = 6 - Number(m.stress || 3);
  return Number(((mood + energy + stressInv) / 3).toFixed(1));
}

function getMoodMeta(val) {
  const r = Math.max(1, Math.min(5, Math.round(Number(val) || 3)));
  return MOOD_LEVELS.find(x => x.v === r) || MOOD_LEVELS[2];
}

function getDayMoodSummary(dateKey) {
  const list = (state.moods || []).filter(m => m.date === dateKey);
  if (!list.length) {
    return { count: 0, mood: 0, energy: 0, stress: 0, score: 0, latest: null };
  }
  const sum = list.reduce((acc, item) => {
    acc.mood += Number(item.mood || 0);
    acc.energy += Number(item.energy || 0);
    acc.stress += Number(item.stress || 0);
    return acc;
  }, { mood: 0, energy: 0, stress: 0 });

  const mood = Number((sum.mood / list.length).toFixed(1));
  const energy = Number((sum.energy / list.length).toFixed(1));
  const stress = Number((sum.stress / list.length).toFixed(1));
  const score = Number(((mood + energy + (6 - stress)) / 3).toFixed(1));

  return { count: list.length, mood, energy, stress, score, latest: list[0] };
}

/* --- Шторка чек-ина состояния --- */
function setMoodFormVal(v) {
  moodFormVal = v;
  for (let i = 1; i <= 5; i++) {
    const b = document.getElementById('md-m-' + i);
    if (b) b.classList.toggle('active', i === v);
  }
}

function setMoodEnergyVal(v) {
  moodEnergyVal = v;
  for (let i = 1; i <= 5; i++) {
    const b = document.getElementById('md-e-' + i);
    if (b) b.classList.toggle('active', i === v);
  }
}

function setMoodStressVal(v) {
  moodStressVal = v;
  for (let i = 1; i <= 5; i++) {
    const b = document.getElementById('md-s-' + i);
    if (b) b.classList.toggle('active', i === v);
  }
}

function toggleMoodTag(tag) {
  const idx = moodSelectedTags.indexOf(tag);
  if (idx >= 0) moodSelectedTags.splice(idx, 1);
  else moodSelectedTags.push(tag);
  haptic('light');
  renderMoodTagPicker();
}

function addCustomMoodTag() {
  const name = prompt('Свой фактор / тег (напр. Прогулка, Дедлайн):', '');
  if (!name || !name.trim()) return;
  const clean = name.trim().slice(0, 24);
  if (!Array.isArray(state.customMoodTags)) state.customMoodTags = [];
  if (!state.customMoodTags.some(x => x.toLowerCase() === clean.toLowerCase())) {
    state.customMoodTags.unshift(clean);
  }
  if (!moodSelectedTags.includes(clean)) moodSelectedTags.push(clean);
  DB.save(state);
  renderMoodTagPicker();
}

function renderMoodTagPicker() {
  const box = document.getElementById('md-tags-picker');
  if (!box) return;
  const tags = getAllMoodTags();
  box.innerHTML = tags.map(t => {
    const on = moodSelectedTags.includes(t);
    return `<button type="button" class="tag-pick ${on ? 'active' : ''}" style="${on ? 'background:var(--blue-glow);border-color:var(--blue);color:var(--blue)' : ''}" onclick="toggleMoodTag('${esc(t)}')">${esc(t)}</button>`;
  }).join('') + `<button type="button" class="tag-pick" style="border-style:dashed" onclick="addCustomMoodTag()">+ Свой</button>`;
}

function openMoodModal(opts) {
  const o = opts || {};
  moodSelectedTags = [];
  setMoodFormVal(4);
  setMoodEnergyVal(4);
  setMoodStressVal(2);

  document.getElementById('md-date').value = o.date || selectedDate || todayStr();
  document.getElementById('md-time').value = nowTimeStr();
  document.getElementById('md-note').value = '';
  renderMoodTagPicker();

  document.getElementById('mood-modal').classList.add('open');
}

function closeMoodModal() {
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  document.getElementById('mood-modal').classList.remove('open');
}

function saveMoodFromModal() {
  const date = document.getElementById('md-date').value || selectedDate || todayStr();
  const time = document.getElementById('md-time').value || nowTimeStr();
  const note = document.getElementById('md-note').value.trim();

  if (!Array.isArray(state.moods)) state.moods = [];
  state.moods.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    date,
    time,
    mood: moodFormVal,
    energy: moodEnergyVal,
    stress: moodStressVal,
    tags: moodSelectedTags.slice(),
    note
  });

  closeMoodModal();
  haptic('success');
  saveAndRender();
  showToast('Состояние записано');
}

/* --- Дыхательная пауза 4-4-4-4 --- */
function updateBreathUI() {
  const phaseEl = document.getElementById('md-breath-phase');
  const secEl = document.getElementById('md-breath-sec');
  const btnEl = document.getElementById('md-breath-btn');
  const cycEl = document.getElementById('md-breath-cycles');
  if (!phaseEl || !secEl || !btnEl) return;

  const ph = BREATH_PHASES[breathPhaseIdx] || BREATH_PHASES[0];
  phaseEl.textContent = breathRunning ? ph.label : 'Дыхание 4–4–4–4';
  phaseEl.style.color = breathRunning ? ph.color : 'var(--text)';
  secEl.textContent = breathRunning ? (breathSecLeft + ' с') : 'Антистресс';
  secEl.style.color = breathRunning ? ph.color : 'var(--muted)';
  btnEl.textContent = breathRunning ? 'Стоп' : 'Начать';
  if (cycEl) cycEl.textContent = breathCycles > 0 ? (`Циклов: ${breathCycles}`) : 'Вдох 4с → Пауза 4с → Выдох 4с → Пауза 4с';
}

function toggleBreathTimer() {
  if (breathRunning) {
    breathRunning = false;
    if (breathTimer) { clearInterval(breathTimer); breathTimer = null; }
    breathPhaseIdx = 0;
    breathSecLeft = 4;
    updateBreathUI();
    return;
  }

  breathRunning = true;
  breathPhaseIdx = 0;
  breathSecLeft = BREATH_PHASES[0].sec;
  haptic('light');
  updateBreathUI();

  breathTimer = setInterval(() => {
    breathSecLeft -= 1;
    if (breathSecLeft <= 0) {
      breathPhaseIdx = (breathPhaseIdx + 1) % BREATH_PHASES.length;
      if (breathPhaseIdx === 0) breathCycles += 1;
      breathSecLeft = BREATH_PHASES[breathPhaseIdx].sec;
      haptic('light');
    }
    updateBreathUI();
  }, 1000);
}

function setMoodChartMetric(metric) {
  moodChartMetric = metric;
  renderMoodSphere();
}

/* --- Главный рендер сферы Состояние --- */
function renderMoodSphere() {
  const hasPro = typeof LifeMoodPro !== 'undefined';
  const isPro = hasPro && LifeMoodPro.isProActive();
  const day = getDayMoodSummary(selectedDate);
  const meta = day.count ? getMoodMeta(day.mood) : { icon: '🫥', label: 'Нет отметки', color: 'var(--muted)' };

  const heroEl = document.getElementById('mood-hero-card');
  if (heroEl) {
    const moodPct = Math.round((day.mood / 5) * 100);
    const energyPct = Math.round((day.energy / 5) * 100);
    const stressPct = Math.round((day.stress / 5) * 100);
    const stressColor = day.stress >= 4 ? 'var(--danger)' : (day.stress >= 3 ? 'var(--amber)' : 'var(--mint)');

    heroEl.innerHTML = `
      <div class="fin-hero-top">
        <div>
          <div class="item-sub">${esc(prettyDate(selectedDate))} • ${day.count ? ('отметок: ' + day.count) : 'ещё не отмечено'}</div>
          <div class="fin-flow-val" style="color:${meta.color}">
            ${meta.icon} ${esc(meta.label)}
          </div>
          <div class="item-sub" style="margin-top:2px">
            ${day.count ? ('Индекс ресурса: ' + day.score + ' / 5') : 'Отметьте настроение, энергию и стресс за 5 секунд'}
          </div>
        </div>
        <button class="qdate-btn" style="color:var(--blue);border-color:var(--blue)" onclick="openMoodModal({ date: selectedDate })">+ Чек-ин</button>
      </div>

      <div class="nut-macros-grid">
        <div class="nut-macro-box">
          <div class="bud-top"><span>Настроение</span><b>${day.count ? day.mood : '—'} / 5</b></div>
          <div class="mini-track" style="margin-bottom:0"><div class="mini-fill" style="width:${moodPct}%;background:var(--mint)"></div></div>
        </div>
        <div class="nut-macro-box">
          <div class="bud-top"><span>Энергия</span><b>${day.count ? day.energy : '—'} / 5</b></div>
          <div class="mini-track" style="margin-bottom:0"><div class="mini-fill" style="width:${energyPct}%;background:var(--blue)"></div></div>
        </div>
        <div class="nut-macro-box">
          <div class="bud-top"><span>Стресс</span><b>${day.count ? day.stress : '—'} / 5</b></div>
          <div class="mini-track" style="margin-bottom:0"><div class="mini-fill" style="width:${stressPct}%;background:${stressColor}"></div></div>
        </div>
      </div>
    `;
  }

  // PRO-блоки (индекс выгорания, карта 30/90д, матрица факторов, SOS-дыхание, 3 опоры дня, CSV)
  const proWrap = document.getElementById('mood-pro-sections-wrap');
  if (proWrap) {
    proWrap.innerHTML = hasPro ? LifeMoodPro.renderProSections() : '';
  }

  // Базовое антистресс-дыхание 4-4-4-4 (скрываем в PRO, где есть расширенный блок SOS-дыхания)
  const breathEl = document.getElementById('mood-breath-card');
  if (breathEl) {
    if (isPro) {
      breathEl.style.display = 'none';
    } else {
      breathEl.style.display = 'block';
      const highStress = day.count > 0 && day.stress >= 4;
      breathEl.style.borderLeft = highStress ? '3px solid var(--danger)' : '';
      breathEl.innerHTML = `
        <div class="home-sec-head" style="margin-bottom:0">
          <div>
            <div class="item-title" id="md-breath-phase" style="font-size:15px">Дыхание 4–4–4–4</div>
            <div class="item-sub" id="md-breath-cycles">${highStress ? 'Высокий стресс — сделайте 2–3 цикла дыхания' : 'Вдох 4с → Пауза 4с → Выдох 4с → Пауза 4с'}</div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
            <span id="md-breath-sec" style="font-size:13px;font-weight:800;color:var(--muted)">Антистресс</span>
            <button type="button" id="md-breath-btn" class="qdate-btn" style="color:var(--blue);border-color:var(--blue)" onclick="toggleBreathTimer()">Начать</button>
          </div>
        </div>
      `;
      updateBreathUI();
    }
  }

  // График за 7 дней
  const chartEl = document.getElementById('mood-chart-card');
  if (chartEl) {
    const last7 = getLastNDays(7);
    const points = last7.map(k => {
      const s = getDayMoodSummary(k);
      const val = moodChartMetric === 'energy' ? s.energy : (moodChartMetric === 'stress' ? s.stress : s.mood);
      return { key: k, val, has: s.count > 0 };
    });
    const activePts = points.filter(p => p.has);
    const avg = activePts.length ? (activePts.reduce((a, p) => a + p.val, 0) / activePts.length).toFixed(1) : '—';
    const barColor = moodChartMetric === 'stress' ? 'var(--amber)' : (moodChartMetric === 'energy' ? 'var(--blue)' : 'var(--mint)');

    chartEl.innerHTML = `
      <div class="home-sec-head" style="margin-bottom:8px">
        <div class="item-title" style="font-size:15px">Динамика за 7 дней</div>
        <span class="item-sub">Среднее: <b>${avg}</b> / 5</span>
      </div>
      <div class="seg col-3" style="margin-bottom:10px">
        <button type="button" class="${moodChartMetric === 'mood' ? 'active' : ''}" onclick="setMoodChartMetric('mood')">Настроение</button>
        <button type="button" class="${moodChartMetric === 'energy' ? 'active' : ''}" onclick="setMoodChartMetric('energy')">Энергия</button>
        <button type="button" class="${moodChartMetric === 'stress' ? 'active' : ''}" onclick="setMoodChartMetric('stress')">Стресс</button>
      </div>
      <div class="bar-chart days-7" style="height:105px">
        ${points.map(p => {
          const d = parseDateKey(p.key);
          const h = p.has ? Math.max(14, Math.round((p.val / 5) * 100)) : 5;
          return `<div class="bc-col" onclick="selectDate('${p.key}')">
            <div class="bc-bar-wrap"><div class="bc-bar" style="height:${h}%;background:${p.has ? barColor : 'var(--track)'}"></div></div>
            <span class="bc-lbl">${WEEKDAYS[d.getDay()]}</span>
          </div>`;
        }).join('')}
      </div>
    `;
  }

  // Влияние факторов (тегов)
  const facEl = document.getElementById('mood-factors-card');
  if (facEl) {
    const tagStats = new Map();
    (state.moods || []).forEach(m => {
      const sc = calcMoodEntryScore(m);
      (m.tags || []).forEach(t => {
        if (!tagStats.has(t)) tagStats.set(t, { tag: t, sum: 0, count: 0 });
        const st = tagStats.get(t);
        st.sum += sc;
        st.count += 1;
      });
    });

    const arr = Array.from(tagStats.values())
      .map(x => ({ tag: x.tag, avg: Number((x.sum / x.count).toFixed(1)), count: x.count }))
      .sort((a, b) => b.avg - a.avg);

    if (arr.length) {
      facEl.style.display = 'block';
      facEl.innerHTML = `
        <div class="item-title" style="font-size:15px;margin-bottom:2px">Что влияет на твоё состояние</div>
        <div class="item-sub" style="margin-bottom:10px">Средний индекс ресурса (1–5) по отмеченным факторам</div>
        <div class="sp-muscle-pills">
          ${arr.map(x => {
            const cls = x.avg >= 3.8 ? 'hit' : (x.avg <= 2.6 ? 'low' : '');
            return `<span class="sp-mpill ${cls}">${esc(x.tag)} · <b>${x.avg}</b> (${x.count})</span>`;
          }).join('')}
        </div>
      `;
    } else {
      facEl.style.display = 'none';
    }
  }

  // Журнал отметок за день
  const listEl = document.getElementById('mood-list');
  if (listEl) {
    const dayItems = (state.moods || []).filter(m => m.date === selectedDate);
    listEl.innerHTML = `
      <div class="home-sec-head" style="margin-bottom:6px">
        <div class="item-title" style="font-size:15px">Записи за день</div>
        <span class="item-sub">${dayItems.length} шт.</span>
      </div>
      ${dayItems.length ? dayItems.map(m => {
        const mt = getMoodMeta(m.mood);
        const tagsHtml = (m.tags || []).length
          ? `<div class="task-tags-row" style="margin-top:5px">${m.tags.map(t => `<span class="badge" style="color:var(--blue);margin-right:0">${esc(t)}</span>`).join('')}</div>`
          : '';
        return `
          <div class="item">
            <div class="item-main">
              <div class="item-title" style="font-size:14px">${mt.icon} ${esc(mt.label)} <span class="item-sub" style="margin-left:4px">${esc(m.time || '')}</span></div>
              <div class="item-sub">Настроение <b>${m.mood}</b> • Энергия <b>${m.energy}</b> • Стресс <b>${m.stress}</b></div>
              ${m.note ? `<div class="item-sub" style="color:var(--text-soft);margin-top:4px;line-height:1.35">${esc(m.note)}</div>` : ''}
              ${tagsHtml}
            </div>
            <button class="del" onclick="delItem('moods', ${m.id})">×</button>
          </div>
        `;
      }).join('') : `<div class="empty">За ${esc(prettyDate(selectedDate))} отметок состояния нет.</div>`}
    `;
  }
} 
