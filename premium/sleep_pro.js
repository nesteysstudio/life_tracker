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

      if (!main || !main.bedTime || !main.wakeTime) {
        return `
          <div class="sp-tl-row">
            <span class="sp-tl-day">${esc(dayLbl)}</span>
            <div class="sp-tl-track"></div>
            <span class="sp-tl-hrs" style="color:var(--muted)">—</span>
          </div>
        `;
      }

      const bOff = bedtimeToOffset(main.bedTime);
      const wMin = timeToMinutes(main.wakeTime);
      if (wMin !== null && bOff !== null) {
        bedOffsets.push(bOff);
        wakeMins.push(wMin);
        const wd = d.getDay();
        if (wd === 0 || wd === 6) weekendBeds.push(bOff);
        else weekdayBeds.push(bOff);
      }

      const startClamped = Math.max(minWindow, Math.min(minWindow + spanWindow - 20, bOff ?? 0));
      const endRaw = (bOff ?? 0) + Number(main.hours || 0) * 60;
      const endClamped = Math.max(startClamped + 15, Math.min(minWindow + spanWindow, endRaw));
      const leftPct = ((startClamped - minWindow) / spanWindow) * 100;
      const widthPct = Math.max(4, ((endClamped - startClamped) / spanWindow) * 100);

      const hrs = Number(main.hours || 0);
      const cls = hrs >= norm.min ? 'good' : (hrs >= norm.min - 1.5 ? 'low' : 'bad');

      return `
        <div class="sp-tl-row" style="cursor:pointer" onclick="openSleepModal({ editId: ${main.id} })">
          <span class="sp-tl-day">${esc(dayLbl)}</span>
          <div class="sp-tl-track" title="${esc(main.bedTime)}–${esc(main.wakeTime)}">
            <div class="sp-tl-bar ${cls}" style="left:${leftPct.toFixed(1)}%;width:${widthPct.toFixed(1)}%"></div>
          </div>
          <span class="sp-tl-hrs">${hrs}ч</span>
        </div>
      `;
    }).join('');

    let stabilityTxt = '—';
    let stabilitySub = 'нужно 3+ ночи';
    if (bedOffsets.length >= 3) {
      const avgB = bedOffsets.reduce((a, b) => a + b, 0) / bedOffsets.length;
      const stdB = Math.sqrt(bedOffsets.reduce((a, b) => a + Math.pow(b - avgB, 2), 0) / bedOffsets.length);
      const avgW = wakeMins.reduce((a, b) => a + b, 0) / wakeMins.length;
      const stdW = Math.sqrt(wakeMins.reduce((a, b) => a + Math.pow(b - avgW, 2), 0) / wakeMins.length);
      const avgStd = (stdB + stdW) / 2;
      const score = Math.max(0, Math.min(100, Math.round(100 - avgStd * 0.75)));
      stabilityTxt = `${score}%`;
      stabilitySub = score >= 80 ? 'ровный ритм' : (score >= 55 ? 'умеренно' : 'режим скачет');
    }

    let jetlagTxt = '—';
    let jetlagSub = 'будни / вых.';
    if (weekdayBeds.length && weekendBeds.length) {
      const avgWd = weekdayBeds.reduce((a, b) => a + b, 0) / weekdayBeds.length;
      const avgWe = weekendBeds.reduce((a, b) => a + b, 0) / weekendBeds.length;
      const diffHrs = Number(((avgWe - avgWd) / 60).toFixed(1));
      jetlagTxt = `${diffHrs >= 0 ? '+' : ''}${diffHrs} ч`;
      jetlagSub = Math.abs(diffHrs) >= 1.5 ? 'сильный сдвиг' : 'комфортно';
    }

    let chronoTxt = '—';
    let chronoSub = 'по отбою';
    if (bedOffsets.length >= 2) {
      const avgB = bedOffsets.reduce((a, b) => a + b, 0) / bedOffsets.length;
      if (avgB <= -75) { chronoTxt = '🐦 Жаворонок'; chronoSub = 'до 22:45'; }
      else if (avgB <= 15) { chronoTxt = '🕊️ Голубь'; chronoSub = '22:45–00:15'; }
      else { chronoTxt = '🦉 Сова'; chronoSub = 'после 00:15'; }
    }

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:4px">
          <div class="item-title" style="font-size:15px">🌙 График режима и джетлаг</div>
          <div class="seg col-3" style="width:auto;margin:0">
            <button type="button" style="padding:4px 7px;font-size:11px" class="${this.scheduleDays === 7 ? 'active' : ''}" onclick="LifeSleepPro.setScheduleDays(7)">7д</button>
            <button type="button" style="padding:4px 7px;font-size:11px" class="${this.scheduleDays === 14 ? 'active' : ''}" onclick="LifeSleepPro.setScheduleDays(14)">14д</button>
            <button type="button" style="padding:4px 7px;font-size:11px" class="${this.scheduleDays === 30 ? 'active' : ''}" onclick="LifeSleepPro.setScheduleDays(30)">30д</button>
          </div>
        </div>
        <div class="sp-timeline-axis">
          <span>20:00</span><span>00:00</span><span>04:00</span><span>08:00</span><span>12:00</span>
        </div>
        <div class="sp-timeline-list">${rowsHtml}</div>
        <div class="sp-jetlag-grid">
          <div class="sp-kpi-box">
            <div class="sp-kpi-lbl">Стабильность</div>
            <div class="sp-kpi-val mint" style="font-size:15px">${stabilityTxt}</div>
            <div class="sp-kpi-sub">${esc(stabilitySub)}</div>
          </div>
          <div class="sp-kpi-box">
            <div class="sp-kpi-lbl">Джетлаг</div>
            <div class="sp-kpi-val amber" style="font-size:15px">${jetlagTxt}</div>
            <div class="sp-kpi-sub">${esc(jetlagSub)}</div>
          </div>
          <div class="sp-kpi-box">
            <div class="sp-kpi-lbl">Хронотип</div>
            <div class="sp-kpi-val" style="font-size:13px">${chronoTxt}</div>
            <div class="sp-kpi-sub">${esc(chronoSub)}</div>
          </div>
        </div>
      </div>
    `;
  },

  /* =========================================================
     5. ФАКТОРЫ СНА + «+ СВОЙ ТЕГ» + АНАЛИТИКА ВЛИЯНИЯ
     ========================================================= */
  getAllFactors() {
    this.ensureState();
    const isPro = this.isProActive();
    const customs = (state.sleepCustomFactors || []).map(f => ({
      id: f.id,
      icon: f.icon || '🏷',
      label: f.label,
      isCustom: true,
      readonly: !isPro
    }));
    return SP_DEFAULT_FACTORS.concat(customs);
  },

  getFactorById(id) {
    return this.getAllFactors().find(f => f.id === id) || null;
  },

  prepareSleepModal(existing) {
    this.ensureModals();
    this.ensureState();
    this.draftFactors = (existing && Array.isArray(existing.factors)) ? existing.factors.slice() : [];
    this.renderSleepModalFactors();
  },

  toggleDraftFactor(id) {
    if (!this.requirePro('Факторы сна')) return;
    const idx = this.draftFactors.indexOf(id);
    if (idx >= 0) this.draftFactors.splice(idx, 1);
    else this.draftFactors.push(id);
    haptic('light');
    this.renderSleepModalFactors();
  },

  collectSleepModalFactors() {
    return this.isProActive() ? this.draftFactors.slice() : [];
  },

  renderSleepModalFactors() {
    const box = document.getElementById('sp-modal-factors-picker');
    if (!box) return;
    const isPro = this.isProActive();
    const factors = this.getAllFactors();
    box.innerHTML = factors.map(f => {
      const on = isPro && this.draftFactors.includes(f.id);
      const st = on
        ? 'background:rgba(59,130,246,0.22);border-color:var(--blue);color:var(--blue);font-weight:700'
        : '';
      return `<button type="button" class="tag-pick ${on ? 'active' : ''}" style="${st}" onclick="LifeSleepPro.toggleDraftFactor('${this.escJs(f.id)}')">${esc(f.icon)} ${esc(f.label)}</button>`;
    }).join('') + `<button type="button" class="tag-pick" style="border-style:dashed" onclick="LifeSleepPro.openCustomFactorModal()">+ Свой тег${isPro ? '' : ' 🔒'}</button>`;

    const badge = document.getElementById('sp-modal-factors-badge');
    if (badge) badge.style.display = isPro ? 'none' : 'inline-block';
  },

  openCustomFactorModal() {
    if (!this.requirePro('Свои теги факторов сна')) return;
    this.ensureModals();
    this.customFactorIcon = SP_FACTOR_ICONS[0];
    document.getElementById('spcf-name').value = '';
    this.renderCustomFactorModal();
    document.getElementById('sp-factor-modal').classList.add('open');
  },

  setCustomFactorIcon(ic) {
    this.customFactorIcon = ic;
    this.renderCustomFactorModal();
  },

  renderCustomFactorModal() {
    this.ensureState();
    const icBox = document.getElementById('spcf-icons');
    if (icBox) {
      icBox.innerHTML = SP_FACTOR_ICONS.map(ic => `
        <button type="button" class="sp-icon-btn ${ic === this.customFactorIcon ? 'active' : ''}" onclick="LifeSleepPro.setCustomFactorIcon('${ic}')">${ic}</button>
      `).join('');
    }
    const listBox = document.getElementById('spcf-list');
    if (listBox) {
      const list = state.sleepCustomFactors || [];
      listBox.innerHTML = list.length ? list.map(f => `
        <div class="item" style="padding:7px 0">
          <div class="item-main"><div class="item-title" style="font-size:13.5px">${esc(f.icon)} ${esc(f.label)}</div></div>
          <button type="button" class="del" onclick="LifeSleepPro.deleteCustomFactor('${this.escJs(f.id)}')">×</button>
        </div>
      `).join('') : '<div class="item-sub">Своих тегов пока нет</div>';
    }
  },

  saveCustomFactor() {
    this.ensureState();
    const label = document.getElementById('spcf-name').value.trim().slice(0, 20);
    if (!label) return showToast('Введите название тега');
    const newId = 'sf_' + Date.now();
    state.sleepCustomFactors.push({ id: newId, icon: this.customFactorIcon, label });
    this.draftFactors.push(newId);
    document.getElementById('spcf-name').value = '';
    haptic('success');
    saveAndRender();
    this.renderCustomFactorModal();
    this.renderSleepModalFactors();
    showToast(`Тег «${label}» добавлен`);
  },

  deleteCustomFactor(id) {
    this.ensureState();
    state.sleepCustomFactors = (state.sleepCustomFactors || []).filter(f => f.id !== id);
    this.draftFactors = this.draftFactors.filter(x => x !== id);
    haptic('light');
    saveAndRender();
    this.renderCustomFactorModal();
    this.renderSleepModalFactors();
  },

  renderRecordFactorsHtml(s) {
    if (!s || !Array.isArray(s.factors) || !s.factors.length) return '';
    const chips = s.factors.map(id => {
      const f = this.getFactorById(id);
      return f ? `<span class="sp-tag-mini">${esc(f.icon)} ${esc(f.label)}</span>` : '';
    }).filter(Boolean);
    return chips.length ? `<div class="sp-tags-inline">${chips.join('')}</div>` : '';
  },

  renderFactorsImpactCard() {
    const all = (state.sleep || []).filter(s => Array.isArray(s.factors) && s.factors.length > 0);
    if (!all.length) {
      return `
        <div class="card">
          <div class="item-title" style="font-size:15px;margin-bottom:4px">🧪 Влияние факторов на сон</div>
          <div class="item-sub">Отмечайте факторы при записи сна (кофе, спорт, телефон или свои теги) — здесь появится статистика, что улучшает или портит ваше утро.</div>
        </div>
      `;
    }

    const statsMap = new Map();
    all.forEach(s => {
      const hrs = Number(s.hours || 0);
      const isGood = s.quality === 'Бодро';
      const isBad = s.quality === 'Разбито';
      s.factors.forEach(fid => {
        if (!statsMap.has(fid)) statsMap.set(fid, { count: 0, hrsSum: 0, good: 0, bad: 0 });
        const st = statsMap.get(fid);
        st.count++;
        st.hrsSum += hrs;
        if (isGood) st.good++;
        if (isBad) st.bad++;
      });
    });

    const rows = Array.from(statsMap.entries())
      .map(([fid, st]) => {
        const meta = this.getFactorById(fid) || { icon: '🏷', label: fid };
        const avgH = Number((st.hrsSum / st.count).toFixed(1));
        const goodPct = Math.round((st.good / st.count) * 100);
        const badPct = Math.round((st.bad / st.count) * 100);
        let cls = 'neu';
        let verdict = `${avgH} ч ср.`;
        if (goodPct >= 60) { cls = 'pos'; verdict = `Бодро ${goodPct}% • ${avgH} ч`; }
        else if (badPct >= 50) { cls = 'neg'; verdict = `Разбито ${badPct}% • ${avgH} ч`; }
        return { meta, count: st.count, cls, verdict };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return `
      <div class="card">
        <div class="item-title" style="font-size:15px;margin-bottom:6px">🧪 Влияние факторов на сон</div>
        ${rows.map(r => `
          <div class="sp-factor-row">
            <span>${esc(r.meta.icon)} ${esc(r.meta.label)} <span class="item-sub">(${r.count}×)</span></span>
            <span class="sp-factor-pill ${r.cls}">${esc(r.verdict)}</span>
          </div>
        `).join('')}
      </div>
    `;
  },

  /* =========================================================
     6. ВЕЧЕРНИЙ РИТУАЛ + БЫСТРЫЙ POWER NAP
     ========================================================= */
  toggleRitualItem(ritualId) {
    if (!this.requirePro('Вечерний ритуал')) return;
    this.ensureState();
    const key = selectedDate || todayStr();
    if (!state.sleepRitualLogs[key] || typeof state.sleepRitualLogs[key] !== 'object') {
      state.sleepRitualLogs[key] = {};
    }
    const dayLog = state.sleepRitualLogs[key];
    if (dayLog[ritualId]) delete dayLog[ritualId];
    else dayLog[ritualId] = true;
    haptic(dayLog[ritualId] ? 'success' : 'light');
    saveAndRender();
  },

  addRitualItem() {
    if (!this.requirePro('Настройка вечернего ритуала')) return;
    this.ensureState();
    const title = prompt('Новый шаг вечернего ритуала (напр. Чай с ромашкой, Растяжка):', '');
    if (!title || !title.trim()) return;
    state.sleepRituals.push({ id: 'rit_' + Date.now(), title: title.trim().slice(0, 40) });
    haptic('success');
    saveAndRender();
    showToast('Шаг добавлен в ритуал');
  },

  deleteRitualItem(id) {
    this.ensureState();
    state.sleepRituals = (state.sleepRituals || []).filter(r => r.id !== id);
    haptic('light');
    saveAndRender();
  },

  startPowerNap(minutes) {
    if (!this.requirePro('Таймер Power Nap')) return;
    this.stopPowerNap(false);
    this.nap = {
      running: true,
      remainingSec: minutes * 60,
      durationMin: minutes,
      startedAtStr: nowTimeStr(),
      intervalId: setInterval(() => this.tickPowerNap(), 1000)
    };
    haptic('success');
    if (typeof renderSleepSphere === 'function') renderSleepSphere();
    showToast(`😴 Power Nap запущен на ${minutes} мин`);
  },

  tickPowerNap() {
    if (!this.nap.running) return;
    this.nap.remainingSec -= 1;
    if (this.nap.remainingSec <= 0) {
      this.finishPowerNap(true);
      return;
    }
    const el = document.getElementById('sp-nap-timer-val');
    if (el) {
      const m = Math.floor(this.nap.remainingSec / 60);
      const s = this.nap.remainingSec % 60;
      el.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
  },

  finishPowerNap(autoComplete) {
    const startStr = this.nap.startedAtStr || nowTimeStr();
    const elapsedSec = Math.max(60, this.nap.durationMin * 60 - this.nap.remainingSec);
    const hrs = Number(Math.max(0.2, elapsedSec / 3600).toFixed(1));
    this.stopPowerNap(false);

    const wakeStr = nowTimeStr();
    if (!Array.isArray(state.sleep)) state.sleep = [];
    state.sleep.unshift({
      id: Date.now() + Math.floor(Math.random() * 1000),
      date: todayStr(),
      bedTime: startStr,
      wakeTime: wakeStr,
      hours: hrs,
      quality: 'Бодро',
      factors: ['nap'],
      note: `Power Nap (${Math.round(elapsedSec / 60)} мин)`
    });
    haptic('success');
    saveAndRender();
    showToast(autoComplete ? `⏰ Power Nap завершён! Записано +${hrs} ч` : `Power Nap сохранён (+${hrs} ч)`);
  },

  stopPowerNap(showMsg) {
    if (this.nap.intervalId) clearInterval(this.nap.intervalId);
    this.nap.intervalId = null;
    this.nap.running = false;
    this.nap.remainingSec = 0;
    if (typeof renderSleepSphere === 'function') renderSleepSphere();
    if (showMsg && typeof showToast === 'function') showToast('Таймер дневного сна остановлен');
  },

  renderRitualAndNapCard() {
    this.ensureState();
    const key = selectedDate || todayStr();
    const dayLog = state.sleepRitualLogs[key] || {};
    const list = state.sleepRituals || [];
    const doneCount = list.filter(r => dayLog[r.id]).length;

    let napHtml = '';
    if (this.nap.running) {
      const m = Math.floor(this.nap.remainingSec / 60);
      const s = this.nap.remainingSec % 60;
      const tStr = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      napHtml = `
        <div class="sp-nap-active">
          <div>
            <div class="item-sub" style="margin:0">Power Nap (${this.nap.durationMin} мин)</div>
            <div class="sp-nap-timer" id="sp-nap-timer-val">${tStr}</div>
          </div>
          <div style="display:flex;gap:6px;align-items:center">
            <button type="button" class="qdate-btn active" onclick="LifeSleepPro.finishPowerNap(false)">Записать</button>
            <button type="button" class="del" onclick="LifeSleepPro.stopPowerNap(true)">×</button>
          </div>
        </div>
      `;
    } else {
      napHtml = `
        <div class="home-sec-head" style="margin-bottom:6px">
          <div>
            <div class="item-title" style="font-size:14px">⚡ Быстрый дневной сон (Power Nap)</div>
            <div class="item-sub">Таймер с автозаписью в дневник сна</div>
          </div>
        </div>
        <div class="row" style="margin-bottom:0">
          <button type="button" class="btn-ghost" style="flex:1;margin-bottom:0" onclick="LifeSleepPro.startPowerNap(20)">⚡ 20 мин (бодрость)</button>
          <button type="button" class="btn-ghost" style="flex:1;margin-bottom:0" onclick="LifeSleepPro.startPowerNap(90)">🌙 90 мин (цикл)</button>
        </div>
      `;
    }

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:4px">
          <div>
            <div class="item-title" style="font-size:15px">🕯 Вечерний ритуал <span class="count-pill">${doneCount}/${list.length}</span></div>
            <div class="item-sub">Подготовка ко сну на ${esc(prettyDate(key))}</div>
          </div>
          <button type="button" class="link-btn" onclick="LifeSleepPro.addRitualItem()">+ Шаг</button>
        </div>
        ${list.map(r => {
          const on = !!dayLog[r.id];
          return `
            <div class="sp-ritual-row" onclick="LifeSleepPro.toggleRitualItem('${this.escJs(r.id)}')">
              <div class="sp-ritual-left">
                <span class="sp-ritual-box ${on ? 'on' : ''}">${on ? '✓' : ''}</span>
                <span class="sp-ritual-txt ${on ? 'done' : ''}">${esc(r.title)}</span>
              </div>
              <button type="button" class="del" onclick="event.stopPropagation(); LifeSleepPro.deleteRitualItem('${this.escJs(r.id)}')">×</button>
            </div>
          `;
        }).join('')}
        <div class="sp-nap-box">${napHtml}</div>
      </div>
    `;
  },

  /* =========================================================
     7. ЭКСПОРТ ДНЕВНИКА СНА В CSV
     ========================================================= */
  openExportModal() {
    if (!this.requirePro('Экспорт дневника сна в CSV')) return;
    this.ensureModals();
    document.getElementById('sp-export-modal').classList.add('open');
  },

  buildCsv(scope) {
    const last30 = getLastNDays(30);
    const rows = (state.sleep || [])
      .filter(s => scope === 'all' || last30.includes(s.date))
      .slice()
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

    const escCsv = v => {
      const s = String(v === undefined || v === null ? '' : v);
      return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };

    const lines = [['Дата', 'Отбой', 'Подъём', 'Часов', 'Тип', 'Самочувствие', 'Факторы', 'Заметка'].join(';')];
    rows.forEach(s => {
      const facs = Array.isArray(s.factors)
        ? s.factors.map(id => { const f = this.getFactorById(id); return f ? f.label : id; }).join(', ')
        : '';
      lines.push([
        escCsv(s.date || ''),
        escCsv(s.bedTime || ''),
        escCsv(s.wakeTime || ''),
        escCsv(String(s.hours || 0).replace('.', ',')),
        escCsv(isNapRecord(s) ? 'Дневной' : 'Ночной'),
        escCsv(s.quality || ''),
        escCsv(facs),
        escCsv(s.note || '')
      ].join(';'));
    });
    return '\uFEFF' + lines.join('\r\n');
  },

  downloadCsv(scope) {
    const csv = this.buildCsv(scope);
    const fileName = scope === 'all' ? 'life_tracker_sleep_all.csv' : 'life_tracker_sleep_30d.csv';
    try {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      showToast(`Файл ${fileName} скачан`);
    } catch (e) {
      this.copyCsv(scope);
    }
  },

  copyCsv(scope) {
    const csv = this.buildCsv(scope).replace(/^\uFEFF/, '');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(csv)
        .then(() => showToast('CSV скопирован в буфер обмена'))
        .catch(() => showToast('Не удалось скопировать CSV'));
    } else {
      showToast('Буфер обмена недоступен');
    }
  },

  /* =========================================================
     ОБЩИЙ РЕНДЕР ВСЕХ PRO-БЛОКОВ В СФЕРЕ СОН
     ========================================================= */
  renderProSections() {
    this.ensureState();
    if (!this.isProActive()) {
      return `
        <button type="button" class="sp-teaser" onclick="LifeSleepPro.requirePro('Сон PRO')">
          <div>
            <div class="item-title" style="font-size:14px">🌙 Сон PRO: долг сна, циклы 90 мин и джетлаг <span class="sp-pro-pill">PRO</span></div>
            <div class="item-sub">График режима, факторы сна со своими тегами, ритуал, Power Nap и CSV</div>
          </div>
          <span class="set-menu-arr">🔒</span>
        </button>
      `;
    }

    return `
      <div class="sp-top-actions">
        <button type="button" class="qdate-btn" onclick="LifeSleepPro.openGoalModal()">🎯 Своя цель</button>
        <button type="button" class="qdate-btn" style="color:var(--mint);border-color:var(--mint)" onclick="LifeSleepPro.openExportModal()">📥 Экспорт CSV</button>
      </div>
      ${this.renderSleepDebtCard()}
      ${this.renderCyclesCard()}
      ${this.renderScheduleAndJetlagCard()}
      ${this.renderFactorsImpactCard()}
      ${this.renderRitualAndNapCard()}
    `;
  },

  /* =========================================================
     ДИНАМИЧЕСКИЕ МОДАЛКИ PRO + ВСТРОЙКА ФАКТОРОВ В #sleep-modal
     ========================================================= */
  ensureModals() {
    if (!document.getElementById('sp-inline-fix-style')) {
      const st = document.createElement('style');
      st.id = 'sp-inline-fix-style';
      st.textContent = `
        #sp-modal-factors-picker .tag-pick.active {
          background: rgba(59, 130, 246, 0.22) !important;
          border-color: var(--blue) !important;
          color: var(--blue) !important;
          font-weight: 700 !important;
        }
        .sp-tags-inline { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
        .sp-tag-mini { font-size: 10.5px; padding: 2px 7px; border-radius: 99px; background: var(--input-bg); border: 1px solid var(--border); color: var(--text-soft); }
      `;
      document.head.appendChild(st);
    }

    const smSub = document.getElementById('sm-submit-btn');
    if (smSub && !document.getElementById('sp-modal-factors-wrap')) {
      const sec = document.createElement('div');
      sec.id = 'sp-modal-factors-wrap';
      sec.className = 'sp-modal-sec';
      sec.innerHTML = `
        <span class="field-lbl">Факторы сна <span id="sp-modal-factors-badge" class="sp-pro-pill">PRO</span></span>
        <div class="tag-picker" id="sp-modal-factors-picker" style="margin-bottom:0"></div>
      `;
      smSub.parentNode.insertBefore(sec, smSub);
    }

    if (document.getElementById('sp-goal-modal')) return;
    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <!-- Своя цель сна -->
      <div class="modal-bg" id="sp-goal-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">🎯 Личная цель сна</div>
            <button type="button" class="del" onclick="document.getElementById('sp-goal-modal').classList.remove('open')">×</button>
          </div>
          <div class="field">
            <label class="field-lbl" for="spg-hours">Целевая длительность, часов (пусто = норма по возрасту)</label>
            <input id="spg-hours" type="number" step="0.5" min="4" max="12" inputmode="decimal" placeholder="Напр. 7.5">
          </div>
          <div class="field">
            <label class="field-lbl" for="spg-bed">Целевое время отбоя</label>
            <input id="spg-bed" type="time" value="23:00">
          </div>
          <button type="button" class="btn-blue" onclick="LifeSleepPro.saveGoalFromModal()">Сохранить цель</button>
        </div>
      </div>

      <!-- Свои теги факторов сна -->
      <div class="modal-bg" id="sp-factor-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">🏷 Свой тег фактора сна</div>
            <button type="button" class="del" onclick="document.getElementById('sp-factor-modal').classList.remove('open')">×</button>
          </div>
          <div class="field">
            <label class="field-lbl" for="spcf-name">Название фактора</label>
            <input id="spcf-name" type="text" placeholder="Напр. Магний, Поздний ужин, Прогулка">
          </div>
          <div class="field">
            <span class="field-lbl">Иконка</span>
            <div class="sp-icon-grid" id="spcf-icons"></div>
          </div>
          <button type="button" class="btn-blue" style="margin-bottom:14px" onclick="LifeSleepPro.saveCustomFactor()">+ Добавить тег</button>
          <span class="field-lbl">Мои теги</span>
          <div id="spcf-list" style="max-height:180px;overflow-y:auto"></div>
        </div>
      </div>

      <!-- Экспорт CSV -->
      <div class="modal-bg" id="sp-export-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">📥 Экспорт дневника сна (CSV)</div>
            <button type="button" class="del" onclick="document.getElementById('sp-export-modal').classList.remove('open')">×</button>
          </div>
          <div class="item-sub" style="margin-bottom:12px">Таблица в UTF-8 для Excel и Google Таблиц (даты, отбой/подъём, часы, факторы и заметки).</div>
          <div class="card" style="margin-bottom:10px">
            <div class="item-title" style="font-size:14px;margin-bottom:8px">Последние 30 дней</div>
            <div class="row" style="margin-bottom:0">
              <button type="button" class="btn-blue" style="flex:1;margin-bottom:0" onclick="LifeSleepPro.downloadCsv('30d')">Скачать .csv</button>
              <button type="button" class="btn-ghost" style="flex:1;margin-bottom:0" onclick="LifeSleepPro.copyCsv('30d')">Скопировать</button>
            </div>
          </div>
          <div class="card" style="margin-bottom:0">
            <div class="item-title" style="font-size:14px;margin-bottom:8px">Вся история сна</div>
            <div class="row" style="margin-bottom:0">
              <button type="button" class="btn-blue" style="flex:1;margin-bottom:0" onclick="LifeSleepPro.downloadCsv('all')">Скачать .csv</button>
              <button type="button" class="btn-ghost" style="flex:1;margin-bottom:0" onclick="LifeSleepPro.copyCsv('all')">Скопировать</button>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
  }
};
