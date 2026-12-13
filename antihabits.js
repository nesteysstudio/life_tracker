let ahRelapseTargetId = null;
let ahRelapseTrigger = 'Стресс';
let ahSelectedIcon = '🛡️';

const ANTIHABIT_PRESETS = [
  { title: 'Курение / Вейп',      icon: '🚭', cost: 250 },
  { title: 'Алкоголь',            icon: '🍷', cost: 300 },
  { title: 'Сладкое / Сахар',     icon: '🍬', cost: 150 },
  { title: 'Фастфуд',             icon: '🍔', cost: 400 },
  { title: 'Энергетики',          icon: '⚡', cost: 150 },
  { title: 'Соцсети / Скроллинг', icon: '📱', cost: 0 },
  { title: 'Поздний отбой',       icon: '🦉', cost: 0 }
];

const ANTIHABIT_ICONS = ['🛡️', '🚭', '🍷', '🍬', '🍔', '⚡', '📱', '🦉', '🎮', '☕'];

const RELAPSE_TRIGGERS = [
  'Стресс', 'Компания', 'Скука', 'Усталость',
  'После еды', 'Привычка', 'Конфликт', 'Настроение'
];

function updateFloatingAntihabitsBtn() {
  const wrap = document.getElementById('fab-antihabits-wrap');
  if (!wrap) return;
  wrap.classList.toggle('visible', currentTab === 'spheres' && activeSphere === 'antihabits');
}

function calcAntihabitStats(ah) {
  const today = todayStr();
  const start = ah.startDate || today;
  const relapseSet = new Set((ah.relapses || []).map(r => r.date));

  if (start > today) {
    return {
      currentStreak: 0,
      bestStreak: 0,
      totalCleanDays: 0,
      totalRelapses: (ah.relapses || []).length,
      savedMoney: 0,
      relapseSet,
      isCleanToday: false
    };
  }

  let totalCleanDays = 0;
  let bestStreak = 0;
  let runningStreak = 0;

  let cur = start;
  let guard = 0;
  while (cur <= today && guard < 3650) {
    if (relapseSet.has(cur)) {
      runningStreak = 0;
    } else {
      totalCleanDays += 1;
      runningStreak += 1;
      if (runningStreak > bestStreak) bestStreak = runningStreak;
    }
    cur = shiftDateKey(cur, 1);
    guard++;
  }

  const dailyCost = Math.max(0, Number(ah.dailyCost || 0));
  return {
    currentStreak: runningStreak,
    bestStreak,
    totalCleanDays,
    totalRelapses: (ah.relapses || []).length,
    savedMoney: Math.round(totalCleanDays * dailyCost),
    relapseSet,
    isCleanToday: !relapseSet.has(today)
  };
}

/* --- Статус дня для подсветки в календаре на главном экране --- */
function getDayAntihabitStatus(dateKey) {
  const list = Array.isArray(state.antihabits) ? state.antihabits : [];
  if (!list.length) return null;
  const today = todayStr();
  if (dateKey > today) return null;

  const activeOnDay = list.filter(ah => (ah.startDate || today) <= dateKey);
  if (!activeOnDay.length) return null;

  const hadRelapse = activeOnDay.some(ah => (ah.relapses || []).some(r => r.date === dateKey));
  return hadRelapse ? 'relapse' : 'clean';
}

/* --- Сводка для Главного экрана и Сфер --- */
function getAntihabitsSummary() {
  const list = Array.isArray(state.antihabits) ? state.antihabits : [];
  if (!list.length) {
    return { count: 0, maxStreak: 0, bestEver: 0, totalSaved: 0, totalClean: 0, cleanToday: 0 };
  }
  let maxStreak = 0;
  let bestEver = 0;
  let totalSaved = 0;
  let totalClean = 0;
  let cleanToday = 0;

  list.forEach(ah => {
    const st = calcAntihabitStats(ah);
    if (st.currentStreak > maxStreak) maxStreak = st.currentStreak;
    if (st.bestStreak > bestEver) bestEver = st.bestStreak;
    totalSaved += st.savedMoney;
    totalClean += st.totalCleanDays;
    if (st.isCleanToday) cleanToday += 1;
  });

  return { count: list.length, maxStreak, bestEver, totalSaved, totalClean, cleanToday };
}

/* --- Шторка создания антипривычки --- */
function renderAhIconPicker() {
  const box = document.getElementById('ah-icons-picker');
  if (!box) return;
  box.innerHTML = ANTIHABIT_ICONS.map(ic =>
    `<button type="button" class="tag-pick ${ahSelectedIcon === ic ? 'active' : ''}" style="font-size:16px;padding:6px 10px;${ahSelectedIcon === ic ? 'background:var(--purple-glow);border-color:var(--purple)' : ''}" onclick="setAhIcon('${ic}')">${ic}</button>`
  ).join('');
}

function setAhIcon(ic) {
  ahSelectedIcon = ic;
  renderAhIconPicker();
}

function applyAhPreset(idx) {
  const p = ANTIHABIT_PRESETS[idx];
  if (!p) return;
  document.getElementById('ah-title').value = p.title;
  document.getElementById('ah-cost').value = p.cost > 0 ? p.cost : '';
  ahSelectedIcon = p.icon;
  renderAhIconPicker();
  haptic('light');
}

function openAntihabitModal() {
  ahSelectedIcon = '🛡️';
  document.getElementById('ah-title').value = '';
  document.getElementById('ah-cost').value = '';
  document.getElementById('ah-start').value = selectedDate || todayStr();

  const pBox = document.getElementById('ah-presets-box');
  if (pBox) {
    pBox.innerHTML = ANTIHABIT_PRESETS.map((p, idx) =>
      `<button type="button" class="chip" onclick="applyAhPreset(${idx})">${p.icon} ${esc(p.title)}</button>`
    ).join('');
  }
  renderAhIconPicker();
  document.getElementById('antihabit-modal').classList.add('open');
}

function closeAntihabitModal() {
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  document.getElementById('antihabit-modal').classList.remove('open');
}

function saveAntihabitFromModal() {
  const title = document.getElementById('ah-title').value.trim();
  const cost = Math.max(0, parseFloat(document.getElementById('ah-cost').value) || 0);
  const startDate = document.getElementById('ah-start').value || todayStr();

  if (!title) {
    showToast('Укажите название антипривычки');
    return;
  }

  if (!Array.isArray(state.antihabits)) state.antihabits = [];
  state.antihabits.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    title,
    icon: ahSelectedIcon || '🛡️',
    startDate,
    dailyCost: cost,
    relapses: []
  });

  closeAntihabitModal();
  haptic('success');
  saveAndRender();
  showToast(`Отслеживание «${title}» запущено`);
}

/* --- Шторка фиксации срыва --- */
function setAhrTrigger(tr) {
  ahRelapseTrigger = tr;
  renderAhrTriggerPicker();
}

function renderAhrTriggerPicker() {
  const box = document.getElementById('ahr-triggers-picker');
  if (!box) return;
  box.innerHTML = RELAPSE_TRIGGERS.map(tr => {
    const on = ahRelapseTrigger === tr;
    return `<button type="button" class="tag-pick ${on ? 'active' : ''}" style="${on ? 'background:var(--danger-soft);border-color:var(--danger);color:var(--danger)' : ''}" onclick="setAhrTrigger('${esc(tr)}')">${esc(tr)}</button>`;
  }).join('');
}

function openRelapseModal(ahId, dateKey) {
  const ah = (state.antihabits || []).find(x => x.id === ahId);
  if (!ah) return;
  ahRelapseTargetId = ahId;
  ahRelapseTrigger = 'Стресс';

  document.getElementById('ahr-title').textContent = `${ah.icon || '🛡️'} ${ah.title}`;
  document.getElementById('ahr-date').value = dateKey || selectedDate || todayStr();
  document.getElementById('ahr-note').value = '';
  renderAhrTriggerPicker();

  document.getElementById('antihabit-relapse-modal').classList.add('open');
}

function closeRelapseModal() {
  ahRelapseTargetId = null;
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  document.getElementById('antihabit-relapse-modal').classList.remove('open');
}

function confirmAntihabitRelapse() {
  const ah = (state.antihabits || []).find(x => x.id === ahRelapseTargetId);
  if (!ah) return;
  const date = document.getElementById('ahr-date').value || todayStr();
  const note = document.getElementById('ahr-note').value.trim();

  if (!Array.isArray(ah.relapses)) ah.relapses = [];
  ah.relapses.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    date,
    trigger: ahRelapseTrigger || 'Стресс',
    note
  });

  closeRelapseModal();
  haptic('light');
  saveAndRender();
  showToast('Срыв зафиксирован — завтра новый чистый день');
}

function toggleAntihabitDayClick(ahId, dateKey) {
  const ah = (state.antihabits || []).find(x => x.id === ahId);
  if (!ah) return;
  if (dateKey > todayStr() || dateKey < (ah.startDate || todayStr())) return;

  const existing = (ah.relapses || []).find(r => r.date === dateKey);
  if (existing) {
    if (confirm(`Убрать отметку срыва за ${prettyDate(dateKey)} и вернуть чистый день?`)) {
      ah.relapses = (ah.relapses || []).filter(r => r.date !== dateKey);
      haptic('success');
      saveAndRender();
      showToast('Чистый день восстановлен');
    }
  } else {
    openRelapseModal(ahId, dateKey);
  }
}

function deleteRelapseRecord(ahId, relId) {
  const ah = (state.antihabits || []).find(x => x.id === ahId);
  if (!ah) return;
  ah.relapses = (ah.relapses || []).filter(r => r.id !== relId);
  haptic('light');
  saveAndRender();
  showToast('Запись о срыве удалена');
}

/* --- Главный рендер сферы Антипривычки --- */
function renderAntihabitsSphere() {
  const hasPro = typeof LifeAntihabitsPro !== 'undefined';
  const list = Array.isArray(state.antihabits) ? state.antihabits : [];
  const sum = getAntihabitsSummary();
  const dayStatus = getDayAntihabitStatus(selectedDate);

  const heroEl = document.getElementById('ah-hero-card');
  if (heroEl) {
    const statusText = !list.length
      ? 'Добавьте первую антипривычку, чтобы запустить счётчик чистых дней'
      : (dayStatus === 'relapse'
        ? 'В этот день был срыв — без самобичевания, просто держим курс дальше'
        : (dayStatus === 'clean' ? 'Чистый день! Вы держитесь без срывов' : 'Отслеживание начато позже выбранной даты'));

    heroEl.innerHTML = `
      <div class="fin-hero-top">
        <div>
          <div class="item-sub">${esc(prettyDate(selectedDate))} • активных: ${sum.count}</div>
          <div class="fin-flow-val" style="color:${dayStatus === 'relapse' ? 'var(--danger)' : 'var(--mint)'}">
            ${sum.maxStreak} <span style="font-size:15px;font-weight:600;color:var(--muted)">дн. подряд</span>
          </div>
          <div class="item-sub" style="margin-top:2px">${esc(statusText)}</div>
        </div>
      </div>
      <div class="fin-kpis">
        <div class="fk-box"><span>Сэкономлено</span><b style="color:var(--mint)">${fmtMoney(sum.totalSaved)}</b></div>
        <div class="fk-box"><span>Чистых дней</span><b>${sum.totalClean}</b></div>
        <div class="fk-box"><span>Рекорд</span><b style="color:var(--purple)">${sum.bestEver} дн.</b></div>
      </div>
    `;
  }

  // PRO-блоки (SOS-таймер, якорь мотивации, копилка с наградой, вехи, карта рисков, CSV)
  const proWrap = document.getElementById('ah-pro-sections-wrap');
  if (proWrap) {
    proWrap.innerHTML = hasPro ? LifeAntihabitsPro.renderProSections(sum) : '';
  }

  // Карточки антипривычек
  const listEl = document.getElementById('ah-list');
  if (listEl) {
    if (!list.length) {
      listEl.innerHTML = `<div class="card"><div class="empty">Пока нет антипривычек. Нажмите «+ Добавить антипривычку» внизу (например, курение, сладкое или скроллинг).</div></div>`;
    } else {
      const last7 = getLastNDays(7);
      const today = todayStr();
      listEl.innerHTML = list.map(ah => {
        const st = calcAntihabitStats(ah);
        const start = ah.startDate || today;
        const costLine = ah.dailyCost > 0 ? ` • сэкономлено <b>${fmtMoney(st.savedMoney)}</b>` : '';
        return `
          <div class="habit-card">
            <div class="habit-top" style="margin-bottom:8px">
              <div class="item-main">
                <div class="item-title">${ah.icon || '🛡️'} ${esc(ah.title)}</div>
                <div class="item-sub">Рекорд: ${st.bestStreak} дн.${costLine}</div>
              </div>
              <span class="streak-pill ${st.currentStreak > 0 ? 'hot' : ''}" style="${st.currentStreak > 0 ? 'background:var(--mint-glow);color:var(--mint)' : ''}">🛡️ ${st.currentStreak} дн.</span>
              <button class="del" onclick="delItem('antihabits', ${ah.id})">×</button>
            </div>

            <div class="habit-days" style="margin-bottom:10px">
              ${last7.map(k => {
                const d = parseDateKey(k);
                const beforeStart = k < start;
                const isRelapse = st.relapseSet.has(k);
                const isClean = !beforeStart && !isRelapse && k <= today;
                const cls = isRelapse ? 'relapse' : (isClean ? 'ok' : '');
                const mark = beforeStart ? '·' : (isRelapse ? '×' : '✓');
                return `<button type="button" class="h-dot ${cls} ${k === selectedDate ? 'sel' : ''}" onclick="toggleAntihabitDayClick(${ah.id}, '${k}')">
                  <span>${WEEKDAYS[d.getDay()]}</span>
                  <b>${mark}</b>
                </button>`;
              }).join('')}
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
              <span class="item-sub" style="margin-top:0">Старт: ${esc(prettyDate(start))}</span>
              <button type="button" class="qdate-btn" style="color:var(--danger);border-color:rgba(239,68,68,0.35)" onclick="openRelapseModal(${ah.id}, selectedDate)">Записать срыв</button>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  // Топ триггеров срывов
  const allRelapses = [];
  list.forEach(ah => {
    (ah.relapses || []).forEach(r => {
      allRelapses.push({
        ahId: ah.id,
        ahTitle: ah.title,
        ahIcon: ah.icon || '🛡️',
        id: r.id,
        date: r.date,
        trigger: r.trigger || 'Другое',
        note: r.note || ''
      });
    });
  });

  const trigEl = document.getElementById('ah-triggers-card');
  if (trigEl) {
    if (allRelapses.length) {
      const tMap = new Map();
      allRelapses.forEach(r => tMap.set(r.trigger, (tMap.get(r.trigger) || 0) + 1));
      const sorted = Array.from(tMap.entries()).sort((a, b) => b[1] - a[1]);
      trigEl.style.display = 'block';
      trigEl.innerHTML = `
        <div class="item-title" style="font-size:15px;margin-bottom:2px">Главные триггеры срывов</div>
        <div class="item-sub" style="margin-bottom:10px">Что чаще всего выбивает из серии</div>
        <div class="sp-muscle-pills">
          ${sorted.map(([tr, cnt]) => `<span class="sp-mpill low">${esc(tr)} · ${cnt}</span>`).join('')}
        </div>
      `;
    } else {
      trigEl.style.display = 'none';
    }
  }

  // История срывов
  const histEl = document.getElementById('ah-history-card');
  if (histEl) {
    if (allRelapses.length) {
      allRelapses.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.id - a.id));
      histEl.style.display = 'block';
      histEl.innerHTML = `
        <div class="home-sec-head" style="margin-bottom:6px">
          <div class="item-title" style="font-size:15px">Журнал срывов</div>
          <span class="item-sub">${allRelapses.length} шт.</span>
        </div>
        ${allRelapses.slice(0, 15).map(r => `
          <div class="item">
            <div class="item-main">
              <div class="item-title" style="font-size:14px">${r.ahIcon} ${esc(r.ahTitle)}</div>
              <div class="item-sub">
                <span class="badge" style="color:var(--danger)">${esc(r.trigger)}</span>
                ${esc(prettyDate(r.date))}${r.note ? ' • ' + esc(r.note) : ''}
              </div>
            </div>
            <button class="del" onclick="deleteRelapseRecord(${r.ahId}, ${r.id})">×</button>
          </div>
        `).join('')}
      `;
    } else {
      histEl.style.display = 'none';
    }
  }
}
