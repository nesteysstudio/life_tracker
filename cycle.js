let cycViewYear = new Date().getFullYear();
let cycViewMonth = new Date().getMonth();
let cycModalDate = todayStr();
let cycModalIsPeriod = true;
let cycModalFlow = 'medium';
let cycModalSymptoms = [];

const CYCLE_FLOWS = [
  { id: 'light',  label: 'Лёгкие' },
  { id: 'medium', label: 'Средние' },
  { id: 'heavy',  label: 'Обильные' }
];

const CYCLE_SYMPTOMS = [
  'Боли в животе', 'Головная боль', 'Усталость', 'ПМС',
  'Перепады настроения', 'Вздутие', 'Тяга к сладкому',
  'Чувствительность груди', 'Боли в пояснице', 'Высыпания'
];

function isPeriodDay(dateKey) {
  return (state.cycle || []).some(c => c.date === dateKey && c.isPeriod !== false);
}

function getCyclePeriods() {
  const dates = Array.from(new Set(
    (state.cycle || [])
      .filter(c => c.isPeriod !== false && c.date)
      .map(c => c.date)
  )).sort();

  const spans = [];
  dates.forEach(d => {
    if (!spans.length) {
      spans.push({ start: d, end: d, days: 1 });
      return;
    }
    const last = spans[spans.length - 1];
    const diff = Math.round((parseDateKey(d) - parseDateKey(last.end)) / 86400000);
    if (diff <= 2) {
      last.end = d;
      last.days = Math.round((parseDateKey(last.end) - parseDateKey(last.start)) / 86400000) + 1;
    } else {
      spans.push({ start: d, end: d, days: 1 });
    }
  });
  return spans;
}

function calcCycleStats() {
  const spans = getCyclePeriods();
  const today = todayStr();

  let avgPeriodLen = 5;
  if (spans.length) {
    const validLens = spans.map(s => s.days).filter(d => d >= 2 && d <= 12);
    if (validLens.length) {
      avgPeriodLen = Math.round(validLens.reduce((a, b) => a + b, 0) / validLens.length);
    }
  }

  let avgCycleLen = 28;
  if (spans.length >= 2) {
    const gaps = [];
    for (let i = 1; i < spans.length; i++) {
      const g = Math.round((parseDateKey(spans[i].start) - parseDateKey(spans[i - 1].start)) / 86400000);
      if (g >= 18 && g <= 45) gaps.push(g);
    }
    if (gaps.length) {
      avgCycleLen = Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length);
    }
  }

  const predictedDates = new Set();
  const ovulationDates = new Set();
  let currentCycleDay = null;
  let daysUntilNext = null;
  let nextStart = null;

  if (spans.length) {
    const last = spans[spans.length - 1];
    const diffFromStart = Math.round((parseDateKey(today) - parseDateKey(last.start)) / 86400000);
    if (diffFromStart >= 0) {
      currentCycleDay = diffFromStart + 1;
    }

    nextStart = shiftDateKey(last.start, avgCycleLen);
    while (nextStart < today) {
      nextStart = shiftDateKey(nextStart, avgCycleLen);
    }
    daysUntilNext = Math.round((parseDateKey(nextStart) - parseDateKey(today)) / 86400000);

    for (let i = 0; i < avgPeriodLen; i++) {
      predictedDates.add(shiftDateKey(nextStart, i));
    }
    const ovulDay = shiftDateKey(nextStart, -14);
    for (let j = -2; j <= 1; j++) {
      ovulationDates.add(shiftDateKey(ovulDay, j));
    }
  }

  return {
    spans,
    avgCycleLen,
    avgPeriodLen,
    currentCycleDay,
    daysUntilNext,
    nextStart,
    predictedDates,
    ovulationDates,
    isPeriodToday: isPeriodDay(today)
  };
}

function shiftCycleMonth(delta) {
  cycViewMonth += delta;
  if (cycViewMonth < 0) { cycViewMonth = 11; cycViewYear -= 1; }
  else if (cycViewMonth > 11) { cycViewMonth = 0; cycViewYear += 1; }
  renderCycleSphere();
}

function setCycFlow(flowId) {
  cycModalFlow = flowId;
  CYCLE_FLOWS.forEach(f => {
    const b = document.getElementById('cycf-' + f.id);
    if (b) b.classList.toggle('active', f.id === flowId);
  });
}

function toggleCycPeriodSwitch() {
  cycModalIsPeriod = !cycModalIsPeriod;
  const sw = document.getElementById('cyc-sw-period');
  if (sw) sw.classList.toggle('on', cycModalIsPeriod);
  const fWrap = document.getElementById('cyc-flow-wrap');
  if (fWrap) fWrap.style.display = cycModalIsPeriod ? 'block' : 'none';
  haptic('light');
}

function toggleCycSymptom(sym) {
  const idx = cycModalSymptoms.indexOf(sym);
  if (idx >= 0) cycModalSymptoms.splice(idx, 1);
  else cycModalSymptoms.push(sym);
  haptic('light');
  renderCycSymptomsPicker();
}

function renderCycSymptomsPicker() {
  const box = document.getElementById('cyc-symptoms-picker');
  if (!box) return;
  box.innerHTML = CYCLE_SYMPTOMS.map(s => {
    const on = cycModalSymptoms.includes(s);
    return `<button type="button" class="tag-pick ${on ? 'active' : ''}" style="${on ? 'background:rgba(244,63,94,0.18);border-color:#f43f5e;color:#fb7185' : ''}" onclick="toggleCycSymptom('${esc(s)}')">${esc(s)}</button>`;
  }).join('');
}

function openCycleDayModal(dateKey) {
  cycModalDate = dateKey || todayStr();
  const existing = (state.cycle || []).find(c => c.date === cycModalDate);

  cycModalIsPeriod = existing ? (existing.isPeriod !== false) : true;
  cycModalFlow = (existing && existing.flow) || 'medium';
  cycModalSymptoms = (existing && Array.isArray(existing.symptoms)) ? existing.symptoms.slice() : [];

  document.getElementById('cyc-modal-title').textContent = prettyDate(cycModalDate);
  document.getElementById('cyc-sw-period').classList.toggle('on', cycModalIsPeriod);
  document.getElementById('cyc-flow-wrap').style.display = cycModalIsPeriod ? 'block' : 'none';
  document.getElementById('cyc-note').value = (existing && existing.note) || '';
  document.getElementById('cyc-delete-btn').style.display = existing ? 'block' : 'none';

  setCycFlow(cycModalFlow);
  renderCycSymptomsPicker();
  document.getElementById('cycle-day-modal').classList.add('open');
}

function closeCycleDayModal() {
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  document.getElementById('cycle-day-modal').classList.remove('open');
}

function saveCycleDayFromModal() {
  const note = document.getElementById('cyc-note').value.trim();
  if (!Array.isArray(state.cycle)) state.cycle = [];

  state.cycle = state.cycle.filter(c => c.date !== cycModalDate);

  if (cycModalIsPeriod || cycModalSymptoms.length || note) {
    state.cycle.push({
      id: Date.now() + Math.floor(Math.random() * 1000),
      date: cycModalDate,
      isPeriod: cycModalIsPeriod,
      flow: cycModalIsPeriod ? cycModalFlow : '',
      symptoms: cycModalSymptoms.slice(),
      note
    });
  }

  closeCycleDayModal();
  haptic('success');
  saveAndRender();
  showToast('Отметка цикла сохранена');
}

function deleteCycleDayFromModal() {
  state.cycle = (state.cycle || []).filter(c => c.date !== cycModalDate);
  closeCycleDayModal();
  haptic('light');
  saveAndRender();
  showToast('Отметка удалена');
}

function renderCycleSphere() {
  const st = calcCycleStats();
  const today = todayStr();

  // 1. Герой-карточка
  const heroEl = document.getElementById('cycle-hero-card');
  if (heroEl) {
    const mainVal = st.isPeriodToday
      ? 'Месячные'
      : (st.currentCycleDay ? (`День ${st.currentCycleDay}`) : 'Нет записей');
    const subVal = st.daysUntilNext !== null
      ? (st.isPeriodToday ? 'Отметьте интенсивность и симптомы в календаре' : (`До следующих ~${st.daysUntilNext} дн. (${prettyDate(st.nextStart)})`))
      : 'Нажмите на день в календаре ниже, чтобы отметить начало';

    heroEl.innerHTML = `
      <div class="fin-hero-top">
        <div>
          <div class="item-sub">Женский цикл</div>
          <div class="fin-flow-val" style="color:#fb7185">${esc(mainVal)}</div>
          <div class="item-sub" style="margin-top:2px">${esc(subVal)}</div>
        </div>
        <button class="qdate-btn" style="color:#fb7185;border-color:#fb7185" onclick="openCycleDayModal('${today}')">Сегодня</button>
      </div>
      <div class="fin-kpis">
        <div class="fk-box"><span>Цикл (ср.)</span><b>${st.avgCycleLen} дн.</b></div>
        <div class="fk-box"><span>Месячные</span><b style="color:#fb7185">${st.avgPeriodLen} дн.</b></div>
        <div class="fk-box"><span>Записей</span><b>${st.spans.length}</b></div>
      </div>
    `;
  }

  // PRO-блоки (фазы, прогноз на 3 цикла, регулярность, симптомы, отчёт врачу и CSV)
  const proWrap = document.getElementById('cycle-pro-sections-wrap');
  if (proWrap) {
    proWrap.innerHTML = typeof LifeCyclePro !== 'undefined' ? LifeCyclePro.renderProSections(st) : '';
  }

  // 2. Чистый календарь цикла (только месячные, прогноз и овуляция)
  const calEl = document.getElementById('cycle-cal-card');
  if (calEl) {
    const firstDay = new Date(cycViewYear, cycViewMonth, 1);
    const daysInMonth = new Date(cycViewYear, cycViewMonth + 1, 0).getDate();
    const startOffset = (firstDay.getDay() + 6) % 7;

    let cells = '';
    for (let i = 0; i < startOffset; i++) {
      cells += '<div class="fcal-cell empty-cell"></div>';
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const key = formatDateKey(new Date(cycViewYear, cycViewMonth, day));
      const isPer = isPeriodDay(key);
      const isPred = !isPer && st.predictedDates.has(key);
      const isOvul = !isPer && !isPred && st.ovulationDates.has(key);
      const isToday = key === today;

      let cls = '';
      if (isPer) cls = 'cyc-period';
      else if (isPred) cls = 'cyc-pred';
      else if (isOvul) cls = 'cyc-ovul';

      cells += `
        <button type="button" class="fcal-cell ${cls} ${isToday ? 'is-today' : ''}" onclick="openCycleDayModal('${key}')">
          <span>${day}</span>
        </button>
      `;
    }

    calEl.innerHTML = `
      <div class="fcal-head">
        <button type="button" class="qdate-btn" onclick="shiftCycleMonth(-1)">‹</button>
        <div class="item-title" style="font-size:15px">${esc(MONTHS_NOM[cycViewMonth])} ${cycViewYear}</div>
        <button type="button" class="qdate-btn" onclick="shiftCycleMonth(1)">›</button>
      </div>
      <div class="fcal-wds">
        <span>ПН</span><span>ВТ</span><span>СР</span><span>ЧТ</span><span>ПТ</span><span>СБ</span><span>ВС</span>
      </div>
      <div class="fcal-grid">${cells}</div>
      <div class="cyc-legend">
        <span><i style="background:#f43f5e"></i> Месячные</span>
        <span><i style="border:1.5px dashed #fb7185;background:transparent"></i> Прогноз</span>
        <span><i style="background:var(--purple)"></i> Овуляция</span>
      </div>
    `;
  }

  // 3. История циклов
  const histEl = document.getElementById('cycle-history-card');
  if (histEl) {
    const rev = st.spans.slice().reverse();
    histEl.innerHTML = `
      <div class="home-sec-head" style="margin-bottom:6px">
        <div class="item-title" style="font-size:15px">История циклов</div>
        <span class="item-sub">${rev.length} шт.</span>
      </div>
      ${rev.length ? rev.slice(0, 12).map(sp => `
        <div class="item" style="cursor:pointer" onclick="openCycleDayModal('${sp.start}')">
          <div class="item-main">
            <div class="item-title" style="font-size:14px">🩸 ${esc(prettyDate(sp.start))}${sp.end !== sp.start ? (' — ' + esc(prettyDate(sp.end))) : ''}</div>
            <div class="item-sub">Длительность: <b>${sp.days} дн.</b></div>
          </div>
          <span class="sphere-arr">›</span>
        </div>
      `).join('') : '<div class="empty">Нажмите на любую дату в календаре выше, чтобы отметить начало.</div>'}
    `;
  }
}
