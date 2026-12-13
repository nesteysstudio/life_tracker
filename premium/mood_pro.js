/* === СОСТОЯНИЕ PRO: ТЕПЛОВАЯ КАРТА, ВЫГОРАНИЕ, МАТРИЦА ФАКТОРОВ, SOS-ДЫХАНИЕ, 3 ОПОРЫ ДНЯ, CSV (ПАПКА premium/) === */

const MDP_BREATH_PROTOCOLS = {
  box: {
    id: 'box',
    title: 'Квадрат 4–4–4–4',
    desc: 'Фокус и выравнивание пульса',
    phases: [
      { label: 'Вдох носом', sec: 4, color: 'var(--mint)' },
      { label: 'Задержка',   sec: 4, color: 'var(--blue)' },
      { label: 'Выдох ртом', sec: 4, color: 'var(--purple)' },
      { label: 'Пауза',      sec: 4, color: 'var(--muted)' }
    ]
  },
  sleep478: {
    id: 'sleep478',
    title: 'Успокоение 4–7–8',
    desc: 'Снятие тревоги и подготовка ко сну',
    phases: [
      { label: 'Вдох носом', sec: 4, color: 'var(--mint)' },
      { label: 'Задержка',   sec: 7, color: 'var(--blue)' },
      { label: 'Плавный выдох', sec: 8, color: 'var(--purple)' }
    ]
  },
  reset: {
    id: 'reset',
    title: 'Сброс стресса 4–2–6',
    desc: 'Быстрая перезагрузка за 1 минуту',
    phases: [
      { label: 'Глубокий вдох', sec: 4, color: 'var(--mint)' },
      { label: 'Короткая пауза', sec: 2, color: 'var(--blue)' },
      { label: 'Длинный выдох', sec: 6, color: 'var(--amber)' }
    ]
  }
};

const LifeMoodPro = {
  heatDays: 30,         // 30 | 90
  burnoutDays: 7,       // 7 | 14
  protocolId: 'box',    // 'box' | 'sleep478' | 'reset'
  sos: {
    running: false,
    phaseIdx: 0,
    secLeft: 4,
    cycles: 0,
    timerId: null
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

  ensureState() {
    if (typeof state === 'undefined' || !state) return;
    if (!Array.isArray(state.moods)) state.moods = [];
    if (!Array.isArray(state.customMoodTags)) state.customMoodTags = [];
    if (!state.moodGratitude || typeof state.moodGratitude !== 'object') {
      state.moodGratitude = {};
    }
  },

  /* =========================================================
     1. ТЕПЛОВАЯ КАРТА НАСТРОЕНИЯ (30 / 90 ДНЕЙ)
     ========================================================= */
  setHeatDays(n) {
    this.heatDays = n;
    if (typeof renderMoodSphere === 'function') renderMoodSphere();
  },

  renderHeatmapCard() {
    const keys = getLastNDays(this.heatDays).reverse();
    let logged = 0;
    let goodDays = 0;

    const cellsHtml = keys.map(k => {
      const s = getDayMoodSummary(k);
      let cls = '';
      if (s.count > 0) {
        logged++;
        const r = Math.max(1, Math.min(5, Math.round(s.mood)));
        cls = 'v' + r;
        if (r >= 4) goodDays++;
      }
      const sel = k === selectedDate ? 'sel' : '';
      const tip = s.count > 0 ? `${prettyDate(k)}: настроение ${s.mood}/5` : `${prettyDate(k)}: нет отметки`;
      return `<button type="button" class="mdp-heat-cell ${cls} ${sel}" title="${esc(tip)}" onclick="selectDate('${k}')"></button>`;
    }).join('');

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:4px">
          <div>
            <div class="item-title" style="font-size:15px">🗓 Карта настроения</div>
            <div class="item-sub">Отмечено ${logged} из ${this.heatDays} дн. • Хороших: ${goodDays}</div>
          </div>
          <div class="seg" style="width:auto;margin:0">
            <button type="button" style="padding:4px 9px;font-size:11.5px" class="${this.heatDays === 30 ? 'active' : ''}" onclick="LifeMoodPro.setHeatDays(30)">30д</button>
            <button type="button" style="padding:4px 9px;font-size:11.5px" class="${this.heatDays === 90 ? 'active' : ''}" onclick="LifeMoodPro.setHeatDays(90)">90д</button>
          </div>
        </div>
        <div class="mdp-heat-grid ${this.heatDays === 90 ? 'd90' : ''}">${cellsHtml}</div>
        <div class="mdp-heat-legend">
          <span>Нажмите на день для просмотра</span>
          <span class="mdp-heat-swatches">
            <i style="background:#ef4444"></i>
            <i style="background:#f59e0b"></i>
            <i style="background:#3b82f6"></i>
            <i style="background:#34d399"></i>
            <i style="background:#10b981"></i>
          </span>
        </div>
      </div>
    `;
  },

  /* =========================================================
     2. ИНДЕКС ВЫГОРАНИЯ И БАЛАНС «ЭНЕРГИЯ VS СТРЕСС»
     ========================================================= */
  setBurnoutDays(n) {
    this.burnoutDays = n;
    if (typeof renderMoodSphere === 'function') renderMoodSphere();
  },

  renderBurnoutCard() {
    const keys = getLastNDays(this.burnoutDays);
    const active = keys.map(k => getDayMoodSummary(k)).filter(s => s.count > 0);

    if (!active.length) {
      return `
        <div class="card">
          <div class="item-title" style="font-size:15px;margin-bottom:4px">🔥 Индекс выгорания</div>
          <div class="item-sub">Отметьте состояние хотя бы за пару дней — оценим баланс энергии, стресса и риск выгорания.</div>
        </div>
      `;
    }

    const avgEnergy = Number((active.reduce((a, s) => a + s.energy, 0) / active.length).toFixed(1));
    const avgStress = Number((active.reduce((a, s) => a + s.stress, 0) / active.length).toFixed(1));
    const highStressDays = active.filter(s => s.stress >= 4).length;

    // Индекс выгорания 0..100: растёт при высоком стрессе и низкой энергии
    const riskRaw = ((avgStress - 1) / 4) * 55 + ((5 - avgEnergy) / 4) * 45;
    const riskPct = Math.max(0, Math.min(100, Math.round(riskRaw)));

    let riskLbl = 'Низкий';
    let riskCls = 'mint';
    let tip = 'Отличный баланс ресурса! Энергии хватает, стресс под контролем.';

    if (riskPct >= 65) {
      riskLbl = 'Высокий';
      riskCls = 'danger';
      tip = '⚠️ Стресс заметно перевешивает энергию. Запланируйте разгрузочный вечер без задач, ранний сон и 2–3 минуты дыхания 4–7–8.';
    } else if (riskPct >= 40) {
      riskLbl = 'Умеренный';
      riskCls = 'amber';
      tip = 'Нагрузка ощутима. Следите за сном и добавьте короткие паузы днём, чтобы не уйти в переутомление.';
    }

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:4px">
          <div class="item-title" style="font-size:15px">🔥 Индекс выгорания</div>
          <div class="seg" style="width:auto;margin:0">
            <button type="button" style="padding:4px 9px;font-size:11.5px" class="${this.burnoutDays === 7 ? 'active' : ''}" onclick="LifeMoodPro.setBurnoutDays(7)">7 дн.</button>
            <button type="button" style="padding:4px 9px;font-size:11.5px" class="${this.burnoutDays === 14 ? 'active' : ''}" onclick="LifeMoodPro.setBurnoutDays(14)">14 дн.</button>
          </div>
        </div>
        <div class="mdp-grid-3">
          <div class="mdp-kpi-box">
            <div class="mdp-kpi-lbl">Риск</div>
            <div class="mdp-kpi-val ${riskCls}">${riskPct}%</div>
            <div class="mdp-kpi-sub">${esc(riskLbl)}</div>
          </div>
          <div class="mdp-kpi-box">
            <div class="mdp-kpi-lbl">Ср. энергия</div>
            <div class="mdp-kpi-val blue">${avgEnergy} / 5</div>
            <div class="mdp-kpi-sub">${active.length} дн. с отметкой</div>
          </div>
          <div class="mdp-kpi-box">
            <div class="mdp-kpi-lbl">Ср. стресс</div>
            <div class="mdp-kpi-val ${avgStress >= 3.5 ? 'danger' : 'amber'}">${avgStress} / 5</div>
            <div class="mdp-kpi-sub">пиков ≥4: ${highStressDays}</div>
          </div>
        </div>
        <div class="mdp-tip-bar">${esc(tip)}</div>
      </div>
    `;
  },

  /* =========================================================
     3. МАТРИЦА ВЛИЯНИЯ ФАКТОРОВ (ЗАРЯЖАЕТ / ВЫСАСЫВАЕТ)
     ========================================================= */
  renderFactorMatrixCard() {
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

    const all = Array.from(tagStats.values())
      .map(x => ({ tag: x.tag, avg: Number((x.sum / x.count).toFixed(1)), count: x.count }));

    if (all.length < 2) {
      return `
        <div class="card">
          <div class="item-title" style="font-size:15px;margin-bottom:4px">⚖️ Заряжает / Высасывает</div>
          <div class="item-sub">Отмечайте теги в чек-инах — разложим факторы на те, что дают ресурс, и те, что забирают силы.</div>
        </div>
      `;
    }

    const boosters = all.filter(x => x.avg >= 3.5).sort((a, b) => b.avg - a.avg || b.count - a.count).slice(0, 4);
    const drainers = all.filter(x => x.avg < 3.5).sort((a, b) => a.avg - b.avg || b.count - a.count).slice(0, 4);

    return `
      <div class="card">
        <div class="item-title" style="font-size:15px;margin-bottom:2px">⚖️ Заряжает / Высасывает</div>
        <div class="item-sub">Анализ факторов по среднему индексу ресурса (1–5)</div>
        <div class="mdp-matrix-grid">
          <div class="mdp-matrix-col">
            <div class="mdp-matrix-title" style="color:var(--mint)">⚡ Заряжает</div>
            ${boosters.length ? boosters.map(b => `
              <div class="mdp-matrix-item">
                <span>${esc(b.tag)}</span>
                <b style="color:var(--mint)">${b.avg}</b>
              </div>
            `).join('') : '<div class="item-sub">Пока мало данных</div>'}
          </div>
          <div class="mdp-matrix-col">
            <div class="mdp-matrix-title" style="color:var(--danger)">🪫 Высасывает</div>
            ${drainers.length ? drainers.map(d => `
              <div class="mdp-matrix-item">
                <span>${esc(d.tag)}</span>
                <b style="color:var(--danger)">${d.avg}</b>
              </div>
            `).join('') : '<div class="item-sub">Явных нет</div>'}
          </div>
        </div>
      </div>
    `;
  },

  /* =========================================================
     4. ПРОДВИНУТЫЕ ДЫХАТЕЛЬНЫЕ ПРАКТИКИ (SOS-ПЕРЕЗАГРУЗКА)
     ========================================================= */
  setBreathProtocol(id) {
    if (!MDP_BREATH_PROTOCOLS[id]) return;
    this.stopSosBreath(false);
    this.protocolId = id;
    if (typeof renderMoodSphere === 'function') renderMoodSphere();
  },

  toggleSosBreath() {
    if (!this.requirePro('Дыхательные практики PRO')) return;
    if (this.sos.running) {
      this.stopSosBreath(true);
      return;
    }
    const proto = MDP_BREATH_PROTOCOLS[this.protocolId] || MDP_BREATH_PROTOCOLS.box;
    this.sos = {
      running: true,
      phaseIdx: 0,
      secLeft: proto.phases[0].sec,
      cycles: 0,
      timerId: setInterval(() => this.tickSosBreath(), 1000)
    };
    haptic('light');
    this.updateSosBreathUI();
  },

  stopSosBreath(rerender) {
    if (this.sos.timerId) clearInterval(this.sos.timerId);
    this.sos.timerId = null;
    this.sos.running = false;
    this.sos.phaseIdx = 0;
    const proto = MDP_BREATH_PROTOCOLS[this.protocolId] || MDP_BREATH_PROTOCOLS.box;
    this.sos.secLeft = proto.phases[0].sec;
    if (rerender) this.updateSosBreathUI();
  },

  tickSosBreath() {
    if (!this.sos.running) return;
    const proto = MDP_BREATH_PROTOCOLS[this.protocolId] || MDP_BREATH_PROTOCOLS.box;
    this.sos.secLeft -= 1;
    if (this.sos.secLeft <= 0) {
      this.sos.phaseIdx = (this.sos.phaseIdx + 1) % proto.phases.length;
      if (this.sos.phaseIdx === 0) this.sos.cycles += 1;
      this.sos.secLeft = proto.phases[this.sos.phaseIdx].sec;
      haptic('light');
    }
    this.updateSosBreathUI();
  },

  updateSosBreathUI() {
    const box = document.getElementById('mdp-sos-box');
    const phEl = document.getElementById('mdp-sos-phase');
    const secEl = document.getElementById('mdp-sos-sec');
    const cycEl = document.getElementById('mdp-sos-cyc');
    const btnEl = document.getElementById('mdp-sos-btn');
    if (!phEl || !secEl || !btnEl) return;

    const proto = MDP_BREATH_PROTOCOLS[this.protocolId] || MDP_BREATH_PROTOCOLS.box;
    const ph = proto.phases[this.sos.phaseIdx] || proto.phases[0];

    if (box) box.classList.toggle('active', this.sos.running);
    phEl.textContent = this.sos.running ? ph.label : proto.title;
    phEl.style.color = this.sos.running ? ph.color : 'var(--text)';
    secEl.textContent = this.sos.running ? `${this.sos.secLeft} с` : 'Готово';
    secEl.style.color = this.sos.running ? ph.color : 'var(--muted)';
    if (cycEl) cycEl.textContent = this.sos.cycles > 0 ? `Пройдено циклов: ${this.sos.cycles}` : proto.desc;
    btnEl.textContent = this.sos.running ? 'Остановить' : 'Начать практику';
  },

  renderSosBreathCard() {
    const proto = MDP_BREATH_PROTOCOLS[this.protocolId] || MDP_BREATH_PROTOCOLS.box;
    const ph = proto.phases[this.sos.phaseIdx] || proto.phases[0];

    return `
      <div class="card">
        <div class="item-title" style="font-size:15px;margin-bottom:8px">🌬 SOS-дыхание и перезагрузка</div>
        <div class="seg col-3" style="margin-bottom:0">
          <button type="button" style="font-size:11.5px" class="${this.protocolId === 'box' ? 'active' : ''}" onclick="LifeMoodPro.setBreathProtocol('box')">4–4–4–4</button>
          <button type="button" style="font-size:11.5px" class="${this.protocolId === 'sleep478' ? 'active' : ''}" onclick="LifeMoodPro.setBreathProtocol('sleep478')">4–7–8</button>
          <button type="button" style="font-size:11.5px" class="${this.protocolId === 'reset' ? 'active' : ''}" onclick="LifeMoodPro.setBreathProtocol('reset')">4–2–6</button>
        </div>
        <div class="mdp-breath-box ${this.sos.running ? 'active' : ''}" id="mdp-sos-box">
          <div class="mdp-breath-phase" id="mdp-sos-phase" style="color:${this.sos.running ? ph.color : 'var(--text)'}">${esc(this.sos.running ? ph.label : proto.title)}</div>
          <div class="mdp-breath-sec" id="mdp-sos-sec" style="color:${this.sos.running ? ph.color : 'var(--muted)'}">${this.sos.running ? (this.sos.secLeft + ' с') : 'Готово'}</div>
          <div class="item-sub" id="mdp-sos-cyc" style="margin-bottom:10px">${esc(this.sos.cycles > 0 ? ('Пройдено циклов: ' + this.sos.cycles) : proto.desc)}</div>
          <button type="button" class="btn-blue" id="mdp-sos-btn" style="margin-bottom:0" onclick="LifeMoodPro.toggleSosBreath()">${this.sos.running ? 'Остановить' : 'Начать практику'}</button>
        </div>
      </div>
    `;
  },

  /* =========================================================
     5. МИНИ-ДНЕВНИК БЛАГОДАРНОСТИ / 3 ОПОРЫ ДНЯ
     ========================================================= */
  addGratitudeItem() {
    if (!this.requirePro('3 опоры дня')) return;
    this.ensureState();
    const inp = document.getElementById('mdp-grat-input');
    const txt = (inp ? inp.value : '').trim();
    if (!txt) return showToast('Напишите короткую опору дня');

    const key = selectedDate || todayStr();
    if (!Array.isArray(state.moodGratitude[key])) state.moodGratitude[key] = [];
    if (state.moodGratitude[key].length >= 5) return showToast('Максимум 5 опор на один день');

    state.moodGratitude[key].push(txt.slice(0, 120));
    if (inp) inp.value = '';
    haptic('success');
    saveAndRender();
    showToast('Опора дня сохранена');
  },

  removeGratitudeItem(idx) {
    this.ensureState();
    const key = selectedDate || todayStr();
    if (!Array.isArray(state.moodGratitude[key])) return;
    state.moodGratitude[key].splice(idx, 1);
    haptic('light');
    saveAndRender();
  },

  renderGratitudeCard() {
    this.ensureState();
    const key = selectedDate || todayStr();
    const list = Array.isArray(state.moodGratitude[key]) ? state.moodGratitude[key] : [];

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:4px">
          <div>
            <div class="item-title" style="font-size:15px">✨ 3 опоры дня <span class="count-pill">${list.length}/3</span></div>
            <div class="item-sub">Что сегодня порадовало или получилось (${esc(prettyDate(key))})</div>
          </div>
        </div>
        ${list.map((txt, idx) => `
          <div class="mdp-grat-row">
            <span>${idx + 1}. ${esc(txt)}</span>
            <button type="button" class="del" onclick="LifeMoodPro.removeGratitudeItem(${idx})">×</button>
          </div>
        `).join('')}
        ${list.length < 5 ? `
          <div class="mdp-grat-add">
            <input id="mdp-grat-input" type="text" placeholder="Напр. Вкусный кофе, закрыл задачу, прогулка..." onkeydown="if(event.key==='Enter') LifeMoodPro.addGratitudeItem()">
            <button type="button" class="qdate-btn active" onclick="LifeMoodPro.addGratitudeItem()">+ Добавить</button>
          </div>
        ` : ''}
      </div>
    `;
  },

  /* =========================================================
     6. ЭКСПОРТ ДНЕВНИКА СОСТОЯНИЯ В CSV
     ========================================================= */
  openExportModal() {
    if (!this.requirePro('Экспорт состояния в CSV')) return;
    this.ensureModals();
    document.getElementById('mdp-export-modal').classList.add('open');
  },

  buildCsv(scope) {
    const keysSet = scope === '30d' ? new Set(getLastNDays(30)) : null;
    const rows = (state.moods || [])
      .filter(m => !keysSet || keysSet.has(m.date))
      .slice()
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || b.id - a.id);

    const escCsv = v => {
      const s = String(v === undefined || v === null ? '' : v);
      return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };

    const lines = [['Дата', 'Время', 'Настроение', 'Энергия', 'Стресс', 'Индекс ресурса', 'Факторы', 'Заметка'].join(';')];
    rows.forEach(m => {
      lines.push([
        escCsv(m.date || ''),
        escCsv(m.time || ''),
        escCsv(m.mood || ''),
        escCsv(m.energy || ''),
        escCsv(m.stress || ''),
        escCsv(String(calcMoodEntryScore(m)).replace('.', ',')),
        escCsv(Array.isArray(m.tags) ? m.tags.join(', ') : ''),
        escCsv(m.note || '')
      ].join(';'));
    });

    return '\uFEFF' + lines.join('\r\n');
  },

  downloadCsv(scope) {
    const csv = this.buildCsv(scope);
    const fileName = `life_tracker_mood_${scope}.csv`;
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
     ОБЩИЙ РЕНДЕР ВСЕХ PRO-БЛОКОВ В СФЕРЕ СОСТОЯНИЕ
     ========================================================= */
  renderProSections() {
    this.ensureState();
    if (!this.isProActive()) {
      return `
        <button type="button" class="mdp-teaser" onclick="LifeMoodPro.requirePro('Состояние PRO')">
          <div>
            <div class="item-title" style="font-size:14px">🧠 Состояние PRO: карта 90д, выгорание и SOS <span class="mdp-pro-pill">PRO</span></div>
            <div class="item-sub">Матрица «Заряжает / Высасывает», дыхание 4–7–8, 3 опоры дня и CSV</div>
          </div>
          <span class="set-menu-arr">🔒</span>
        </button>
      `;
    }

    return `
      <div class="mdp-top-actions">
        <button type="button" class="qdate-btn" onclick="openMoodModal({ date: selectedDate })">+ Быстрый чек-ин</button>
        <button type="button" class="qdate-btn" style="color:var(--mint);border-color:var(--mint)" onclick="LifeMoodPro.openExportModal()">📥 Экспорт CSV</button>
      </div>
      ${this.renderBurnoutCard()}
      ${this.renderHeatmapCard()}
      ${this.renderFactorMatrixCard()}
      ${this.renderSosBreathCard()}
      ${this.renderGratitudeCard()}
    `;
  },

  ensureModals() {
    if (document.getElementById('mdp-export-modal')) return;
    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <div class="modal-bg" id="mdp-export-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">📥 Экспорт состояния (CSV)</div>
            <button type="button" class="del" onclick="document.getElementById('mdp-export-modal').classList.remove('open')">×</button>
          </div>
          <div class="item-sub" style="margin-bottom:12px">Таблица UTF-8 с разделителем «;» для Excel и Google Таблиц.</div>

          <div class="card" style="margin-bottom:10px">
            <div class="item-title" style="font-size:14px;margin-bottom:8px">Последние 30 дней</div>
            <div class="row" style="margin-bottom:0">
              <button type="button" class="btn-blue" style="flex:1;margin-bottom:0" onclick="LifeMoodPro.downloadCsv('30d')">Скачать .csv</button>
              <button type="button" class="btn-ghost" style="flex:1;margin-bottom:0" onclick="LifeMoodPro.copyCsv('30d')">Скопировать</button>
            </div>
          </div>

          <div class="card" style="margin-bottom:0">
            <div class="item-title" style="font-size:14px;margin-bottom:8px">Вся история состояния</div>
            <div class="row" style="margin-bottom:0">
              <button type="button" class="btn-blue" style="flex:1;margin-bottom:0" onclick="LifeMoodPro.downloadCsv('all')">Скачать .csv</button>
              <button type="button" class="btn-ghost" style="flex:1;margin-bottom:0" onclick="LifeMoodPro.copyCsv('all')">Скопировать</button>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
  }
};
