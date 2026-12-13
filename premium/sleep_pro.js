/* === СОН PRO: СОННЫЙ ДОЛГ, ЦИКЛЫ 90 МИН, ДЖЕТЛАГ, ФАКТОРЫ + СВОЙ ТЕГ, РИТУАЛ, POWER NAP, ЦЕЛЬ И CSV (ПАПКА premium/) === */

const SP_DEFAULT_FACTORS = [
  { id: 'coffee',  icon: '☕', label: 'Поздний кофе' },
  { id: 'phone',   icon: '📱', label: 'Телефон' },
  { id: 'sport',   icon: '🏋️', label: 'Спорт' },
  { id: 'alcohol', icon: '🍷', label: 'Алкоголь' },
  { id: 'stuffy',  icon: '🌡️', label: 'Душно' },
  { id: 'book',    icon: '📖', label: 'Книга' },
  { id: 'stress',  icon: '😰', label: 'Стресс' },
  { id: 'nap',     icon: '😴', label: 'Дневной сон' }
];

const SP_FACTOR_ICONS = ['🌿', '🍵', '🛁', '💊', '🧘', '🎧', '🌧️', '🍔', '❄️', '💡', '🎮', '🐕'];

const SP_DEFAULT_RITUALS = [
  { id: 'rit_air',   title: 'Проветрить комнату (18–20 °C)' },
  { id: 'rit_phone', title: 'Убрать телефон за 30 мин до сна' },
  { id: 'rit_light', title: 'Приглушить яркий свет' },
  { id: 'rit_alarm', title: 'Поставить будильник на утро' }
];

const LifeSleepPro = {
  debtDays: 7,          // 7 | 14
  cycleMode: 'now',     // 'now' | 'wake'
  cycleWakeTime: '07:30',
  scheduleDays: 7,      // 7 | 14 | 30
  draftFactors: [],
  customFactorIcon: '🌿',
  nap: {
    running: false,
    remainingSec: 0,
    durationMin: 20,
    startedAtStr: '',
    intervalId: null
  },

  isProActive() {
    return typeof LifePremium !== 'undefined' && LifePremium.isActive();
  },

  requirePro(featureName) {
    if (this.isProActive()) return true;
    if (typeof showToast === 'function') showToast(`${featureName} — доступно в Premium`);
    if (typeof openPremiumModal === 'function') openPremiumModal();
    return false;
  },

  escJs(s) {
    return String(s || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  },

  ensureState() {
    if (typeof state === 'undefined' || !state) return;
    if (!Array.isArray(state.sleepCustomFactors)) state.sleepCustomFactors = [];
    if (!Array.isArray(state.sleepRituals)) {
      state.sleepRituals = SP_DEFAULT_RITUALS.map(r => Object.assign({}, r));
    }
    if (!state.sleepRitualLogs || typeof state.sleepRitualLogs !== 'object') {
      state.sleepRitualLogs = {};
    }
    if (!state.sleepGoal || typeof state.sleepGoal !== 'object') {
      state.sleepGoal = { targetHours: 0, targetBedTime: '' };
    }
  },

  /* =========================================================
     1. СВОЯ ЦЕЛЬ СНА (ПЕРЕОПРЕДЕЛЯЕТ НОРМУ В PRO)
     ========================================================= */
  getEffectiveNorm() {
    this.ensureState();
    const base = getHealthySleepNorm(state.settings && state.settings.age);
    if (!this.isProActive()) return base;
    const customH = Number((state.sleepGoal && state.sleepGoal.targetHours) || 0);
    if (customH >= 4 && customH <= 12) {
      return {
        min: Number(Math.max(4, customH - 0.3).toFixed(1)),
        max: Number((customH + 1).toFixed(1)),
        target: customH,
        label: `${customH} ч (своя цель)`,
        group: 'личная цель',
        isCustom: true
      };
    }
    return Object.assign({ target: base.min, isCustom: false }, base);
  },

  openGoalModal() {
    if (!this.requirePro('Своя цель сна')) return;
    this.ensureModals();
    this.ensureState();
    document.getElementById('spg-hours').value = state.sleepGoal.targetHours || '';
    document.getElementById('spg-bed').value = state.sleepGoal.targetBedTime || '23:00';
    document.getElementById('sp-goal-modal').classList.add('open');
  },

  saveGoalFromModal() {
    this.ensureState();
    const rawH = parseFloat(document.getElementById('spg-hours').value);
    const bed = document.getElementById('spg-bed').value || '';
    state.sleepGoal = {
      targetHours: (rawH >= 4 && rawH <= 12) ? Number(rawH.toFixed(1)) : 0,
      targetBedTime: bed
    };
    document.getElementById('sp-goal-modal').classList.remove('open');
    haptic('success');
    saveAndRender();
    showToast(state.sleepGoal.targetHours ? `Личная цель сна: ${state.sleepGoal.targetHours} ч` : 'Возвращена норма по возрасту');
  },

  /* =========================================================
     2. СОННЫЙ ДОЛГ (SLEEP DEBT) ЗА 7 И 14 ДНЕЙ
     ========================================================= */
  setDebtDays(n) {
    this.debtDays = n;
    if (typeof renderSleepSphere === 'function') renderSleepSphere();
  },

  renderSleepDebtCard() {
    const norm = this.getEffectiveNorm();
    const targetH = Number(norm.target || norm.min || 7.5);
    const keys = getLastNDays(this.debtDays);
    const all = state.sleep || [];

    let loggedDays = 0;
    let totalActual = 0;
    const wakeMins = [];

    keys.forEach(k => {
      const recs = all.filter(s => s.date === k);
      const dayH = recs.reduce((a, s) => a + Number(s.hours || 0), 0);
      if (dayH > 0) {
        loggedDays++;
        totalActual += dayH;
      }
      const main = recs.find(s => !isNapRecord(s));
      if (main && main.wakeTime) {
        const wm = timeToMinutes(main.wakeTime);
        if (wm !== null) wakeMins.push(wm);
      }
    });

    const expected = loggedDays * targetH;
    const balance = Number((totalActual - expected).toFixed(1));
    const avgActual = loggedDays > 0 ? Number((totalActual / loggedDays).toFixed(1)) : null;

    let valCls = 'mint';
    let valTxt = '0 ч';
    let subTxt = 'нет записей за период';
    let adviceTxt = 'Записывайте сон хотя бы 3–4 дня подряд, чтобы точно рассчитать сонный долг.';

    if (loggedDays > 0) {
      if (balance < -0.3) {
        valCls = balance <= -3 ? 'danger' : 'amber';
        valTxt = `${balance} ч`;
        subTxt = `долг за ${loggedDays} дн. (цель ${targetH} ч/ночь)`;
        const extraTonight = Math.min(1.2, Math.abs(balance) / 2);
        const recDuration = Number((targetH + extraTonight).toFixed(1));
        const avgWake = wakeMins.length ? (wakeMins.reduce((a, b) => a + b, 0) / wakeMins.length) : (7 * 60 + 30);
        const recBed = minutesToTimeStr(avgWake - recDuration * 60 - 15);
        adviceTxt = `Чтобы мягко закрыть недосып без сбоя режима, попробуйте лечь сегодня около <b>${recBed}</b> (на ~${Math.round(extraTonight * 60)} мин раньше обычного).`;
      } else if (balance > 0.3) {
        valCls = 'mint';
        valTxt = `+${balance} ч`;
        subTxt = `запас за ${loggedDays} дн. (цель ${targetH} ч/ночь)`;
        adviceTxt = `Отличное восстановление! Сонного долга нет — держите привычное время подъёма${state.sleepGoal.targetBedTime ? (' и отбой около <b>' + esc(state.sleepGoal.targetBedTime) + '</b>') : ''}.`;
      } else {
        valCls = 'mint';
        valTxt = 'В норме';
        subTxt = `ровно по цели (${loggedDays} дн.)`;
        adviceTxt = 'Режим сна в точном балансе. Продолжайте в том же ритме.';
      }
    }

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:4px">
          <div class="item-title" style="font-size:15px">🔋 Сонный долг (Sleep Debt)</div>
          <div class="seg" style="width:auto;margin:0">
            <button type="button" style="padding:4px 9px;font-size:11.5px" class="${this.debtDays === 7 ? 'active' : ''}" onclick="LifeSleepPro.setDebtDays(7)">7 дн.</button>
            <button type="button" style="padding:4px 9px;font-size:11.5px" class="${this.debtDays === 14 ? 'active' : ''}" onclick="LifeSleepPro.setDebtDays(14)">14 дн.</button>
          </div>
        </div>
        <div class="sp-debt-grid">
          <div class="sp-kpi-box">
            <div class="sp-kpi-lbl">Баланс сна</div>
            <div class="sp-kpi-val ${valCls}">${valTxt}</div>
            <div class="sp-kpi-sub">${esc(subTxt)}</div>
          </div>
          <div class="sp-kpi-box">
            <div class="sp-kpi-lbl">Факт / Цель</div>
            <div class="sp-kpi-val blue">${avgActual !== null ? (avgActual + ' ч') : '—'}</div>
            <div class="sp-kpi-sub">цель ${targetH} ч${state.sleepGoal.targetBedTime ? (' • отбой ' + esc(state.sleepGoal.targetBedTime)) : ''}</div>
          </div>
        </div>
        <div class="sp-tip-bar">${adviceTxt}</div>
      </div>
    `;
  },

  /* =========================================================
     3. КАЛЬКУЛЯТОР ЦИКЛОВ СНА (90 МИНУТ)
     ========================================================= */
  setCycleMode(mode) {
    this.cycleMode = mode;
    if (typeof renderSleepSphere === 'function') renderSleepSphere();
  },

  setCycleWakeTime(val) {
    this.cycleWakeTime = val || '07:30';
    if (typeof renderSleepSphere === 'function') renderSleepSphere();
  },

  renderCyclesCard() {
    const fallAsleepMin = 15;
    let chips = [];
    let desc = '';

    if (this.cycleMode === 'now') {
      const now = new Date();
      const nowMin = now.getHours() * 60 + now.getMinutes();
      desc = 'Если лечь прямо сейчас (+15 мин на засыпание), лучшее время будильника:';
      chips = [
        { cycles: 4, hrs: '6 ч',   time: minutesToTimeStr(nowMin + fallAsleepMin + 4 * 90), best: false },
        { cycles: 5, hrs: '7.5 ч', time: minutesToTimeStr(nowMin + fallAsleepMin + 5 * 90), best: true },
        { cycles: 6, hrs: '9 ч',   time: minutesToTimeStr(nowMin + fallAsleepMin + 6 * 90), best: false }
      ];
    } else {
      const wakeMin = timeToMinutes(this.cycleWakeTime) ?? (7 * 60 + 30);
      desc = `Чтобы встать в ${this.cycleWakeTime} бодрым (на границе цикла), ложитесь в:`;
      chips = [
        { cycles: 6, hrs: '9 ч',   time: minutesToTimeStr(wakeMin - fallAsleepMin - 6 * 90), best: false },
        { cycles: 5, hrs: '7.5 ч', time: minutesToTimeStr(wakeMin - fallAsleepMin - 5 * 90), best: true },
        { cycles: 4, hrs: '6 ч',   time: minutesToTimeStr(wakeMin - fallAsleepMin - 4 * 90), best: false }
      ];
    }

    return `
      <div class="card">
        <div class="item-title" style="font-size:15px;margin-bottom:8px">⏱ Калькулятор циклов (90 мин)</div>
        <div class="seg" style="margin-bottom:8px">
          <button type="button" class="${this.cycleMode === 'now' ? 'active' : ''}" onclick="LifeSleepPro.setCycleMode('now')">Ложусь сейчас</button>
          <button type="button" class="${this.cycleMode === 'wake' ? 'active' : ''}" onclick="LifeSleepPro.setCycleMode('wake')">Нужно встать в…</button>
        </div>
        ${this.cycleMode === 'wake' ? `
          <div class="row" style="align-items:center;margin-bottom:8px">
            <span class="item-sub" style="margin:0;flex:1">Время будильника:</span>
            <input type="time" style="flex:1" value="${esc(this.cycleWakeTime)}" onchange="LifeSleepPro.setCycleWakeTime(this.value)">
          </div>
        ` : ''}
        <div class="item-sub" style="margin-bottom:2px">${esc(desc)}</div>
        <div class="sp-cycles-grid">
          ${chips.map(c => `
            <div class="sp-cycle-chip ${c.best ? 'best' : ''}">
              <div class="sp-cycle-time">${esc(c.time)}</div>
              <div class="sp-cycle-meta">${c.cycles} цикл. • ${c.hrs}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  /* =========================================================
     4. ГРАФИК РЕЖИМА, СОЦИАЛЬНЫЙ ДЖЕТЛАГ И ХРОНОТИП
     ========================================================= */
  setScheduleDays(n) {
    this.scheduleDays = n;
    if (typeof renderSleepSphere === 'function') renderSleepSphere();
  },

  renderScheduleAndJetlagCard() {
    const norm = this.getEffectiveNorm();
    const keys = getLastNDays(this.scheduleDays);
    const all = state.sleep || [];

    const minWindow = -240;
    const spanWindow = 960;

    const weekdayBeds = [];
    const weekendBeds = [];
    const bedOffsets = [];
    const wakeMins = [];

    const rowsHtml = keys.map(k => {
      const dayRecs = all.filter(s => s.date === k);
      const main = dayRecs.find(s => !isNapRecord(s)) || dayRecs[0];
      const d = parseDateKey(k);
      const dayLbl = `${WEEKDAYS[d.getDay()]} ${d.getDate()}`;

      if (!main || !main
