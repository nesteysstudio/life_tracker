/* === ЦИКЛ PRO: ФАЗЫ, ПРОГНОЗ НА 3 ЦИКЛА, РЕГУЛЯРНОСТЬ, КАРТА СИМПТОМОВ, ОТЧЁТ ВРАЧУ И CSV === */

const LifeCyclePro = {
  isProActive() {
    return typeof LifePremium !== 'undefined' && LifePremium.isActive();
  },

  requirePro(featureName) {
    if (this.isProActive()) return true;
    if (typeof showToast === 'function') showToast(`${featureName} — доступно в Premium`);
    if (typeof openPremiumModal === 'function') openPremiumModal();
    return false;
  },

  getPhaseInfo(st) {
    if (!st || !st.currentCycleDay) return null;
    const day = st.currentCycleDay;
    const len = st.avgCycleLen || 28;
    const per = st.avgPeriodLen || 5;
    const ovul = Math.max(per + 3, len - 14);

    if (st.isPeriodToday || day <= per) {
      return {
        name: '🩸 Менструальная фаза',
        color: '#f43f5e',
        tip: 'Энергия может быть снижена. Лучше выбирать мягкую нагрузку (ходьба, растяжка), больше отдыха и тёплое питьё.'
      };
    }
    if (day < ovul - 2) {
      return {
        name: '🌱 Фолликулярная фаза',
        color: 'var(--mint)',
        tip: 'Подъём сил и концентрации. Хорошее время для сложных задач, силовых тренировок и новых начинаний.'
      };
    }
    if (day >= ovul - 2 && day <= ovul + 1) {
      return {
        name: '✨ Овуляторное окно',
        color: 'var(--purple)',
        tip: 'Пик энергии и общительности (ориентировочно дни ' + (ovul - 2) + '–' + (ovul + 1) + '). Высокая фертильность.'
      };
    }
    return {
      name: '🌙 Лютеиновая фаза',
      color: 'var(--amber)',
      tip: 'Ближе к концу цикла возможен ПМС и усталость. Снизьте темп, следите за сном и не перегружайте график.'
    };
  },

  renderPhaseCard(st) {
    const ph = this.getPhaseInfo(st);
    if (!ph) {
      return `
        <div class="card">
          <div class="item-title" style="font-size:15px;margin-bottom:4px">🌸 Фаза цикла и ориентиры</div>
          <div class="item-sub">Отметьте начало последнего цикла в календаре — определим текущую фазу и дадим подсказки по нагрузке.</div>
        </div>
      `;
    }
    return `
      <div class="card">
        <div class="item-title" style="font-size:15px;margin-bottom:4px">🌸 Текущая фаза (День ${st.currentCycleDay} из ${st.avgCycleLen})</div>
        <div class="cyp-phase-box" style="border-left-color:${ph.color}">
          <div class="cyp-phase-title">${esc(ph.name)}</div>
          <div class="cyp-phase-sub">${esc(ph.tip)}</div>
        </div>
      </div>
    `;
  },

  renderForecastCard(st) {
    if (!st.nextStart) return '';
    const rows = [];
    for (let i = 0; i < 3; i++) {
      const start = shiftDateKey(st.nextStart, i * st.avgCycleLen);
      const end = shiftDateKey(start, Math.max(0, st.avgPeriodLen - 1));
      const ovul = shiftDateKey(start, -14);
      rows.push({ idx: i + 1, start, end, ovul });
    }

    return `
      <div class="card">
        <div class="item-title" style="font-size:15px;margin-bottom:4px">🔮 Прогноз на 3 цикла вперёд</div>
        <div class="item-sub" style="margin-bottom:6px">Ориентировочные даты по вашей средней длине (${st.avgCycleLen} дн.)</div>
        ${rows.map(r => `
          <div class="cyp-forecast-row">
            <div>
              <div style="font-weight:700;color:#fb7185">🩸 ${esc(prettyDate(r.start))} — ${esc(prettyDate(r.end))}</div>
              <div class="item-sub" style="margin-top:1px">Овуляция ~${esc(prettyDate(r.ovul))}</div>
            </div>
            <span class="item-sub">Цикл +${r.idx}</span>
          </div>
        `).join('')}
      </div>
    `;
  },

  renderRegularityAndSymptomsCard(st) {
    const gaps = [];
    for (let i = 1; i < st.spans.length; i++) {
      const g = Math.round((parseDateKey(st.spans[i].start) - parseDateKey(st.spans[i - 1].start)) / 86400000);
      if (g >= 18 && g <= 45) gaps.push(g);
    }

    let spreadTxt = '—';
    let regLbl = 'Мало данных';
    let regCls = '';
    if (gaps.length >= 2) {
      const minG = Math.min(...gaps);
      const maxG = Math.max(...gaps);
      const diff = maxG - minG;
      spreadTxt = `${minG}–${maxG} дн.`;
      if (diff <= 4) { regLbl = 'Регулярный'; regCls = 'mint'; }
      else if (diff <= 8) { regLbl = 'Умеренный'; regCls = 'amber'; }
      else { regLbl = 'Плавающий'; regCls = 'pink'; }
    }

    const symMap = new Map();
    (state.cycle || []).forEach(c => {
      (c.symptoms || []).forEach(s => symMap.set(s, (symMap.get(s) || 0) + 1));
    });
    const topSyms = Array.from(symMap.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8);

    return `
      <div class="card">
        <div class="item-title" style="font-size:15px;margin-bottom:4px">📊 Регулярность и симптомы</div>
        <div class="cyp-grid-3">
          <div class="cyp-kpi-box">
            <div class="cyp-kpi-lbl">Статус</div>
            <div class="cyp-kpi-val ${regCls}" style="font-size:13.5px">${esc(regLbl)}</div>
            <div class="cyp-kpi-sub">по ${gaps.length} интерв.</div>
          </div>
          <div class="cyp-kpi-box">
            <div class="cyp-kpi-lbl">Разброс</div>
            <div class="cyp-kpi-val">${esc(spreadTxt)}</div>
            <div class="cyp-kpi-sub">мин–макс</div>
          </div>
          <div class="cyp-kpi-box">
            <div class="cyp-kpi-lbl">Месячные</div>
            <div class="cyp-kpi-val pink">${st.avgPeriodLen} дн.</div>
            <div class="cyp-kpi-sub">в среднем</div>
          </div>
        </div>
        ${topSyms.length ? `
          <div style="margin-top:10px">
            <div class="item-sub" style="margin-bottom:6px">Частые симптомы</div>
            <div class="sp-muscle-pills">
              ${topSyms.map(([s, cnt]) => `<span class="sp-mpill low">${esc(s)} · ${cnt}</span>`).join('')}
            </div>
          </div>
        ` : '<div class="item-sub" style="margin-top:8px">Отмечайте симптомы в днях цикла — здесь соберётся их статистика.</div>'}
      </div>
    `;
  },

  buildDoctorReportText() {
    const st = calcCycleStats();
    const lines = [
      'ОТЧЁТ ПО ЖЕНСКОМУ ЦИКЛУ (Life Tracker)',
      `Дата отчёта: ${prettyDate(todayStr())}`,
      `Средняя длина цикла: ${st.avgCycleLen} дн. | Средняя длительность месячных: ${st.avgPeriodLen} дн.`,
      '--- Последние циклы ---'
    ];
    if (!st.spans.length) {
      lines.push('Записей пока нет.');
    } else {
      st.spans.slice().reverse().slice(0, 12).forEach(sp => {
        lines.push(`• ${sp.start} — ${sp.end} (${sp.days} дн.)`);
      });
    }
    const symMap = new Map();
    (state.cycle || []).forEach(c => (c.symptoms || []).forEach(s => symMap.set(s, (symMap.get(s) || 0) + 1)));
    const topSyms = Array.from(symMap.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6);
    if (topSyms.length) {
      lines.push('--- Частые симптомы ---');
      lines.push(topSyms.map(([s, c]) => `${s} (${c}×)`).join(', '));
    }
    return lines.join('\n');
  },

  openDoctorReportModal() {
    if (!this.requirePro('Отчёт для гинеколога')) return;
    this.ensureModals();
    const ta = document.getElementById('cyp-doc-text');
    if (ta) ta.value = this.buildDoctorReportText();
    document.getElementById('cyp-doc-modal').classList.add('open');
  },

  copyDoctorReport() {
    const ta = document.getElementById('cyp-doc-text');
    const txt = ta ? ta.value : this.buildDoctorReportText();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => showToast('Отчёт скопирован')).catch(() => showToast('Не удалось скопировать'));
    }
  },

  downloadCsv() {
    if (!this.requirePro('Экспорт цикла в CSV')) return;
    const escCsv = v => {
      const s = String(v === undefined || v === null ? '' : v);
      return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const rows = (state.cycle || []).slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    const lines = [['Дата', 'Месячные', 'Интенсивность', 'Симптомы', 'Заметка'].join(';')];
    rows.forEach(c => {
      lines.push([
        escCsv(c.date || ''),
        escCsv(c.isPeriod !== false ? 'Да' : 'Нет'),
        escCsv(c.flow || ''),
        escCsv(Array.isArray(c.symptoms) ? c.symptoms.join(', ') : ''),
        escCsv(c.note || '')
      ].join(';'));
    });
    const csv = '\uFEFF' + lines.join('\r\n');
    try {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'life_tracker_cycle.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      showToast('Файл life_tracker_cycle.csv скачан');
    } catch (e) {
      showToast('Не удалось скачать CSV');
    }
  },

  renderProSections(st) {
    if (!this.isProActive()) {
      return `
        <button type="button" class="cyp-teaser" onclick="LifeCyclePro.requirePro('Цикл PRO')">
          <div>
            <div class="item-title" style="font-size:14px">🌸 Цикл PRO: фазы, прогноз на 3 мес. и отчёт врачу <span class="cyp-pro-pill">PRO</span></div>
            <div class="item-sub">Подсказки по фазам, регулярность, карта симптомов и экспорт CSV</div>
          </div>
          <span class="set-menu-arr">🔒</span>
        </button>
      `;
    }

    return `
      <div class="cyp-top-actions">
        <button type="button" class="qdate-btn" onclick="LifeCyclePro.openDoctorReportModal()">🩺 Отчёт врачу</button>
        <button type="button" class="qdate-btn" style="color:var(--mint);border-color:var(--mint)" onclick="LifeCyclePro.downloadCsv()">📥 Экспорт CSV</button>
      </div>
      ${this.renderPhaseCard(st)}
      ${this.renderForecastCard(st)}
      ${this.renderRegularityAndSymptomsCard(st)}
    `;
  },

  ensureModals() {
    if (document.getElementById('cyp-doc-modal')) return;
    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <div class="modal-bg" id="cyp-doc-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">🩺 Отчёт по циклу для врача</div>
            <button type="button" class="del" onclick="document.getElementById('cyp-doc-modal').classList.remove('open')">×</button>
          </div>
          <div class="field"><textarea id="cyp-doc-text" rows="9" readonly></textarea></div>
          <div class="row" style="margin-bottom:0">
            <button type="button" class="btn-blue" style="flex:1;margin-bottom:0" onclick="LifeCyclePro.copyDoctorReport()">Скопировать текст</button>
            <button type="button" class="btn-ghost" style="flex:1;margin-bottom:0" onclick="LifeCyclePro.downloadCsv()">Скачать CSV</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
  }
}; 
