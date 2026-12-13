let hmEditingId = null;
let hmSelectedSymptoms = [];
let hmIsSick = true;

const HEALTH_SYMPTOMS = [
  'Температура', 'Насморк', 'Боль в горле', 'Кашель',
  'Головная боль', 'Слабость', 'Ломота', 'Озноб',
  'Тошнота', 'Аллергия', 'Боль в животе', 'Потеря вкуса'
];

function updateFloatingHealthBtn() {
  const wrap = document.getElementById('fab-health-wrap');
  if (!wrap) return;
  wrap.classList.toggle('visible', currentTab === 'spheres' && activeSphere === 'health');
}

function getTempEval(temp) {
  const t = parseFloat(temp);
  if (!t || isNaN(t)) return { label: 'Без t°', cls: '', color: 'var(--muted)' };
  if (t >= 38.5) return { label: 'Высокий жар', cls: 'danger', color: 'var(--danger)' };
  if (t >= 37.3) return { label: 'Повышенная', cls: 'amber', color: 'var(--amber)' };
  if (t < 35.8) return { label: 'Пониженная', cls: 'blue', color: 'var(--blue)' };
  return { label: 'Норма', cls: 'mint', color: 'var(--mint)' };
}

function getHealthSummary() {
  const logs = Array.isArray(state.healthLogs) ? state.healthLogs : [];
  const today = todayStr();
  const yearKey = today.slice(0, 4);

  const sorted = logs.slice().sort((a, b) =>
    String(b.date || '').localeCompare(String(a.date || '')) ||
    String(b.time || '').localeCompare(String(a.time || '')) ||
    (b.id - a.id)
  );

  const sickDaysSet = new Set();
  logs.forEach(l => {
    if (l.isSick && l.date && l.date.startsWith(yearKey)) sickDaysSet.add(l.date);
  });

  if (state.healthSickMode && state.healthSickMode.days) {
    Object.keys(state.healthSickMode.days).forEach(k => {
      if (state.healthSickMode.days[k] && k.startsWith(yearKey)) sickDaysSet.add(k);
    });
  }

  const sickModeOn = !!(typeof LifeHealthPro !== 'undefined' && LifeHealthPro.isProActive() && state.healthSickMode && state.healthSickMode.active);
  let sickDayNum = 0;
  if (sickModeOn && state.healthSickMode.startedAt) {
    sickDayNum = Math.max(1, Math.round((parseDateKey(today) - parseDateKey(state.healthSickMode.startedAt)) / 86400000) + 1);
  }

  const latestTempLog = sorted.find(l => Number(l.temp || 0) > 0) || null;
  const medsProg = (typeof LifeHealthPro !== 'undefined' && LifeHealthPro.isProActive())
    ? LifeHealthPro.getDayMedsProgress(selectedDate)
    : { done: 0, total: 0 };

  return {
    totalLogs: logs.length,
    latestLog: sorted[0] || null,
    latestTemp: latestTempLog ? Number(latestTempLog.temp) : null,
    latestTempDate: latestTempLog ? latestTempLog.date : '',
    yearSickDays: sickDaysSet.size,
    sickModeOn,
    sickDayNum,
    medsDone: medsProg.done,
    medsTotal: medsProg.total
  };
}

/* --- Шторка добавления / редактирования записи --- */
function setHmTempPreset(val) {
  const inp = document.getElementById('hm-temp');
  if (inp) inp.value = String(val);
  haptic('light');
}

function toggleHmSickSwitch() {
  hmIsSick = !hmIsSick;
  const sw = document.getElementById('hm-sw-sick');
  if (sw) sw.classList.toggle('on', hmIsSick);
  haptic('light');
}

function toggleHmSymptom(sym) {
  const idx = hmSelectedSymptoms.indexOf(sym);
  if (idx >= 0) hmSelectedSymptoms.splice(idx, 1);
  else hmSelectedSymptoms.push(sym);
  haptic('light');
  renderHmSymptomsPicker();
}

function renderHmSymptomsPicker() {
  const box = document.getElementById('hm-symptoms-picker');
  if (!box) return;
  box.innerHTML = HEALTH_SYMPTOMS.map(s => {
    const on = hmSelectedSymptoms.includes(s);
    const st = on
      ? 'background:rgba(244,63,94,0.22);border-color:#f43f5e;color:#fb7185;font-weight:700'
      : '';
    return `<button type="button" class="tag-pick ${on ? 'active' : ''}" style="${st}" onclick="toggleHmSymptom('${esc(s)}')">${esc(s)}</button>`;
  }).join('');
}

function openHealthModal(opts) {
  const o = opts || {};
  hmEditingId = o.editId || null;
  const existing = hmEditingId ? (state.healthLogs || []).find(x => x.id === hmEditingId) : null;

  const titleEl = document.getElementById('hm-modal-title');
  const delBtn = document.getElementById('hm-delete-btn');
  const subBtn = document.getElementById('hm-submit-btn');

  if (existing) {
    if (titleEl) titleEl.textContent = 'Редактировать запись';
    if (subBtn) subBtn.textContent = 'Сохранить изменения';
    if (delBtn) delBtn.style.display = 'block';
    document.getElementById('hm-date').value = existing.date || todayStr();
    document.getElementById('hm-time').value = existing.time || nowTimeStr();
    document.getElementById('hm-temp').value = existing.temp || '';
    document.getElementById('hm-meds').value = existing.meds || '';
    document.getElementById('hm-note').value = existing.note || '';
    hmIsSick = existing.isSick !== false;
    hmSelectedSymptoms = Array.isArray(existing.symptoms) ? existing.symptoms.slice() : [];
  } else {
    if (titleEl) titleEl.textContent = 'Самочувствие / Болезнь';
    if (subBtn) subBtn.textContent = 'Сохранить запись';
    if (delBtn) delBtn.style.display = 'none';
    document.getElementById('hm-date').value = o.date || selectedDate || todayStr();
    document.getElementById('hm-time').value = nowTimeStr();
    document.getElementById('hm-temp').value = '';
    document.getElementById('hm-meds').value = '';
    document.getElementById('hm-note').value = '';
    hmIsSick = true;
    hmSelectedSymptoms = [];
  }

  const sw = document.getElementById('hm-sw-sick');
  if (sw) sw.classList.toggle('on', hmIsSick);
  renderHmSymptomsPicker();
  document.getElementById('health-modal').classList.add('open');
}

function closeHealthModal() {
  hmEditingId = null;
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  document.getElementById('health-modal').classList.remove('open');
}

function saveHealthFromModal() {
  const date = document.getElementById('hm-date').value || selectedDate || todayStr();
  const time = document.getElementById('hm-time').value || nowTimeStr();
  const rawTemp = parseFloat(String(document.getElementById('hm-temp').value || '').replace(',', '.'));
  const temp = (!isNaN(rawTemp) && rawTemp >= 34 && rawTemp <= 43) ? Number(rawTemp.toFixed(1)) : '';
  const meds = document.getElementById('hm-meds').value.trim();
  const note = document.getElementById('hm-note').value.trim();

  if (!temp && !hmSelectedSymptoms.length && !meds && !note) {
    showToast('Укажите температуру, симптом или заметку');
    return;
  }

  if (!Array.isArray(state.healthLogs)) state.healthLogs = [];

  const rec = {
    id: hmEditingId || (Date.now() + Math.floor(Math.random() * 1000)),
    date,
    time,
    temp,
    isSick: hmIsSick,
    symptoms: hmSelectedSymptoms.slice(),
    meds,
    note
  };

  if (hmEditingId) {
    const idx = state.healthLogs.findIndex(x => x.id === hmEditingId);
    if (idx >= 0) state.healthLogs[idx] = rec;
    showToast('Запись обновлена');
  } else {
    state.healthLogs.unshift(rec);
    showToast('Запись здоровья сохранена');
  }

  closeHealthModal();
  haptic('success');
  saveAndRender();
}

function deleteHealthFromModal() {
  if (!hmEditingId) return;
  const id = hmEditingId;
  closeHealthModal();
  delItem('healthLogs', id);
}

/* --- Главный рендер сферы Здоровье --- */
function renderHealthSphere() {
  const hasPro = typeof LifeHealthPro !== 'undefined';
  const sum = getHealthSummary();
  const logs = Array.isArray(state.healthLogs) ? state.healthLogs : [];
  const tempEv = getTempEval(sum.latestTemp);

  // 1. Герой-карточка
  const heroEl = document.getElementById('health-hero-card');
  if (heroEl) {
    const statusTitle = sum.sickModeOn
      ? `🤒 Болею (день ${sum.sickDayNum})`
      : (sum.latestTemp && sum.latestTemp >= 37.3 && sum.latestTempDate === todayStr()
        ? `🌡️ ${sum.latestTemp} °C`
        : '💚 В норме');
    const statusColor = sum.sickModeOn || (sum.latestTemp && sum.latestTemp >= 37.3 && sum.latestTempDate === todayStr())
      ? '#fb7185'
      : 'var(--mint)';
    const subTxt = sum.sickModeOn
      ? 'Режим болезни активен — серии привычек защищены от сгорания'
      : (sum.latestLog
        ? `Последняя запись: ${prettyDate(sum.latestLog.date)}${sum.latestTemp ? (' • t° ' + sum.latestTemp + ' °C') : ''}`
        : 'Фиксируйте температуру, симптомы, приём лекарств и визиты к врачу');

    heroEl.innerHTML = `
      <div class="fin-hero-top">
        <div>
          <div class="item-sub">Здоровье и самочувствие</div>
          <div class="fin-flow-val" style="color:${statusColor}">${esc(statusTitle)}</div>
          <div class="item-sub" style="margin-top:2px">${esc(subTxt)}</div>
        </div>
        <button class="qdate-btn" style="color:#fb7185;border-color:#fb7185" onclick="openHealthModal({ date: selectedDate })">+ Запись</button>
      </div>
      <div class="fin-kpis">
        <div class="fk-box"><span>Посл. t°</span><b style="color:${tempEv.color}">${sum.latestTemp ? (sum.latestTemp + '°') : '—'}</b></div>
        <div class="fk-box"><span>Болел в году</span><b>${sum.yearSickDays} дн.</b></div>
        <div class="fk-box"><span>Записей</span><b>${sum.totalLogs}</b></div>
      </div>
    `;
  }

  // 2. PRO-блоки (Режим болезни, Курсы лекарств/витаминов, Аптечка, Анализы/визиты, Выписка врачу)
  const proWrap = document.getElementById('health-pro-sections-wrap');
  if (proWrap) {
    proWrap.innerHTML = hasPro ? LifeHealthPro.renderProSections() : '';
  }

  // 3. График последних замеров температуры
  const chartEl = document.getElementById('health-temp-chart-card');
  if (chartEl) {
    const tempLogs = logs
      .filter(l => Number(l.temp || 0) >= 34)
      .slice()
      .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || String(a.time || '').localeCompare(String(b.time || '')))
      .slice(-7);

    if (tempLogs.length) {
      chartEl.style.display = 'block';
      const maxT = Math.max(38.5, ...tempLogs.map(l => Number(l.temp)));
      const minT = 35.5;
      chartEl.innerHTML = `
        <div class="home-sec-head" style="margin-bottom:6px">
          <div class="item-title" style="font-size:15px">🌡️ Динамика температуры</div>
          <span class="item-sub">последние ${tempLogs.length} зам.</span>
        </div>
        <div class="bar-chart days-7" style="height:105px">
          ${tempLogs.map(l => {
            const t = Number(l.temp);
            const ev = getTempEval(t);
            const h = Math.max(18, Math.min(100, Math.round(((t - minT) / (maxT - minT)) * 100)));
            const d = parseDateKey(l.date);
            const lbl = `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, '0')}`;
            return `<div class="bc-col" onclick="openHealthModal({ editId: ${l.id} })">
              <div style="font-size:9.5px;font-weight:700;color:${ev.color};margin-bottom:2px">${t}</div>
              <div class="bc-bar-wrap"><div class="bc-bar" style="height:${h}\%;background:${ev.color}"></div></div>
              <span class="bc-lbl">${lbl}</span>
            </div>`;
          }).join('')}
        </div>
      `;
    } else {
      chartEl.style.display = 'none';
    }
  }

  // 4. Журнал симптомов и самочувствия
  const listEl = document.getElementById('health-list');
  if (listEl) {
    const sorted = logs.slice().sort((a, b) =>
      String(b.date || '').localeCompare(String(a.date || '')) ||
      String(b.time || '').localeCompare(String(a.time || '')) ||
      (b.id - a.id)
    );

    listEl.innerHTML = `
      <div class="home-sec-head" style="margin-bottom:6px">
        <div class="item-title" style="font-size:15px">Журнал самочувствия</div>
        <span class="item-sub">${sorted.length} шт.</span>
      </div>
      ${sorted.length ? sorted.slice(0, 30).map(l => {
        const ev = getTempEval(l.temp);
        const symHtml = (l.symptoms || []).length
          ? `<div class="task-tags-row" style="margin-top:5px">${l.symptoms.map(s => `<span class="badge" style="color:#fb7185;background:rgba(244,63,94,0.14);margin-right:0">${esc(s)}</span>`).join('')}</div>`
          : '';
        return `
          <div class="item" style="cursor:pointer" onclick="openHealthModal({ editId: ${l.id} })">
            <div class="item-main">
              <div class="item-title" style="font-size:14px">
                ${l.temp ? `<span class="sleep-eval-badge sm ${ev.cls}">${l.temp} °C</span> ` : (l.isSick ? '🤒 ' : '💚 ')}
                ${esc(prettyDate(l.date))}${l.time ? (' <span class="item-sub" style="margin-left:4px">' + esc(l.time) + '</span>') : ''}
              </div>
              ${l.meds ? `<div class="item-sub">💊 ${esc(l.meds)}</div>` : ''}
              ${l.note ? `<div class="item-sub" style="color:var(--text-soft);margin-top:2px">${esc(l.note)}</div>` : ''}
              ${symHtml}
            </div>
            <button class="del" onclick="event.stopPropagation(); delItem('healthLogs', ${l.id})">×</button>
          </div>
        `;
      }).join('') : '<div class="empty">Записей пока нет. Нажмите «+ Записать симптом / t°» внизу при недомогании.</div>'}
    `;
  }
}
