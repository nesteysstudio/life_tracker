/* === ЗАМЕРЫ PRO: ДАВЛЕНИЕ PRO + ОТЧЁТ ВРАЧУ, ТРЕНД ВЕСА, БЫЛО/СТАЛО, ЖИДКОСТИ 1-ТАП, WHtR + ЦЕЛИ, CSV (ПАПКА premium/) === */

const LifeMetricsPro = {
  bpDays: 14,       // 7 | 14 | 30
  baRange: 30,      // 30 | 90 | 0 (0 = всё время)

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
    if (!Array.isArray(state.metrics)) state.metrics = [];
    if (!state.metricConfigs || typeof state.metricConfigs !== 'object') state.metricConfigs = {};
  },

  isHidden() {
    return !!(state.settings && state.settings.hideNumbers);
  },

  evalBp(sys, dia) {
    if (typeof getBpEval === 'function') return getBpEval(sys, dia);
    const s = Number(sys || 0);
    const d = Number(dia || 0);
    if (!s || !d) return { label: 'Нет данных', cls: '' };
    if (s < 90 || d < 60) return { label: 'Пониженное', cls: 'blue' };
    if (s >= 140 || d >= 90) return { label: 'Высокое', cls: 'danger' };
    if (s >= 130 || d >= 85) return { label: 'Повышенное', cls: 'amber' };
    if (s < 120 && d < 80) return { label: 'Оптимальное', cls: 'mint' };
    return { label: 'Норма', cls: 'mint' };
  },

  /* =========================================================
     1. БЫСТРЫЕ КНОПКИ ЖИДКОСТЕЙ + ГИДРАТАЦИЯ 7 / 30 ДНЕЙ
     ========================================================= */
  renderHydrationCard(comp) {
    const hide = this.isHidden();
    const goal = Number((state.metricConfigs && state.metricConfigs['Жидкости'] && state.metricConfigs['Жидкости'].goal) || comp.liquidNormMl || 2200);
    const series = typeof getMetricSeries === 'function' ? getMetricSeries('Жидкости') : [];
    const dayMap = new Map(series.map(s => [s.date, s.value]));

    const todayVal = dayMap.get(selectedDate) || 0;
    const todayPct = goal > 0 ? Math.min(100, Math.round((todayVal / goal) * 100)) : 0;

    const calcRate = (n) => {
      const keys = getLastNDays(n);
      let ok = 0;
      let logged = 0;
      keys.forEach(k => {
        const v = dayMap.get(k) || 0;
        if (v > 0) {
          logged++;
          if (v >= goal) ok++;
        }
      });
      return { ok, logged, pct: Math.round((ok / n) * 100) };
    };

    const r7 = calcRate(7);
    const r30 = calcRate(30);

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:4px">
          <div>
            <div class="item-title" style="font-size:15px">💧 Быстрый ввод жидкостей</div>
            <div class="item-sub">${hide ? '•••' : (todayVal + ' / ' + goal + ' мл (' + todayPct + '%)')} за ${esc(prettyDate(selectedDate))}</div>
          </div>
        </div>
        <div class="mini-track" style="margin-bottom:6px"><div class="mini-fill" style="width:${todayPct}%;background:var(--blue)"></div></div>
        <div class="mp-water-strip">
          <button type="button" class="mp-water-btn" onclick="quickAddMetricAmount('Жидкости', 200)">+200 мл</button>
          <button type="button" class="mp-water-btn" onclick="quickAddMetricAmount('Жидкости', 300)">+300 мл</button>
          <button type="button" class="mp-water-btn" onclick="quickAddMetricAmount('Жидкости', 500)">+500 мл</button>
        </div>
        <div class="mp-stat-grid-2">
          <div class="mp-kpi-box">
            <div class="mp-kpi-lbl">Норма за 7 дней</div>
            <div class="mp-kpi-val blue">${r7.ok} / 7 дн.</div>
            <div class="mp-kpi-sub">выполнение ${r7.pct}%</div>
          </div>
          <div class="mp-kpi-box">
            <div class="mp-kpi-lbl">Норма за 30 дней</div>
            <div class="mp-kpi-val mint">${r30.ok} / 30 дн.</div>
            <div class="mp-kpi-sub">выполнение ${r30.pct}%</div>
          </div>
        </div>
      </div>
    `;
  },

  /* =========================================================
     2. ДНЕВНИК ДАВЛЕНИЯ PRO + УТРО/ВЕЧЕР + ГРАФИК + ОТЧЁТ ВРАЧУ
     ========================================================= */
  setBpDays(n) {
    this.bpDays = n;
    if (typeof renderMetricsSphere === 'function') renderMetricsSphere();
  },

  getBpRecords(daysCount) {
    const keys = daysCount > 0 ? new Set(getLastNDays(daysCount)) : null;
    return (state.metrics || [])
      .filter(m => String(m.name || '').toLowerCase() === 'давление' && Number(m.sys) > 0 && Number(m.dia) > 0)
      .filter(m => !keys || keys.has(m.date))
      .slice()
      .sort((a, b) => (a.date || '').localeCompare(b.date || '') || a.id - b.id);
  },

  buildBpSvgChart(recs) {
    const slice = recs.slice(-14);
    if (slice.length < 2) {
      return '<div class="item-sub" style="margin-top:8px">Добавьте минимум 2 замера давления за период, чтобы увидеть двухлинейный график.</div>';
    }

    const hide = this.isHidden();
    const w = 320;
    const h = 112;
    const padL = 26;
    const padR = 10;
    const padT = 12;
    const padB = 18;

    const allVals = slice.reduce((arr, r) => arr.concat([Number(r.sys), Number(r.dia)]), []);
    const minV = Math.max(40, Math.floor((Math.min(...allVals, 65) - 10) / 10) * 10);
    const maxV = Math.min(220, Math.ceil((Math.max(...allVals, 145) + 10) / 10) * 10);
    const span = Math.max(20, maxV - minV);

    const xAt = (i) => padL + (i / (slice.length - 1)) * (w - padL - padR);
    const yAt = (v) => padT + (1 - (v - minV) / span) * (h - padT - padB);

    const sysPts = slice.map((r, i) => `${xAt(i).toFixed(1)},${yAt(Number(r.sys)).toFixed(1)}`).join(' ');
    const diaPts = slice.map((r, i) => `${xAt(i).toFixed(1)},${yAt(Number(r.dia)).toFixed(1)}`).join(' ');

    const y140 = yAt(140);
    const y120 = yAt(120);
    const y80 = yAt(80);

    const refLines = [
      { v: 140, y: y140, col: 'rgba(239,68,68,0.35)' },
      { v: 120, y: y120, col: 'rgba(116,217,159,0.35)' },
      { v: 80,  y: y80,  col: 'rgba(59,130,246,0.3)' }
    ].filter(l => l.v >= minV && l.v <= maxV);

    const firstDate = (slice[0].date || '').slice(5, 10);
    const lastDate = (slice[slice.length - 1].date || '').slice(5, 10);

    return `
      <div class="mp-bp-chart-wrap">
        <svg class="mp-bp-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
          ${refLines.map(l => `
            <line x1="${padL}" y1="${l.y.toFixed(1)}" x2="${w - padR}" y2="${l.y.toFixed(1)}" stroke="${l.col}" stroke-dasharray="3 3" stroke-width="1"/>
            <text x="2" y="${(l.y + 3).toFixed(1)}" fill="var(--muted)" font-size="8.5">${hide ? '•' : l.v}</text>
          `).join('')}
          <polyline fill="none" stroke="#ef4444" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${sysPts}"/>
          <polyline fill="none" stroke="#3b82f6" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${diaPts}"/>
          ${slice.map((r, i) => `
            <circle cx="${xAt(i).toFixed(1)}" cy="${yAt(Number(r.sys)).toFixed(1)}" r="2.8" fill="#ef4444"/>
            <circle cx="${xAt(i).toFixed(1)}" cy="${yAt(Number(r.dia)).toFixed(1)}" r="2.8" fill="#3b82f6"/>
          `).join('')}
          <text x="${padL}" y="${h - 3}" fill="var(--muted)" font-size="8.5">${esc(firstDate)}</text>
          <text x="${w - padR}" y="${h - 3}" text-anchor="end" fill="var(--muted)" font-size="8.5">${esc(lastDate)}</text>
        </svg>
        <div class="mp-bp-legend">
          <span><i class="mp-bp-dot" style="background:#ef4444"></i>Верхнее (систол.)</span>
          <span><i class="mp-bp-dot" style="background:#3b82f6"></i>Нижнее (диастол.)</span>
        </div>
      </div>
    `;
  },

  renderBpProCard() {
    const hide = this.isHidden();
    const recs = this.getBpRecords(this.bpDays);

    if (!recs.length) {
      return `
        <div class="card">
          <div class="home-sec-head" style="margin-bottom:4px">
            <div class="item-title" style="font-size:15px">❤️ Дневник давления</div>
            <button type="button" class="link-btn" onclick="openMetricsModal({ name: 'Давление' })">+ Замерить</button>
          </div>
          <div class="item-sub">Записывайте давление утром и вечером — здесь появятся средние значения, двухлинейный график, сравнение Утро/Вечер и готовый отчёт для врача.</div>
        </div>
      `;
    }

    const avgSys = Math.round(recs.reduce((a, r) => a + Number(r.sys), 0) / recs.length);
    const avgDia = Math.round(recs.reduce((a, r) => a + Number(r.dia), 0) / recs.length);
    const evAvg = this.evalBp(avgSys, avgDia);

    const pulses = recs.map(r => Number(r.pulse || 0)).filter(p => p > 0);
    const avgPulse = pulses.length ? Math.round(pulses.reduce((a, b) => a + b, 0) / pulses.length) : null;

    const highCount = recs.filter(r => Number(r.sys) >= 140 || Number(r.dia) >= 90).length;
    const elevCount = recs.filter(r => !(Number(r.sys) >= 140 || Number(r.dia) >= 90) && (Number(r.sys) >= 130 || Number(r.dia) >= 85)).length;

    const am = recs.filter(r => r.bpPeriod === 'morning');
    const pm = recs.filter(r => r.bpPeriod === 'evening');
    const fmtGroup = (arr) => {
      if (!arr.length) return 'нет данных';
      const s = Math.round(arr.reduce((a, r) => a + Number(r.sys), 0) / arr.length);
      const d = Math.round(arr.reduce((a, r) => a + Number(r.dia), 0) / arr.length);
      return hide ? '•••/•••' : `${s}/${d} (${arr.length}×)`;
    };

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:6px">
          <div>
            <div class="item-title" style="font-size:15px">❤️ Дневник давления</div>
            <div class="item-sub">Замеров за ${this.bpDays} дн.: ${recs.length}</div>
          </div>
          <div class="seg col-3" style="width:auto;margin:0">
            <button type="button" style="padding:4px 7px;font-size:11px" class="${this.bpDays === 7 ? 'active' : ''}" onclick="LifeMetricsPro.setBpDays(7)">7д</button>
            <button type="button" style="padding:4px 7px;font-size:11px" class="${this.bpDays === 14 ? 'active' : ''}" onclick="LifeMetricsPro.setBpDays(14)">14д</button>
            <button type="button" style="padding:4px 7px;font-size:11px" class="${this.bpDays === 30 ? 'active' : ''}" onclick="LifeMetricsPro.setBpDays(30)">30д</button>
          </div>
        </div>

        <div class="mp-stat-grid-3">
          <div class="mp-kpi-box">
            <div class="mp-kpi-lbl">Среднее АД</div>
            <div class="mp-kpi-val ${evAvg.cls}">${hide ? '•••' : (avgSys + '/' + avgDia)}</div>
            <div class="mp-kpi-sub">${esc(evAvg.label)}</div>
          </div>
          <div class="mp-kpi-box">
            <div class="mp-kpi-lbl">Ср. пульс</div>
            <div class="mp-kpi-val blue">${avgPulse !== null ? (hide ? '••' : avgPulse) : '—'}</div>
            <div class="mp-kpi-sub">${avgPulse !== null ? 'уд/мин' : 'не указан'}</div>
          </div>
          <div class="mp-kpi-box">
            <div class="mp-kpi-lbl">Скачки ≥140/90</div>
            <div class="mp-kpi-val ${highCount > 0 ? 'danger' : 'mint'}">${highCount}</div>
            <div class="mp-kpi-sub">${elevCount > 0 ? ('повыш.: ' + elevCount) : 'без скачков'}</div>
          </div>
        </div>

        <div class="mp-ampm-row">
          <div class="mp-kpi-box">
            <div class="mp-kpi-lbl">🌅 Утро</div>
            <div class="mp-kpi-val" style="font-size:14px">${esc(fmtGroup(am))}</div>
          </div>
          <div class="mp-kpi-box">
            <div class="mp-kpi-lbl">🌙 Вечер</div>
            <div class="mp-kpi-val" style="font-size:14px">${esc(fmtGroup(pm))}</div>
          </div>
        </div>

        ${this.buildBpSvgChart(recs)}

        <div style="display:flex;gap:8px;margin-top:10px">
          <button type="button" class="btn-ghost" style="flex:1;margin-bottom:0;font-size:12.5px;padding:9px 10px" onclick="LifeMetricsPro.openDoctorReportModal()">🩺 Отчёт для врача</button>
          <button type="button" class="qdate-btn" style="color:var(--mint);border-color:var(--mint)" onclick="openMetricsModal({ name: 'Давление' })">+ Замер АД</button>
        </div>
      </div>
    `;
  },

  buildDoctorReportText(daysCount) {
    const recs = this.getBpRecords(daysCount || 30);
    const name = (state.settings && state.settings.name) || 'Пациент';
    const age = (state.settings && state.settings.age) ? `, ${state.settings.age} лет` : '';
    const lines = [
      `ДНЕВНИК АРТЕРИАЛЬНОГО ДАВЛЕНИЯ (${daysCount ? 'за ' + daysCount + ' дн.' : 'вся история'})`,
      `Профиль: ${name}${age} • Дата отчёта: ${prettyDate(todayStr())}`
    ];

    if (!recs.length) {
      lines.push('Записей давления за выбранный период нет.');
      return lines.join('\n');
    }

    const avgSys = Math.round(recs.reduce((a, r) => a + Number(r.sys), 0) / recs.length);
    const avgDia = Math.round(recs.reduce((a, r) => a + Number(r.dia), 0) / recs.length);
    const maxSys = Math.max(...recs.map(r => Number(r.sys)));
    const minSys = Math.min(...recs.map(r => Number(r.sys)));
    const highCount = recs.filter(r => Number(r.sys) >= 140 || Number(r.dia) >= 90).length;

    const am = recs.filter(r => r.bpPeriod === 'morning');
    const pm = recs.filter(r => r.bpPeriod === 'evening');
    const amTxt = am.length ? `${Math.round(am.reduce((a, r) => a + Number(r.sys), 0) / am.length)}/${Math.round(am.reduce((a, r) => a + Number(r.dia), 0) / am.length)}` : '—';
    const pmTxt = pm.length ? `${Math.round(pm.reduce((a, r) => a + Number(r.sys), 0) / pm.length)}/${Math.round(pm.reduce((a, r) => a + Number(r.dia), 0) / pm.length)}` : '—';

    lines.push(`Среднее АД: ${avgSys}/${avgDia} мм рт. ст. (мин верхн. ${minSys}, макс верхн. ${maxSys})`);
    lines.push(`Утро ср.: ${amTxt} | Вечер ср.: ${pmTxt} | Эпизодов ≥140/90: ${highCount}`);
    lines.push('--- Записи ---');

    const perLbl = { morning: 'Утро', day: 'День', evening: 'Вечер' };
    recs.slice().reverse().forEach(r => {
      const pTxt = perLbl[r.bpPeriod] || 'Замер';
      const pulseTxt = Number(r.pulse) > 0 ? `, пульс ${r.pulse}` : '';
      const noteTxt = r.note ? ` — ${r.note}` : '';
      lines.push(`• ${r.date} (${pTxt}): ${r.sys}/${r.dia}${pulseTxt}${noteTxt}`);
    });

    return lines.join('\n');
  },

  openDoctorReportModal() {
    if (!this.requirePro('Отчёт давления для врача')) return;
    this.ensureModals();
    const ta = document.getElementById('mp-doc-report-text');
    if (ta) ta.value = this.buildDoctorReportText(this.bpDays);
    document.getElementById('mp-doc-modal').classList.add('open');
  },

  copyDoctorReport() {
    const ta = document.getElementById('mp-doc-report-text');
    const txt = ta ? ta.value : this.buildDoctorReportText(this.bpDays);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt)
        .then(() => showToast('Отчёт для врача скопирован'))
        .catch(() => showToast('Не удалось скопировать'));
    } else {
      showToast('Буфер обмена недоступен');
    }
  },

  /* =========================================================
     3. СГЛАЖЕННЫЙ ТРЕНД ВЕСА (7-ДНЕВНАЯ СКОЛЬЗЯЩАЯ) И ПРОГНОЗ ЦЕЛИ
     ========================================================= */
  setTargetWeightPrompt() {
    if (!this.requirePro('Целевой вес и прогноз')) return;
    this.ensureState();
    const curGoal = (state.metricConfigs['Вес'] && state.metricConfigs['Вес'].goal) || '';
    const val = prompt('Укажите целевой вес, кг (оставьте пустым, чтобы убрать цель):', curGoal);
    if (val === null) return;
    const clean = val.trim();
    const num = clean === '' ? '' : parseFloat(clean.replace(',', '.'));
    if (clean !== '' && (!num || num < 25 || num > 300)) return showToast('Введите корректный вес');
    state.metricConfigs['Вес'] = Object.assign({ unit: 'кг', mode: 'point' }, state.metricConfigs['Вес'] || {}, { goal: num });
    haptic('success');
    saveAndRender();
    showToast(num ? `Целевой вес: ${num} кг` : 'Цель по весу сброшена');
  },

  renderWeightTrendCard() {
    const hide = this.isHidden();
    const series = typeof getMetricSeries === 'function' ? getMetricSeries('Вес') : [];
    const goal = parseFloat((state.metricConfigs && state.metricConfigs['Вес'] && state.metricConfigs['Вес'].goal) || '');

    if (series.length < 2) {
      return `
        <div class="card">
          <div class="home-sec-head" style="margin-bottom:4px">
            <div class="item-title" style="font-size:15px">⚖️ Тренд веса и прогноз цели</div>
            <button type="button" class="link-btn" onclick="LifeMetricsPro.setTargetWeightPrompt()">${goal ? ('Цель ' + goal + ' кг') : 'Задать цель'}</button>
          </div>
          <div class="item-sub">Добавьте минимум 2 замера веса в разные дни — покажем сглаженный тренд без скачков воды и примерную дату цели.</div>
        </div>
      `;
    }

    const last = series[series.length - 1];
    const last7Keys = new Set(getLastNDays(7));
    const recent7 = series.filter(s => last7Keys.has(s.date));
    const smoothSource = recent7.length >= 2 ? recent7 : series.slice(-5);
    const smoothed = Number((smoothSource.reduce((a, x) => a + x.value, 0) / smoothSource.length).toFixed(1));

    // Скорость изменения (кг/неделю) по последним 30 дням (линейный тренд)
    const slice = series.slice(-20);
    const t0 = parseDateKey(slice[0].date).getTime();
    const pts = slice.map(p => ({
      x: (parseDateKey(p.date).getTime() - t0) / 86400000,
      y: p.value
    }));
    const totalDays = pts[pts.length - 1].x - pts[0].x;

    let weeklyRate = null;
    if (totalDays >= 3) {
      const n = pts.length;
      const sumX = pts.reduce((a, p) => a + p.x, 0);
      const sumY = pts.reduce((a, p) => a + p.y, 0);
      const sumXY = pts.reduce((a, p) => a + p.x * p.y, 0);
      const sumXX = pts.reduce((a, p) => a + p.x * p.x, 0);
      const denom = n * sumXX - sumX * sumX;
      if (Math.abs(denom) > 0.001) {
        const slopePerDay = (n * sumXY - sumX * sumY) / denom;
        weeklyRate = Number((slopePerDay * 7).toFixed(2));
      }
    }

    let rateTxt = 'мало дней';
    let rateCls = '';
    if (weeklyRate !== null) {
      const sign = weeklyRate > 0 ? '+' : '';
      rateTxt = hide ? '•••' : `${sign}${weeklyRate} кг/нед`;
      if (Math.abs(weeklyRate) < 0.08) rateCls = 'blue';
      else if (goal > 0) {
        const movingTowardGoal = (goal < smoothed && weeklyRate < 0) || (goal > smoothed && weeklyRate > 0);
        rateCls = movingTowardGoal ? 'mint' : 'amber';
      }
    }

    let forecastHtml = '';
    if (goal > 0) {
      const diffToGoal = Number((goal - smoothed).toFixed(1));
      if (Math.abs(diffToGoal) <= 0.3) {
        forecastHtml = `<div class="mp-note-bar">🎉 Сглаженный вес уже достиг вашей цели <b>${hide ? '•••' : goal} кг</b>!</div>`;
      } else if (weeklyRate !== null && ((diffToGoal < 0 && weeklyRate < -0.05) || (diffToGoal > 0 && weeklyRate > 0.05))) {
        const weeksNeed = Math.abs(diffToGoal / weeklyRate);
        if (weeksNeed <= 104) {
          const daysNeed = Math.round(weeksNeed * 7);
          const etaDate = shiftDateKey(todayStr(), daysNeed);
          forecastHtml = `<div class="mp-note-bar">🎯 При текущем темпе цель <b>${hide ? '•••' : goal + ' кг'}</b> ориентировочно к <b>${esc(prettyDate(etaDate))}</b> (~${Math.max(1, Math.round(weeksNeed))} нед.).</div>`;
        } else {
          forecastHtml = `<div class="mp-note-bar">Темп слишком плавный для точной даты — осталось ${hide ? '•••' : Math.abs(diffToGoal) + ' кг'} до цели ${hide ? '•••' : goal + ' кг'}.</div>`;
        }
      } else {
        forecastHtml = `<div class="mp-note-bar">До цели <b>${hide ? '•••' : goal + ' кг'}</b> осталось ${hide ? '•••' : Math.abs(diffToGoal) + ' кг'}. Текущий тренд пока не движется к цели.</div>`;
      }
    }

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:4px">
          <div class="item-title" style="font-size:15px">⚖️ Тренд веса и прогноз</div>
          <button type="button" class="link-btn" onclick="LifeMetricsPro.setTargetWeightPrompt()">${goal ? ('Цель ' + (hide ? '••' : goal + ' кг')) : '+ Цель'}</button>
        </div>
        <div class="mp-stat-grid-3">
          <div class="mp-kpi-box">
            <div class="mp-kpi-lbl">Последний</div>
            <div class="mp-kpi-val">${hide ? '•••' : last.value + ' кг'}</div>
            <div class="mp-kpi-sub">${esc(prettyDate(last.date))}</div>
          </div>
          <div class="mp-kpi-box">
            <div class="mp-kpi-lbl">Сглаженный 7д</div>
            <div class="mp-kpi-val blue">${hide ? '•••' : smoothed + ' кг'}</div>
            <div class="mp-kpi-sub">без скачков воды</div>
          </div>
          <div class="mp-kpi-box">
            <div class="mp-kpi-lbl">Скорость</div>
            <div class="mp-kpi-val ${rateCls}" style="font-size:13.5px">${esc(rateTxt)}</div>
            <div class="mp-kpi-sub">по тренду</div>
          </div>
        </div>
        ${forecastHtml}
      </div>
    `;
  },

  /* =========================================================
     4. СРАВНЕНИЕ «БЫЛО / СТАЛО» (30 / 90 ДНЕЙ / ВСЁ ВРЕМЯ)
     ========================================================= */
  setBaRange(days) {
    this.baRange = days;
    if (typeof renderMetricsSphere === 'function') renderMetricsSphere();
  },

  renderBeforeAfterCard() {
    const hide = this.isHidden();
    const cutoff = this.baRange > 0 ? shiftDateKey(todayStr(), -this.baRange) : '';

    const pointNames = Array.from(new Set((state.metrics || [])
      .filter(m => m.name && String(m.name).toLowerCase() !== 'давление' && getMetricMeta(m.name).mode === 'point')
      .map(m => m.name)));

    const rows = pointNames.map(name => {
      const meta = getMetricMeta(name);
      const full = getMetricSeries(name);
      const scoped = cutoff ? full.filter(p => p.date >= cutoff) : full;
      if (scoped.length < 2) return null;
      const first = scoped[0];
      const last = scoped[scoped.length - 1];
      const diff = Number((last.value - first.value).toFixed(2));
      const sign = diff > 0 ? '+' : '';
      return { name, unit: meta.unit, first, last, diff, sign };
    }).filter(Boolean);

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:6px">
          <div class="item-title" style="font-size:15px">📐 Было / Стало</div>
          <div class="seg col-3" style="width:auto;margin:0">
            <button type="button" style="padding:4px 7px;font-size:11px" class="${this.baRange === 30 ? 'active' : ''}" onclick="LifeMetricsPro.setBaRange(30)">30д</button>
            <button type="button" style="padding:4px 7px;font-size:11px" class="${this.baRange === 90 ? 'active' : ''}" onclick="LifeMetricsPro.setBaRange(90)">90д</button>
            <button type="button" style="padding:4px 7px;font-size:11px" class="${this.baRange === 0 ? 'active' : ''}" onclick="LifeMetricsPro.setBaRange(0)">Всё</button>
          </div>
        </div>
        ${rows.length ? rows.map(r => `
          <div class="mp-ba-row">
            <div>
              <div class="item-title" style="font-size:13.5px">${esc(r.name)}</div>
              <div class="item-sub">${hide ? '••• → •••' : (r.first.value + ' → ' + r.last.value + ' ' + r.unit)}</div>
            </div>
            <span class="mp-delta-pill ${r.diff < 0 ? 'down' : (r.diff > 0 ? 'up' : '')}">
              ${hide ? '•••' : (r.diff === 0 ? '0' : (r.sign + r.diff + ' ' + r.unit))}
            </span>
          </div>
        `).join('') : '<div class="item-sub">Нужно минимум 2 замера одного показателя (вес, талия, бицепс и др.) за выбранный период.</div>'}
      </div>
    `;
  },

  /* =========================================================
     5. РАСШИРЕННАЯ АНАЛИТИКА ТЕЛА (WHtR) И СВОДКА ЦЕЛЕЙ
     ========================================================= */
  renderBodyAnalyticsAndGoalsCard(comp) {
    const hide = this.isHidden();
    const waistSeries = typeof getMetricSeries === 'function' ? getMetricSeries('Талия') : [];
    const lastWaist = waistSeries.length ? waistSeries[waistSeries.length - 1] : null;

    let whtrHtml = '';
    if (comp.height && lastWaist && lastWaist.value > 30) {
      const ratio = Number((lastWaist.value / comp.height).toFixed(2));
      let lbl = 'Норма';
      let cls = 'mint';
      if (ratio < 0.40) { lbl = 'Худоба'; cls = 'blue'; }
      else if (ratio >= 0.60) { lbl = 'Высокий риск'; cls = 'danger'; }
      else if (ratio >= 0.50) { lbl = 'Выше нормы'; cls = 'amber'; }

      whtrHtml = `
        <div class="mp-kpi-box" style="margin-bottom:8px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <div>
              <div class="mp-kpi-lbl">Индекс Талия / Рост (WHtR)</div>
              <div class="mp-kpi-val ${cls}">${hide ? '•••' : ratio}</div>
            </div>
            <span class="sleep-eval-badge ${cls}">${esc(lbl)}</span>
          </div>
          <div class="mp-kpi-sub">Ориентир здоровья: 0.40–0.49 (талия меньше половины роста). Точнее ИМТ оценивает висцеральный жир.</div>
        </div>
      `;
    } else {
      whtrHtml = `<div class="item-sub" style="margin-bottom:8px">Добавьте замер «Талия» и укажите рост в Настройках, чтобы рассчитать индекс Талия/Рост (WHtR).</div>`;
    }

    const goalItems = Object.entries(state.metricConfigs || {})
      .filter(([name, cfg]) => cfg && cfg.goal !== '' && cfg.goal !== undefined && !isNaN(parseFloat(cfg.goal)) && String(name).toLowerCase() !== 'давление')
      .map(([name, cfg]) => {
        const meta = getMetricMeta(name);
        const series = getMetricSeries(name);
        const goalVal = parseFloat(cfg.goal);
        let curVal = 0;
        if (meta.mode === 'daily_sum') {
          const day = series.find(s => s.date === selectedDate);
          curVal = day ? day.value : 0;
        } else {
          curVal = series.length ? series[series.length - 1].value : 0;
        }
        const pct = goalVal > 0 && curVal > 0
          ? (meta.mode === 'daily_sum'
            ? Math.min(100, Math.round((curVal / goalVal) * 100))
            : Math.max(0, Math.min(100, Math.round(100 - (Math.abs(curVal - goalVal) / Math.max(curVal, goalVal)) * 100))))
          : 0;
        return { name, unit: meta.unit, curVal, goalVal, pct };
      });

    return `
      <div class="card">
        <div class="item-title" style="font-size:15px;margin-bottom:8px">🧬 Аналитика тела и цели</div>
        ${whtrHtml}
        ${goalItems.length ? goalItems.map(g => `
          <div class="bud-row">
            <div class="bud-top">
              <span>${esc(g.name)}</span>
              <b>${hide ? '•••' : (g.curVal + ' / ' + g.goalVal + ' ' + g.unit)}</b>
            </div>
            <div class="mini-track" style="margin-bottom:6px"><div class="mini-fill" style="width:${g.pct}%;background:var(--mint)"></div></div>
          </div>
        `).join('') : '<div class="item-sub">Задайте цель в любом замере — прогресс соберётся в эту сводку.</div>'}
      </div>
    `;
  },

  /* =========================================================
     6. ЭКСПОРТ В CSV (ВСЕ ЗАМЕРЫ ИЛИ ТОЛЬКО ДАВЛЕНИЕ)
     ========================================================= */
  openExportModal() {
    if (!this.requirePro('Экспорт замеров в CSV')) return;
    this.ensureModals();
    document.getElementById('mp-export-modal').classList.add('open');
  },

  buildCsv(kind, scope) {
    const last30 = new Set(getLastNDays(30));
    let rows = (state.metrics || []).slice();
    if (kind === 'bp') {
      rows = rows.filter(m => String(m.name || '').toLowerCase() === 'давление');
    }
    if (scope === '30d') {
      rows = rows.filter(m => last30.has(m.date));
    }
    rows.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || b.id - a.id);

    const escCsv = v => {
      const s = String(v === undefined || v === null ? '' : v);
      return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };

    const perLbl = { morning: 'Утро', day: 'День', evening: 'Вечер' };
    let lines = [];

    if (kind === 'bp') {
      lines.push(['Дата', 'Время суток', 'Верхнее', 'Нижнее', 'Пульс', 'Оценка', 'Заметка'].join(';'));
      rows.forEach(m => {
        const ev = this.evalBp(m.sys, m.dia);
        lines.push([
          escCsv(m.date || ''),
          escCsv(perLbl[m.bpPeriod] || ''),
          escCsv(m.sys || ''),
          escCsv(m.dia || ''),
          escCsv(m.pulse || ''),
          escCsv(ev.label),
          escCsv(m.note || '')
        ].join(';'));
      });
    } else {
      lines.push(['Дата', 'Показатель', 'Значение', 'Ед. изм.', 'Пульс/Детали', 'Заметка'].join(';'));
      rows.forEach(m => {
        const isBp = String(m.name || '').toLowerCase() === 'давление' && m.sys && m.dia;
        const valStr = isBp ? `${m.sys}/${m.dia}` : String(m.value !== undefined ? m.value : '').replace('.', ',');
        const extra = isBp ? ((perLbl[m.bpPeriod] || '') + (m.pulse ? (' • пульс ' + m.pulse) : '')) : (m.drinkType || '');
        lines.push([
          escCsv(m.date || ''),
          escCsv(m.name || ''),
          escCsv(valStr),
          escCsv(m.unit || ''),
          escCsv(extra),
          escCsv(m.note || '')
        ].join(';'));
      });
    }

    return '\uFEFF' + lines.join('\r\n');
  },

  downloadCsv(kind, scope) {
    const csv = this.buildCsv(kind, scope);
    const fileName = `life_tracker_${kind === 'bp' ? 'pressure' : 'metrics'}_${scope}.csv`;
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
      this.copyCsv(kind, scope);
    }
  },

  copyCsv(kind, scope) {
    const csv = this.buildCsv(kind, scope).replace(/^\uFEFF/, '');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(csv)
        .then(() => showToast('CSV скопирован в буфер обмена'))
        .catch(() => showToast('Не удалось скопировать CSV'));
    } else {
      showToast('Буфер обмена недоступен');
    }
  },

  /* =========================================================
     ОБЩИЙ РЕНДЕР ВСЕХ PRO-БЛОКОВ В СФЕРЕ ЗАМЕРЫ
     ========================================================= */
  renderProSections(comp) {
    this.ensureState();
    if (!this.isProActive()) {
      return `
        <button type="button" class="mp-teaser" onclick="LifeMetricsPro.requirePro('Замеры PRO')">
          <div>
            <div class="item-title" style="font-size:14px">🩺 Замеры PRO: давление, тренд веса и WHtR <span class="mp-pro-pill">PRO</span></div>
            <div class="item-sub">График давления с отчётом врачу, сглаженный вес, Было/Стало, вода в 1 тап и CSV</div>
          </div>
          <span class="set-menu-arr">🔒</span>
        </button>
      `;
    }

    return `
      <div class="mp-top-actions">
        <button type="button" class="qdate-btn" onclick="LifeMetricsPro.openDoctorReportModal()">🩺 Отчёт АД</button>
        <button type="button" class="qdate-btn" style="color:var(--mint);border-color:var(--mint)" onclick="LifeMetricsPro.openExportModal()">📥 Экспорт CSV</button>
      </div>
      ${this.renderHydrationCard(comp)}
      ${this.renderBpProCard()}
      ${this.renderWeightTrendCard()}
      ${this.renderBeforeAfterCard()}
      ${this.renderBodyAnalyticsAndGoalsCard(comp)}
    `;
  },

  /* =========================================================
     ДИНАМИЧЕСКИЕ МОДАЛКИ PRO
     ========================================================= */
  ensureModals() {
    if (document.getElementById('mp-doc-modal')) return;
    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <!-- Отчёт давления для врача -->
      <div class="modal-bg" id="mp-doc-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">🩺 Отчёт давления для врача</div>
            <button type="button" class="del" onclick="document.getElementById('mp-doc-modal').classList.remove('open')">×</button>
          </div>
          <div class="item-sub" style="margin-bottom:8px">Готовая сводка по давлению (среднее, утро/вечер, скачки и список замеров). Удобно переслать в Telegram.</div>
          <div class="field"><textarea id="mp-doc-report-text" rows="9" readonly></textarea></div>
          <div class="row" style="margin-bottom:0">
            <button type="button" class="btn-blue" style="flex:1;margin-bottom:0" onclick="LifeMetricsPro.copyDoctorReport()">Скопировать текст</button>
            <button type="button" class="btn-ghost" style="flex:1;margin-bottom:0" onclick="LifeMetricsPro.downloadCsv('bp', '30d')">Скачать CSV</button>
          </div>
        </div>
      </div>

      <!-- Экспорт CSV -->
      <div class="modal-bg" id="mp-export-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">📥 Экспорт замеров (CSV)</div>
            <button type="button" class="del" onclick="document.getElementById('mp-export-modal').classList.remove('open')">×</button>
          </div>
          <div class="item-sub" style="margin-bottom:12px">Таблица UTF-8 с разделителем «;» для Excel и Google Таблиц.</div>

          <div class="card" style="margin-bottom:10px">
            <div class="item-title" style="font-size:14px;margin-bottom:8px">❤️ Только дневник давления</div>
            <div class="row" style="margin-bottom:0">
              <button type="button" class="btn-blue" style="flex:1;margin-bottom:0" onclick="LifeMetricsPro.downloadCsv('bp', '30d')">30 дней (.csv)</button>
              <button type="button" class="btn-ghost" style="flex:1;margin-bottom:0" onclick="LifeMetricsPro.downloadCsv('bp', 'all')">Всё время (.csv)</button>
            </div>
          </div>

          <div class="card" style="margin-bottom:0">
            <div class="item-title" style="font-size:14px;margin-bottom:8px">📊 Все показатели тела</div>
            <div class="row" style="margin-bottom:0">
              <button type="button" class="btn-blue" style="flex:1;margin-bottom:0" onclick="LifeMetricsPro.downloadCsv('all', '30d')">30 дней (.csv)</button>
              <button type="button" class="btn-ghost" style="flex:1;margin-bottom:0" onclick="LifeMetricsPro.downloadCsv('all', 'all')">Всё время (.csv)</button>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
  }
};
