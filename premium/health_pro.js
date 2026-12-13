/* === ЗДОРОВЬЕ И АПТЕЧКА PRO: РЕЖИМ БОЛЕЗНИ (АВТОЗАМОРОЗКА), КУРСЫ ЛЕКАРСТВ, АПТЕЧКА, АНАЛИЗЫ И ВЫПИСКА ВРАЧУ === */

const HP_KIT_CATS = [
  'Жаропонижающее', 'Обезболивающее', 'От простуды', 'Горло / Нос',
  'ЖКТ', 'Аллергия', 'Антисептик', 'Витамины / БАД', 'Другое'
];

const LifeHealthPro = {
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
    if (!Array.isArray(state.healthLogs)) state.healthLogs = [];
    if (!state.healthSickMode || typeof state.healthSickMode !== 'object') {
      state.healthSickMode = { active: false, startedAt: '', days: {} };
    }
    if (!state.healthSickMode.days || typeof state.healthSickMode.days !== 'object') {
      state.healthSickMode.days = {};
    }
    if (!Array.isArray(state.healthMeds)) state.healthMeds = [];
    if (!state.healthMedLogs || typeof state.healthMedLogs !== 'object') state.healthMedLogs = {};
    if (!Array.isArray(state.healthKit)) state.healthKit = [];
    if (!Array.isArray(state.healthVisits)) state.healthVisits = [];

    // Если режим болезни активен — автоматически фиксируем сегодняшний день
    if (this.isProActive() && state.healthSickMode.active) {
      const today = todayStr();
      state.healthSickMode.days[today] = true;
    }
  },

  /* =========================================================
     1. РЕЖИМ БОЛЕЗНИ (АВТОЗАМОРОЗКА СЕРИЙ ПРИВЫЧЕК)
     ========================================================= */
  isSickDay(dateKey) {
    if (!this.isProActive()) return false;
    this.ensureState();
    if (state.healthSickMode.days && state.healthSickMode.days[dateKey]) return true;
    if (state.healthSickMode.active && dateKey === todayStr()) return true;
    return false;
  },

  toggleSickMode() {
    if (!this.requirePro('Режим болезни (защита серий)')) return;
    this.ensureState();
    const next = !state.healthSickMode.active;
    const today = todayStr();
    state.healthSickMode.active = next;
    if (next) {
      state.healthSickMode.startedAt = today;
      state.healthSickMode.days[today] = true;
      haptic('success');
      showToast('🤒 Режим болезни включён — серии привычек защищены');
    } else {
      haptic('light');
      showToast('💚 С выздоровлением! Режим болезни выключен');
    }
    saveAndRender();
  },

  renderSickModeCard() {
    this.ensureState();
    const active = !!state.healthSickMode.active;
    const daysCount = Object.values(state.healthSickMode.days || {}).filter(Boolean).length;
    return `
      <div class="card hp-sick-card ${active ? 'active' : ''}">
        <div class="toggle-row" style="padding:2px 0">
          <div style="padding-right:10px">
            <div class="item-title" style="font-size:15px">🤒 Режим болезни</div>
            <div class="item-sub">Автоматически замораживает серии привычек, чтобы стрики не сгорали во время восстановления</div>
          </div>
          <button type="button" class="switch ${active ? 'on' : ''}" onclick="LifeHealthPro.toggleSickMode()"></button>
        </div>
        ${active ? `<div class="hp-sick-badge">🛡️ Защита стриков активна с ${esc(prettyDate(state.healthSickMode.startedAt || todayStr()))} • всего больничных дн.: ${daysCount}</div>` : ''}
      </div>
    `;
  },

  /* =========================================================
     2. КУРСЫ ЛЕКАРСТВ И ВИТАМИНОВ
     ========================================================= */
  getDayMedsProgress(dateKey) {
    this.ensureState();
    const list = (state.healthMeds || []).filter(m => m.active !== false);
    const dayLog = state.healthMedLogs[dateKey] || {};
    let total = 0;
    let done = 0;
    list.forEach(m => {
      const req = Math.max(1, Number(m.timesPerDay || 1));
      const got = Math.min(req, Number(dayLog[m.id] || 0));
      total += req;
      done += got;
    });
    return { done, total, count: list.length };
  },

  stepMedLog(medId) {
    if (!this.requirePro('Трекер лекарств и витаминов')) return;
    this.ensureState();
    const med = (state.healthMeds || []).find(m => m.id === medId);
    if (!med) return;
    const key = selectedDate || todayStr();
    if (!state.healthMedLogs[key] || typeof state.healthMedLogs[key] !== 'object') {
      state.healthMedLogs[key] = {};
    }
    const req = Math.max(1, Number(med.timesPerDay || 1));
    const cur = Number(state.healthMedLogs[key][medId] || 0);
    const next = cur >= req ? 0 : (cur + 1);
    state.healthMedLogs[key][medId] = next;
    haptic(next >= req ? 'success' : 'light');
    saveAndRender();
  },

  openMedModal() {
    if (!this.requirePro('Курсы лекарств и витаминов')) return;
    this.ensureModals();
    document.getElementById('hpm-name').value = '';
    document.getElementById('hpm-dose').value = '';
    document.getElementById('hpm-times').value = '1';
    document.getElementById('hpm-days').value = '';
    document.getElementById('hp-med-modal').classList.add('open');
  },

  saveMedFromModal() {
    this.ensureState();
    const name = document.getElementById('hpm-name').value.trim().slice(0, 40);
    const dose = document.getElementById('hpm-dose').value.trim().slice(0, 24);
    const timesPerDay = Math.max(1, Math.min(4, parseInt(document.getElementById('hpm-times').value, 10) || 1));
    const daysTotal = Math.max(0, parseInt(document.getElementById('hpm-days').value, 10) || 0);
    if (!name) return showToast('Укажите название препарата или витамина');

    state.healthMeds.unshift({
      id: Date.now() + Math.floor(Math.random() * 1000),
      name,
      dose,
      timesPerDay,
      daysTotal,
      startDate: todayStr(),
      active: true
    });
    document.getElementById('hp-med-modal').classList.remove('open');
    haptic('success');
    saveAndRender();
    showToast(`Добавлен курс «${name}»`);
  },

  deleteMed(id) {
    this.ensureState();
    state.healthMeds = (state.healthMeds || []).filter(m => m.id !== id);
    haptic('light');
    saveAndRender();
    showToast('Курс удалён');
  },

  renderMedsCard() {
    this.ensureState();
    const key = selectedDate || todayStr();
    const list = (state.healthMeds || []).filter(m => m.active !== false);
    const dayLog = state.healthMedLogs[key] || {};
    const prog = this.getDayMedsProgress(key);

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:6px">
          <div>
            <div class="item-title" style="font-size:15px">💊 Лекарства и витамины <span class="count-pill">${prog.done}/${prog.total}</span></div>
            <div class="item-sub">Приём на ${esc(prettyDate(key))}</div>
          </div>
          <button type="button" class="link-btn" onclick="LifeHealthPro.openMedModal()">+ Курс</button>
        </div>
        ${list.length ? list.map(m => {
          const req = Math.max(1, Number(m.timesPerDay || 1));
          const got = Math.min(req, Number(dayLog[m.id] || 0));
          const cls = got >= req ? 'done' : (got > 0 ? 'part' : '');
          const dayPassed = Math.max(1, Math.round((parseDateKey(key) - parseDateKey(m.startDate || key)) / 86400000) + 1);
          const courseTxt = m.daysTotal > 0 ? ` • день ${Math.min(dayPassed, m.daysTotal)}/${m.daysTotal}` : ' • постоянно';
          return `
            <div class="hp-med-row">
              <div class="item-main">
                <div class="item-title" style="font-size:14px">${esc(m.name)}${m.dose ? (' <span class="item-sub">' + esc(m.dose) + '</span>') : ''}</div>
                <div class="item-sub">${req}× в день${esc(courseTxt)}</div>
              </div>
              <button type="button" class="hp-med-check ${cls}" onclick="LifeHealthPro.stepMedLog(${m.id})">${got >= req ? '✓ ' : ''}${got}/${req}</button>
              <button type="button" class="del" onclick="LifeHealthPro.deleteMed(${m.id})">×</button>
            </div>
          `;
        }).join('') : '<div class="item-sub">Добавьте витамины, БАДы или курс лечения — удобно отмечать каждый приём.</div>'}
      </div>
    `;
  },

  /* =========================================================
     3. ДОМАШНЯЯ АПТЕЧКА СО СРОКАМИ ГОДНОСТИ
     ========================================================= */
  getExpiryInfo(expStr) {
    if (!expStr || !String(expStr).includes('-')) return { cls: 'mint', label: 'Без срока', sort: 999999 };
    const p = String(expStr).split('-').map(Number);
    const expDate = new Date(p[0], (p[1] || 1), 0); // последний день указанного месяца
    const now = new Date();
    const daysLeft = Math.round((expDate - now) / 86400000);
    if (daysLeft < 0) return { cls: 'danger', label: 'Просрочено', sort: daysLeft };
    if (daysLeft <= 60) return { cls: 'amber', label: `До ${expStr} (${daysLeft}д)`, sort: daysLeft };
    return { cls: 'mint', label: `Годен до ${expStr}`, sort: daysLeft };
  },

  openKitModal() {
    if (!this.requirePro('Домашняя аптечка')) return;
    this.ensureModals();
    document.getElementById('hpk-name').value = '';
    document.getElementById('hpk-cat').value = HP_KIT_CATS[0];
    document.getElementById('hpk-exp').value = '';
    document.getElementById('hpk-note').value = '';
    document.getElementById('hp-kit-modal').classList.add('open');
  },

  saveKitFromModal() {
    this.ensureState();
    const name = document.getElementById('hpk-name').value.trim().slice(0, 40);
    const category = document.getElementById('hpk-cat').value || 'Другое';
    const expiry = document.getElementById('hpk-exp').value || '';
    const note = document.getElementById('hpk-note').value.trim().slice(0, 60);
    if (!name) return showToast('Введите название препарата');

    state.healthKit.unshift({
      id: Date.now() + Math.floor(Math.random() * 1000),
      name, category, expiry, note
    });
    document.getElementById('hp-kit-modal').classList.remove('open');
    haptic('success');
    saveAndRender();
    showToast(`«${name}» добавлено в аптечку`);
  },

  deleteKitItem(id) {
    this.ensureState();
    state.healthKit = (state.healthKit || []).filter(x => x.id !== id);
    haptic('light');
    saveAndRender();
  },

  renderKitCard() {
    this.ensureState();
    const list = (state.healthKit || []).map(item => ({
      item,
      exp: this.getExpiryInfo(item.expiry)
    })).sort((a, b) => a.exp.sort - b.exp.sort);

    const warnCnt = list.filter(x => x.exp.cls === 'danger' || x.exp.cls === 'amber').length;

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:6px">
          <div>
            <div class="item-title" style="font-size:15px">🧰 Домашняя аптечка <span class="count-pill">${list.length}</span></div>
            <div class="item-sub">${warnCnt ? ('⚠️ Требуют проверки: ' + warnCnt) : 'Контроль сроков годности лекарств'}</div>
          </div>
          <button type="button" class="link-btn" onclick="LifeHealthPro.openKitModal()">+ Добавить</button>
        </div>
        ${list.length ? list.map(({ item, exp }) => `
          <div class="item" style="padding:8px 0">
            <div class="item-main">
              <div class="item-title" style="font-size:13.5px">${esc(item.name)}</div>
              <div class="item-sub">${esc(item.category)}${item.note ? (' • ' + esc(item.note)) : ''}</div>
            </div>
            <span class="hp-exp-pill ${exp.cls}">${esc(exp.label)}</span>
            <button type="button" class="del" onclick="LifeHealthPro.deleteKitItem(${item.id})">×</button>
          </div>
        `).join('') : '<div class="item-sub">Внесите основные лекарства из дома — приложение предупредит, когда срок годности подойдёт к концу.</div>'}
      </div>
    `;
  },

  /* =========================================================
     4. АРХИВ АНАЛИЗОВ И ВИЗИТОВ К ВРАЧАМ
     ========================================================= */
  openVisitModal() {
    if (!this.requirePro('Архив анализов и визитов')) return;
    this.ensureModals();
    document.getElementById('hpv-date').value = selectedDate || todayStr();
    document.getElementById('hpv-title').value = '';
    document.getElementById('hpv-result').value = '';
    document.getElementById('hpv-note').value = '';
    document.getElementById('hp-visit-modal').classList.add('open');
  },

  saveVisitFromModal() {
    this.ensureState();
    const date = document.getElementById('hpv-date').value || todayStr();
    const title = document.getElementById('hpv-title').value.trim().slice(0, 50);
    const result = document.getElementById('hpv-result').value.trim().slice(0, 80);
    const note = document.getElementById('hpv-note').value.trim().slice(0, 120);
    if (!title) return showToast('Укажите врача или название анализа');

    state.healthVisits.unshift({
      id: Date.now() + Math.floor(Math.random() * 1000),
      date, title, result, note
    });
    document.getElementById('hp-visit-modal').classList.remove('open');
    haptic('success');
    saveAndRender();
    showToast('Запись добавлена в архив');
  },

  deleteVisit(id) {
    this.ensureState();
    state.healthVisits = (state.healthVisits || []).filter(v => v.id !== id);
    haptic('light');
    saveAndRender();
  },

  renderVisitsCard() {
    this.ensureState();
    const list = (state.healthVisits || []).slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:6px">
          <div>
            <div class="item-title" style="font-size:15px">📋 Анализы и визиты к врачам</div>
            <div class="item-sub">История обследований и назначений</div>
          </div>
          <button type="button" class="link-btn" onclick="LifeHealthPro.openVisitModal()">+ Запись</button>
        </div>
        ${list.length ? list.slice(0, 15).map(v => `
          <div class="item" style="padding:8px 0">
            <div class="item-main">
              <div class="item-title" style="font-size:13.5px">${esc(v.title)} <span class="item-sub" style="margin-left:4px">${esc(prettyDate(v.date))}</span></div>
              ${v.result ? `<div class="item-sub" style="color:var(--mint)">Результат: ${esc(v.result)}</div>` : ''}
              ${v.note ? `<div class="item-sub">${esc(v.note)}</div>` : ''}
            </div>
            <button type="button" class="del" onclick="LifeHealthPro.deleteVisit(${v.id})">×</button>
          </div>
        `).join('') : '<div class="item-sub">Сохраняйте здесь результаты анализов (витамин D, ферритин, ОАК) и назначения врачей.</div>'}
      </div>
    `;
  },

  /* =========================================================
     5. ВЫПИСКА ДЛЯ ВРАЧА И ЭКСПОРТ CSV
     ========================================================= */
  buildDoctorSummaryText() {
    this.ensureState();
    const cutoff = shiftDateKey(todayStr(), -30);
    const logs = (state.healthLogs || [])
      .filter(l => (l.date || '') >= cutoff)
      .slice()
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.time || '').localeCompare(String(a.time || '')));

    const lines = [
      'ВЫПИСКА ПО САМОЧУВСТВИЮ И СИМПТОМАМ (Life Tracker)',
      `Дата формирования: ${prettyDate(todayStr())}`,
      `Режим болезни: ${state.healthSickMode.active ? ('Активен с ' + prettyDate(state.healthSickMode.startedAt || todayStr())) : 'Не активен'}`,
      ''
    ];

    const meds = (state.healthMeds || []).filter(m => m.active !== false);
    if (meds.length) {
      lines.push('--- Текущие препараты и витамины ---');
      meds.forEach(m => lines.push(`• ${m.name}${m.dose ? ' (' + m.dose + ')' : ''} — ${m.timesPerDay}× в день`));
      lines.push('');
    }

    lines.push('--- Записи за последние 30 дней ---');
    if (!logs.length) {
      lines.push('Записей о симптомах и температуре за 30 дней нет.');
    } else {
      logs.forEach(l => {
        const parts = [`${l.date} ${l.time || ''}`.trim()];
        if (l.temp) parts.push(`t° ${l.temp} °C`);
        if (l.symptoms && l.symptoms.length) parts.push(`симптомы: ${l.symptoms.join(', ')}`);
        if (l.meds) parts.push(`принято: ${l.meds}`);
        if (l.note) parts.push(`заметка: ${l.note}`);
        lines.push('• ' + parts.join(' | '));
      });
    }

    const visits = (state.healthVisits || []).slice(0, 5);
    if (visits.length) {
      lines.push('');
      lines.push('--- Последние анализы и визиты ---');
      visits.forEach(v => lines.push(`• ${v.date}: ${v.title}${v.result ? ' — ' + v.result : ''}${v.note ? ' (' + v.note + ')' : ''}`));
    }

    return lines.join('\n');
  },

  openReportModal() {
    if (!this.requirePro('Выписка для врача')) return;
    this.ensureModals();
    const ta = document.getElementById('hp-report-text');
    if (ta) ta.value = this.buildDoctorSummaryText();
    document.getElementById('hp-report-modal').classList.add('open');
  },

  copyReport() {
    const ta = document.getElementById('hp-report-text');
    const txt = ta ? ta.value : this.buildDoctorSummaryText();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => showToast('Выписка скопирована')).catch(() => showToast('Не удалось скопировать'));
    }
  },

  downloadCsv() {
    if (!this.requirePro('Экспорт здоровья в CSV')) return;
    this.ensureState();
    const escCsv = v => {
      const s = String(v === undefined || v === null ? '' : v);
      return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const rows = (state.healthLogs || []).slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    const lines = [['Дата', 'Время', 'Температура', 'День болезни', 'Симптомы', 'Лекарства', 'Заметка'].join(';')];
    rows.forEach(l => {
      lines.push([
        escCsv(l.date || ''),
        escCsv(l.time || ''),
        escCsv(l.temp ? String(l.temp).replace('.', ',') : ''),
        escCsv(l.isSick ? 'Да' : 'Нет'),
        escCsv(Array.isArray(l.symptoms) ? l.symptoms.join(', ') : ''),
        escCsv(l.meds || ''),
        escCsv(l.note || '')
      ].join(';'));
    });
    const csv = '\uFEFF' + lines.join('\r\n');
    try {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'life_tracker_health.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      showToast('Файл life_tracker_health.csv скачан');
    } catch (e) {
      showToast('Не удалось скачать CSV');
    }
  },

  /* =========================================================
     ОБЩИЙ РЕНДЕР ВСЕХ PRO-БЛОКОВ В СФЕРЕ ЗДОРОВЬЕ
     ========================================================= */
  renderProSections() {
    this.ensureState();
    if (!this.isProActive()) {
      return `
        <button type="button" class="hp-teaser" onclick="LifeHealthPro.requirePro('Здоровье и аптечка PRO')">
          <div>
            <div class="item-title" style="font-size:14px">🩺 Здоровье PRO: Режим болезни, курсы и аптечка <span class="hp-pro-pill">PRO</span></div>
            <div class="item-sub">Автозаморозка стриков при болезни, трекер лекарств, сроки годности и выписка врачу</div>
          </div>
          <span class="set-menu-arr">🔒</span>
        </button>
      `;
    }

    return `
      <div class="hp-top-actions">
        <button type="button" class="qdate-btn" onclick="LifeHealthPro.openReportModal()">🩺 Выписка врачу</button>
        <button type="button" class="qdate-btn" style="color:var(--mint);border-color:var(--mint)" onclick="LifeHealthPro.downloadCsv()">📥 Экспорт CSV</button>
      </div>
      ${this.renderSickModeCard()}
      ${this.renderMedsCard()}
      ${this.renderKitCard()}
      ${this.renderVisitsCard()}
    `;
  },

  /* =========================================================
     ДИНАМИЧЕСКИЕ МОДАЛКИ PRO
     ========================================================= */
  ensureModals() {
    if (document.getElementById('hp-med-modal')) return;
    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <!-- Новый курс лекарств / витаминов -->
      <div class="modal-bg" id="hp-med-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">💊 Новый курс / витамины</div>
            <button type="button" class="del" onclick="document.getElementById('hp-med-modal').classList.remove('open')">×</button>
          </div>
          <div class="field">
            <label class="field-lbl" for="hpm-name">Название препарата</label>
            <input id="hpm-name" type="text" placeholder="Напр. Витамин D3, Магний, Антибиотик">
          </div>
          <div class="row">
            <div style="flex:1">
              <label class="field-lbl" for="hpm-dose">Дозировка</label>
              <input id="hpm-dose" type="text" placeholder="Напр. 2000 МЕ, 500 мг">
            </div>
            <div style="flex:1">
              <label class="field-lbl" for="hpm-times">Приёмов в день</label>
              <select id="hpm-times">
                <option value="1">1 раз в день</option>
                <option value="2">2 раза в день</option>
                <option value="3">3 раза в день</option>
                <option value="4">4 раза в день</option>
              </select>
            </div>
          </div>
          <div class="field">
            <label class="field-lbl" for="hpm-days">Длительность курса, дней (пусто = постоянно)</label>
            <input id="hpm-days" type="number" inputmode="numeric" placeholder="Напр. 7, 14, 30">
          </div>
          <button type="button" class="btn-blue" onclick="LifeHealthPro.saveMedFromModal()">Добавить курс</button>
        </div>
      </div>

      <!-- Добавить в домашнюю аптечку -->
      <div class="modal-bg" id="hp-kit-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">🧰 Добавить в аптечку</div>
            <button type="button" class="del" onclick="document.getElementById('hp-kit-modal').classList.remove('open')">×</button>
          </div>
          <div class="field">
            <label class="field-lbl" for="hpk-name">Название</label>
            <input id="hpk-name" type="text" placeholder="Напр. Нурофен, Парацетамол, Спрей">
          </div>
          <div class="row">
            <div style="flex:1">
              <label class="field-lbl" for="hpk-cat">Категория</label>
              <select id="hpk-cat">
                ${HP_KIT_CATS.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
              </select>
            </div>
            <div style="flex:1">
              <label class="field-lbl" for="hpk-exp">Годен до (год-мес)</label>
              <input id="hpk-exp" type="month">
            </div>
          </div>
          <div class="field">
            <label class="field-lbl" for="hpk-note">Заметка / остаток</label>
            <input id="hpk-note" type="text" placeholder="Напр. Половина пачки, 400 мг">
          </div>
          <button type="button" class="btn-blue" onclick="LifeHealthPro.saveKitFromModal()">Сохранить в аптечку</button>
        </div>
      </div>

      <!-- Визит к врачу / анализ -->
      <div class="modal-bg" id="hp-visit-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">📋 Анализ или визит к врачу</div>
            <button type="button" class="del" onclick="document.getElementById('hp-visit-modal').classList.remove('open')">×</button>
          </div>
          <div class="field">
            <label class="field-lbl" for="hpv-title">Врач или название анализа</label>
            <input id="hpv-title" type="text" placeholder="Напр. Терапевт, ОАК, Ферритин, Витамин D">
          </div>
          <div class="row">
            <div style="flex:1">
              <label class="field-lbl" for="hpv-date">Дата</label>
              <input id="hpv-date" type="date">
            </div>
            <div style="flex:1">
              <label class="field-lbl" for="hpv-result">Результат</label>
              <input id="hpv-result" type="text" placeholder="Напр. 42 нг/мл, в норме">
            </div>
          </div>
          <div class="field">
            <label class="field-lbl" for="hpv-note">Назначения / комментарий</label>
            <input id="hpv-note" type="text" placeholder="Что порекомендовал врач?">
          </div>
          <button type="button" class="btn-blue" onclick="LifeHealthPro.saveVisitFromModal()">Сохранить в архив</button>
        </div>
      </div>

      <!-- Выписка для врача -->
      <div class="modal-bg" id="hp-report-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">🩺 Выписка для врача</div>
            <button type="button" class="del" onclick="document.getElementById('hp-report-modal').classList.remove('open')">×</button>
          </div>
          <div class="item-sub" style="margin-bottom:8px">Готовая хронология симптомов, температуры и приёма препаратов за последние 30 дней.</div>
          <div class="field"><textarea id="hp-report-text" rows="10" readonly></textarea></div>
          <div class="row" style="margin-bottom:0">
            <button type="button" class="btn-blue" style="flex:1;margin-bottom:0" onclick="LifeHealthPro.copyReport()">Скопировать</button>
            <button type="button" class="btn-ghost" style="flex:1;margin-bottom:0" onclick="LifeHealthPro.downloadCsv()">Скачать CSV</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
  }
};
