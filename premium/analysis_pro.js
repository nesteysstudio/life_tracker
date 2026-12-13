/* === АНАЛИЗ PRO: 7/30/90/365 ДН., SVG-РАДАР, КОРРЕЛЯЦИИ 1500+, РИСКИ, ПРОФИЛЬ НЕДЕЛИ, РЕКОРДЫ, ОТЧЁТ И CSV === */

const LifeAnalysisPro = {
  corrFilter: 'all', // 'all' | 'risk' | 'health' | 'finance' | 'mind' | 'productivity'
  showAllCorrs: false,

  isProActive() {
    return typeof LifePremium !== 'undefined' && LifePremium.isActive();
  },

  requirePro(featureName) {
    if (this.isProActive()) return true;
    if (typeof showToast === 'function') showToast(`${featureName} — доступно в Premium`);
    if (typeof openPremiumModal === 'function') openPremiumModal();
    return false;
  },

  setPeriod(days) {
    if (!this.requirePro('Периоды 90 и 365 дней')) return;
    analysisPeriod = Number(days) || 30;
    const b7 = document.getElementById('an-p7');
    const b30 = document.getElementById('an-p30');
    if (b7) b7.classList.toggle('active', analysisPeriod === 7);
    if (b30) b30.classList.toggle('active', analysisPeriod === 30);
    haptic('light');
    if (typeof renderAnalysis === 'function') renderAnalysis();
  },

  setCorrFilter(cat) {
    this.corrFilter = cat || 'all';
    this.showAllCorrs = false;
    haptic('light');
    if (typeof renderAnalysis === 'function') renderAnalysis();
  },

  toggleShowAllCorrs() {
    this.showAllCorrs = !this.showAllCorrs;
    if (typeof renderAnalysis === 'function') renderAnalysis();
  },

  /* =========================================================
     1. РАСШИРЕННЫЙ ПЕРЕКЛЮЧАТЕЛЬ ПЕРИОДОВ И СВОДКА ДЕЛЬТЫ
     ========================================================= */
  renderPeriodAndSummaryCard(days, prevDays) {
    const periods = [7, 30, 90, 365];
    const curScores = days.map(k => calcDayScore(k)).filter(s => s > 0);
    const prevScores = prevDays.map(k => calcDayScore(k)).filter(s => s > 0);

    const curAvg = curScores.length ? Math.round(curScores.reduce((a, b) => a + b, 0) / curScores.length) : 0;
    const prevAvg = prevScores.length ? Math.round(prevScores.reduce((a, b) => a + b, 0) / prevScores.length) : null;
    const delta = (prevAvg !== null && curAvg > 0) ? (curAvg - prevAvg) : null;

    const activeDaysPct = Math.round((curScores.length / Math.max(1, days.length)) * 100);
    const bestDayScore = curScores.length ? Math.max(...curScores) : 0;

    let deltaTxt = 'нет данных прош. пер.';
    let deltaCls = 'blue';
    if (delta !== null) {
      deltaTxt = `${delta >= 0 ? '+' : '−'}${Math.abs(delta)}% к прош. ${analysisPeriod}д`;
      deltaCls = delta >= 3 ? 'mint' : (delta <= -3 ? 'danger' : 'blue');
    }

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:8px">
          <div class="item-title" style="font-size:15px">🔭 Горизонт аналитики</div>
          <span class="item-sub">активных дн.: ${curScores.length}/${days.length}</span>
        </div>
        <div class="seg col-4" style="margin-bottom:10px">
          ${periods.map(p => `
            <button type="button" style="font-size:12px" class="${analysisPeriod === p ? 'active' : ''}" onclick="LifeAnalysisPro.setPeriod(${p})">${p} дн.</button>
          `).join('')}
        </div>
        <div class="anp-grid-3">
          <div class="anp-kpi-box">
            <div class="anp-kpi-lbl">Индекс (${analysisPeriod}д)</div>
            <div class="anp-kpi-val ${deltaCls}">${curAvg}%</div>
            <div class="anp-kpi-sub">${esc(deltaTxt)}</div>
          </div>
          <div class="anp-kpi-box">
            <div class="anp-kpi-lbl">Вовлечённость</div>
            <div class="anp-kpi-val mint">${activeDaysPct}%</div>
            <div class="anp-kpi-sub">${curScores.length} из ${days.length} дн.</div>
          </div>
          <div class="anp-kpi-box">
            <div class="anp-kpi-lbl">Пик периода</div>
            <div class="anp-kpi-val amber">${bestDayScore}%</div>
            <div class="anp-kpi-sub">лучший день</div>
          </div>
        </div>
      </div>
    `;
  },

  /* =========================================================
     2. SVG-РАДАР «КОЛЕСО БАЛАНСА ЖИЗНИ»
     ========================================================= */
  renderRadarBalanceCard(balanceRows) {
    if (!balanceRows || balanceRows.length < 3) {
      return `
        <div class="card">
          <div class="item-title" style="font-size:15px;margin-bottom:4px">🕸 Колесо баланса жизни</div>
          <div class="item-sub">Включите и заполните минимум 3 сферы (например, Задачи, Сон и Спорт), чтобы построить 360°-радар баланса.</div>
        </div>
      `;
    }

    const harmonyAvg = Math.round(balanceRows.reduce((a, r) => a + r.pct, 0) / balanceRows.length);
    const sorted = balanceRows.slice().sort((a, b) => b.pct - a.pct);
    const strongest = sorted[0];
    const weakest = sorted[sorted.length - 1];

    const n = balanceRows.length;
    const cx = 145;
    const cy = 135;
    const maxR = 88;
    const rings = [0.25, 0.5, 0.75, 1.0];

    const angleAt = (i) => (-Math.PI / 2) + (2 * Math.PI * i) / n;
    const ptAt = (i, ratio) => {
      const a = angleAt(i);
      return {
        x: cx + Math.cos(a) * maxR * ratio,
        y: cy + Math.sin(a) * maxR * ratio
      };
    };

    const ringPolys = rings.map(r => {
      const pts = balanceRows.map((_, i) => {
        const p = ptAt(i, r);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      }).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="var(--border)" stroke-width="1"/>`;
    }).join('');

    const axesLines = balanceRows.map((_, i) => {
      const p = ptAt(i, 1);
      return `<line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="var(--border)" stroke-width="1"/>`;
    }).join('');

    const dataPts = balanceRows.map((row, i) => ptAt(i, Math.max(0.06, row.pct / 100)));
    const dataPoly = dataPts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

    const labelsHtml = balanceRows.map((row, i) => {
      const p = ptAt(i, 1.24);
      const anchor = p.x < cx - 12 ? 'end' : (p.x > cx + 12 ? 'start' : 'middle');
      return `
        <text x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" text-anchor="${anchor}" fill="var(--text-soft)" font-size="9.5" font-weight="700">
          ${esc(row.name)} ${row.pct}%
        </text>
      `;
    }).join('');

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:2px">
          <div>
            <div class="item-title" style="font-size:15px">🕸 Колесо баланса жизни</div>
            <div class="item-sub">Индекс гармонии: <b style="color:var(--mint)">${harmonyAvg}%</b> (${n} сфер)</div>
          </div>
        </div>

        <div class="anp-radar-wrap">
          <svg class="anp-radar-svg" viewBox="0 0 290 270">
            ${ringPolys}
            ${axesLines}
            <polygon points="${dataPoly}" fill="rgba(116, 217, 159, 0.22)" stroke="var(--mint)" stroke-width="2.2" stroke-linejoin="round"/>
            ${dataPts.map(p => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.4" fill="var(--mint)"/>`).join('')}
            ${labelsHtml}
          </svg>
        </div>

        <div class="anp-grid-2">
          <div class="anp-kpi-box">
            <div class="anp-kpi-lbl">💪 Опора периода</div>
            <div class="anp-kpi-val mint" style="font-size:14px">${esc(strongest.name)} (${strongest.pct}%)</div>
            <div class="anp-kpi-sub">${esc(strongest.meta)}</div>
          </div>
          <div class="anp-kpi-box">
            <div class="anp-kpi-lbl">🎯 Точка роста</div>
            <div class="anp-kpi-val amber" style="font-size:14px">${esc(weakest.name)} (${weakest.pct}%)</div>
            <div class="anp-kpi-sub">${esc(weakest.meta)}</div>
          </div>
        </div>
      </div>
    `;
  },

  /* =========================================================
     3. ДЕТЕКТОР РИСКОВ И АНОМАЛИЙ (КРАСНЫЕ ФЛАГИ)
     ========================================================= */
  detectRisks(matrix, norm) {
    const risks = [];
    const recent14 = matrix.slice(-14);
    const recent7 = matrix.slice(-7);

    // 1. Накопленный недосып
    const sleepDays = recent7.filter(r => r.sleep > 0);
    if (sleepDays.length >= 2) {
      const avgS = sleepDays.reduce((a, r) => a + r.sleep, 0) / sleepDays.length;
      if (avgS < norm.min - 0.5) {
        risks.push({
          level: 'high',
          title: `Накопленный недосып: ср. ${avgS.toFixed(1)} ч за 7 дн.`,
          desc: `Ниже вашей нормы (${norm.label}). Снижается концентрация и растёт тяга к импульсивным тратам и сладкому.`
        });
      }
    }

    // 2. Риск эмоционального выгорания
    const moodDays = recent7.filter(r => r.mood !== null);
    if (moodDays.length >= 2) {
      const avgStress = moodDays.reduce((a, r) => a + r.stress, 0) / moodDays.length;
      const avgEnergy = moodDays.reduce((a, r) => a + r.energy, 0) / moodDays.length;
      if (avgStress >= 3.6 && avgEnergy <= 2.8) {
        risks.push({
          level: 'high',
          title: `Риск выгорания (стресс ${avgStress.toFixed(1)}/5, энергия ${avgEnergy.toFixed(1)}/5)`,
          desc: 'Высокое напряжение на фоне падающего ресурса. Разгрузите задачи на ближайшие 2 дня и добавьте дыхание 4–7–8.'
        });
      }
    }

    // 3. Скачки артериального давления
    const highBp = recent14.filter(r => r.sys && r.dia && (r.sys >= 140 || r.dia >= 90));
    if (highBp.length >= 1) {
      const peak = highBp.sort((a, b) => b.sys - a.sys)[0];
      risks.push({
        level: highBp.length >= 2 ? 'high' : 'warn',
        title: `Зафиксировано повышенное АД (${peak.sys}/${peak.dia})`,
        desc: `За последние 14 дней отмечено эпизодов ≥140/90: ${highBp.length}. Контролируйте давление утром и вечером.`
      });
    }

    // 4. Финансовый перерасход месяца
    if (isModuleEnabled('finance')) {
      const mk = todayStr().slice(0, 7);
      const inc = (state.finances || []).filter(f => f.type === 'income' && (f.date || '').startsWith(mk)).reduce((a, f) => a + Number(f.amount || 0), 0);
      const exp = (state.finances || []).filter(f => f.type === 'expense' && (f.date || '').startsWith(mk)).reduce((a, f) => a + Number(f.amount || 0), 0);
      if (inc > 0 && exp > inc) {
        risks.push({
          level: 'high',
          title: `Перерасход бюджета месяца на ${fmtMoney(exp - inc)}`,
          desc: 'Расходы превысили поступления текущего месяца. Введите дневной лимит на необязательные категории.'
        });
      }
    }

    // 5. Срывы антипривычек
    const relapses14 = recent14.filter(r => r.ahStatus === 'relapse').length;
    if (relapses14 >= 2) {
      risks.push({
        level: 'warn',
        title: `Частые срывы антипривычек (${relapses14}× за 14 дн.)`,
        desc: 'Используйте SOS-таймер на 3 минуты при первом импульсе и проверьте главный триггер в «Антипривычках».'
      });
    }

    // 6. Застой по физической активности
    if (isModuleEnabled('sport') && matrix.length >= 7) {
      const sport7 = recent7.filter(r => r.hasSport).length;
      if (sport7 === 0 && (state.workouts || []).length > 0) {
        risks.push({
          level: 'warn',
          title: '7 дней без тренировок',
          desc: 'Даже 15 минут зарядки или быстрой ходьбы вернут тонус и улучшат качество сна.'
        });
      }
    }

    return risks;
  },

  renderRisksCard(matrix, norm) {
    const risks = this.detectRisks(matrix, norm);
    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:8px">
          <div class="item-title" style="font-size:15px">🚨 Детектор рисков и аномалий</div>
          <span class="item-sub">${risks.length ? (risks.length + ' сигн.') : 'норма'}</span>
        </div>
        ${risks.length ? risks.map(r => `
          <div class="anp-risk-item ${r.level}">
            <div>
              <div class="anp-risk-title">${esc(r.title)}</div>
              <div class="anp-risk-desc">${esc(r.desc)}</div>
            </div>
          </div>
        `).join('') : `
          <div class="anp-risk-item ok">
            <div>
              <div class="anp-risk-title" style="color:var(--mint)">✓ Критичных рисков не выявлено</div>
              <div class="anp-risk-desc">Сон, стресс, бюджет и ритм привычек находятся в устойчивой зоне.</div>
            </div>
          </div>
        `}
      </div>
    `;
  },

  /* =========================================================
     4. ПРОФИЛЬ ДНЕЙ НЕДЕЛИ (ПН – ВС)
     ========================================================= */
  renderWeekdayProfileCard(matrix) {
    const order = [1, 2, 3, 4, 5, 6, 0]; // Пн..Вс
    const byWd = {};
    order.forEach(wd => { byWd[wd] = []; });
    matrix.forEach(r => { if (byWd[r.wd]) byWd[r.wd].push(r); });

    const avgField = (wd, fn, dec) => {
      const vals = byWd[wd].map(fn).filter(v => v !== null && v !== undefined && v > 0);
      if (!vals.length) return null;
      const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
      return dec ? Number(avg.toFixed(dec)) : Math.round(avg);
    };

    const buildRow = (label, fn, dec, suffix, invertColors) => {
      const vals = order.map(wd => avgField(wd, fn, dec));
      const valid = vals.filter(v => v !== null);
      if (!valid.length) return '';
      const maxV = Math.max(...valid);
      const minV = Math.min(...valid);

      return `
        <tr>
          <td>${esc(label)}</td>
          ${vals.map(v => {
            if (v === null) return '<td>—</td>';
            let cls = '';
            if (maxV !== minV) {
              if (v === maxV) cls = invertColors ? 'anp-wd-lo' : 'anp-wd-hi';
              else if (v === minV) cls = invertColors ? 'anp-wd-hi' : 'anp-wd-lo';
            }
            const disp = v >= 1000 ? (Math.round(v / 100) / 10 + 'к') : v;
            return `<td class="${cls}">${disp}${suffix || ''}</td>`;
          }).join('')}
        </tr>
      `;
    };

    const rowsHtml = [
      buildRow('Индекс', r => r.score, 0, '%', false),
      buildRow('Задачи', r => r.taskPct, 0, '%', false),
      buildRow('Сон', r => r.sleep, 1, 'ч', false),
      buildRow('Настр.', r => r.mood, 1, '', false),
      buildRow('Траты', r => r.expense, 0, '', true)
    ].filter(Boolean).join('');

    if (!rowsHtml) return '';

    return `
      <div class="card">
        <div class="item-title" style="font-size:15px;margin-bottom:2px">📅 Профиль дней недели</div>
        <div class="item-sub">Зелёным выделен пиковый день, красным — зона просадки</div>
        <table class="anp-wd-table">
          <thead>
            <tr>
              <th>Метрика</th>
              ${order.map(wd => `<th>${WEEKDAYS[wd]}</th>`).join('')}
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
  },

  /* =========================================================
     5. МАТРИЦА ПЕРЕКРЁСТНЫХ КОРРЕЛЯЦИЙ (1500+ ВАРИАНТОВ СВЯЗЕЙ)
     ========================================================= */
  renderCorrelationsCard(correlations) {
    const filters = [
      { id: 'all',          label: 'Все' },
      { id: 'risk',         label: '⚠️ Риски' },
      { id: 'health',       label: 'Здоровье' },
      { id: 'mind',         label: 'Психика' },
      { id: 'productivity', label: 'Дела' },
      { id: 'finance',      label: 'Деньги' }
    ];

    const filtered = correlations.filter(c => {
      if (this.corrFilter === 'all') return true;
      if (this.corrFilter === 'risk') return c.tone === 'risk' || c.tone === 'warn';
      return c.category === this.corrFilter;
    });

    const visible = this.showAllCorrs ? filtered : filtered.slice(0, 6);

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:6px">
          <div>
            <div class="item-title" style="font-size:15px">🧠 Перекрёстные связи сфер</div>
            <div class="item-sub">Найдено закономерностей: <b>${filtered.length}</b> (из 1500+ паттернов)</div>
          </div>
        </div>

        <div class="mx-filter-scroll" style="margin-bottom:10px">
          ${filters.map(f => `
            <button type="button" class="chip ${this.corrFilter === f.id ? 'active' : ''}" onclick="LifeAnalysisPro.setCorrFilter('${f.id}')">${esc(f.label)}</button>
          `).join('')}
        </div>

        ${visible.length ? visible.map(c => `
          <div class="anp-corr-card ${c.tone}">
            <div class="anp-corr-top">
              <span class="anp-corr-badge">${esc(c.badge)}</span>
              <span class="anp-corr-str">сила ${c.strength}%</span>
            </div>
            <div class="anp-corr-title">${esc(c.title)}</div>
            <div class="anp-corr-text">${esc(c.text)}</div>
            ${c.action ? `<div class="anp-corr-act">💡 <b>Действие:</b> ${esc(c.action)}</div>` : ''}
          </div>
        `).join('') : '<div class="empty" style="padding:10px 0">По этому фильтру связей пока нет — продолжайте вести записи в сферах.</div>'}

        ${filtered.length > 6 ? `
          <button type="button" class="btn-ghost" style="margin-top:8px;margin-bottom:0" onclick="LifeAnalysisPro.toggleShowAllCorrs()">
            ${this.showAllCorrs ? 'Свернуть список' : ('Показать все найденные связи (' + filtered.length + ')')}
          </button>
        ` : ''}
      </div>
    `;
  },

  /* =========================================================
     6. ЗАЛ СЛАВЫ И ЛИЧНЫЕ РЕКОРДЫ ЗА ВСЁ ВРЕМЯ
     ========================================================= */
  renderHallOfFameCard() {
    const records = [];

    // 1. Лучшая серия привычек
    if (Array.isArray(state.habits) && state.habits.length && typeof getHabitStreak === 'function') {
      const bestHab = state.habits.reduce((m, h) => Math.max(m, getHabitStreak(h)), 0);
      if (bestHab > 0) records.push({ label: '🔥 Серия привычки', val: `${bestHab} дн. подряд` });
    }

    // 2. Рекорд антипривычек и экономия
    if (typeof getAntihabitsSummary === 'function' && (state.antihabits || []).length) {
      const ah = getAntihabitsSummary();
      if (ah.bestEver > 0) records.push({ label: '🛡️ Серия без срывов', val: `${ah.bestEver} дн.` });
      if (ah.totalSaved > 0) records.push({ label: '💰 Сэкономлено на отказе', val: fmtMoney(ah.totalSaved) });
    }

    // 3. Рекордный тоннаж / ккал за тренировку
    if (Array.isArray(state.workouts) && state.workouts.length) {
      const maxKcal = Math.max(...state.workouts.map(w => Number(w.kcal || 0)));
      const maxTon = Math.max(...state.workouts.map(w => Number(w.tonnage || 0)));
      if (maxKcal > 0) records.push({ label: '🏋️ Макс. тренировка', val: `−${Math.round(maxKcal)} ккал` });
      if (maxTon > 0) records.push({ label: '⚡ Макс. тоннаж за подход', val: `${maxTon.toLocaleString('ru-RU')} кг` });
    }

    // 4. Рекордный сон
    if (Array.isArray(state.sleep) && state.sleep.length) {
      const maxSleep = Math.max(...state.sleep.map(s => Number(s.hours || 0)));
      if (maxSleep > 0) records.push({ label: '🌙 Самый долгий сон', val: `${maxSleep} ч` });
    }

    // 5. Всего записей в системе
    const totalEntries =
      (state.tasks || []).length +
      (state.finances || []).length +
      (state.sleep || []).length +
      (state.metrics || []).length +
      (state.nutrition || []).length +
      (state.workouts || []).length +
      (state.moods || []).length;
    records.push({ label: '📊 Всего записей в трекере', val: `${totalEntries.toLocaleString('ru-RU')} шт.` });

    return `
      <div class="card">
        <div class="item-title" style="font-size:15px;margin-bottom:6px">🏆 Зал славы и личные рекорды</div>
        ${records.map(r => `
          <div class="anp-rec-row">
            <span class="item-sub" style="margin:0">${esc(r.label)}</span>
            <b>${esc(r.val)}</b>
          </div>
        `).join('')}
      </div>
    `;
  },

  /* =========================================================
     7. ФИНАНСОВО-ЖИЗНЕННАЯ СВОДКА (СТОИМОСТЬ ДНЯ И ЭФФЕКТИВНОСТЬ)
     ========================================================= */
  renderFinLifeCard(days) {
    if (!isModuleEnabled('finance')) return '';
    const daysSet = new Set(days);
    const expList = (state.finances || []).filter(f => f.type === 'expense' && daysSet.has(f.date));
    const incList = (state.finances || []).filter(f => f.type === 'income' && daysSet.has(f.date));

    const totalExp = expList.reduce((a, f) => a + Number(f.amount || 0), 0);
    const totalInc = incList.reduce((a, f) => a + Number(f.amount || 0), 0);
    const costPerDay = Math.round(totalExp / Math.max(1, days.length));
    const netFlow = totalInc - totalExp;

    const autoAndFood = expList
      .filter(f => ['Еда', 'Продукты', 'Кафе', 'Авто', 'Топливо'].some(k => String(f.category || '').includes(k)))
      .reduce((a, f) => a + Number(f.amount || 0), 0);
    const baseShare = totalExp > 0 ? Math.round((autoAndFood / totalExp) * 100) : 0;

    return `
      <div class="card">
        <div class="item-title" style="font-size:15px;margin-bottom:4px">💳 Финансовая эффективность (${analysisPeriod} дн.)</div>
        <div class="anp-grid-3">
          <div class="anp-kpi-box">
            <div class="anp-kpi-lbl">Стоимость дня</div>
            <div class="anp-kpi-val amber" style="font-size:13.5px">${fmtMoney(costPerDay)}</div>
            <div class="anp-kpi-sub">в среднем/день</div>
          </div>
          <div class="anp-kpi-box">
            <div class="anp-kpi-lbl">Чистый поток</div>
            <div class="anp-kpi-val ${netFlow >= 0 ? 'mint' : 'danger'}" style="font-size:13.5px">${netFlow >= 0 ? '+' : '−'}${fmtMoney(Math.abs(netFlow))}</div>
            <div class="anp-kpi-sub">за ${analysisPeriod} дн.</div>
          </div>
          <div class="anp-kpi-box">
            <div class="anp-kpi-lbl">База (Еда+Авто)</div>
            <div class="anp-kpi-val blue">${baseShare}%</div>
            <div class="anp-kpi-sub">${fmtMoney(autoAndFood)}</div>
          </div>
        </div>
      </div>
    `;
  },

  /* =========================================================
     8. ИСПОЛНИТЕЛЬНЫЙ ОТЧЁТ (EXECUTIVE SUMMARY) И ЭКСПОРТ
     ========================================================= */
  buildExecutiveReportText() {
    const days = getLastNDays(analysisPeriod);
    const prevDays = getPrevPeriodDays(analysisPeriod);
    const curScores = days.map(k => calcDayScore(k)).filter(s => s > 0);
    const prevScores = prevDays.map(k => calcDayScore(k)).filter(s => s > 0);
    const curAvg = curScores.length ? Math.round(curScores.reduce((a, b) => a + b, 0) / curScores.length) : 0;
    const prevAvg = prevScores.length ? Math.round(prevScores.reduce((a, b) => a + b, 0) / prevScores.length) : null;

    const balanceRows = typeof calcSpheresBalance === 'function' ? calcSpheresBalance(days) : [];
    const harmony = balanceRows.length ? Math.round(balanceRows.reduce((a, r) => a + r.pct, 0) / balanceRows.length) : 0;

    const engineData = typeof LifeAnalysisEngine !== 'undefined'
      ? LifeAnalysisEngine.generateAllCorrelations(days)
      : { correlations: [], matrix: [], norm: getHealthySleepNorm(state.settings && state.settings.age) };

    const risks = this.detectRisks(engineData.matrix, engineData.norm);

    const lines = [
      `📊 ИСПОЛНИТЕЛЬНЫЙ ОТЧЁТ LIFE TRACKER (за ${analysisPeriod} дн.)`,
      `Дата формирования: ${prettyDate(todayStr())}`,
      `Индекс дисциплины: ${curAvg}%${prevAvg !== null ? ` (${curAvg - prevAvg >= 0 ? '+' : ''}${curAvg - prevAvg}% к прошлому периоду)` : ''}`,
      `Индекс гармонии сфер: ${harmony}%`,
      ''
    ];

    if (balanceRows.length) {
      lines.push('--- Баланс сфер ---');
      balanceRows.forEach(r => lines.push(`• ${r.name}: ${r.pct}% (${r.meta})`));
      lines.push('');
    }

    if (risks.length) {
      lines.push('--- Зоны внимания и риски ---');
      risks.forEach(r => lines.push(`⚠️ ${r.title}: ${r.desc}`));
      lines.push('');
    }

    if (engineData.correlations.length) {
      lines.push('--- Главные связи между сферами ---');
      engineData.correlations.slice(0, 6).forEach(c => {
        lines.push(`• ${c.title}: ${c.text}`);
        if (c.action) lines.push(`  → Действие: ${c.action}`);
      });
    }

    return lines.join('\n');
  },

  openReportModal() {
    if (!this.requirePro('Исполнительный отчёт')) return;
    this.ensureModals();
    const ta = document.getElementById('anp-report-text');
    if (ta) ta.value = this.buildExecutiveReportText();
    document.getElementById('anp-report-modal').classList.add('open');
  },

  copyReportText() {
    const ta = document.getElementById('anp-report-text');
    const txt = ta ? ta.value : this.buildExecutiveReportText();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => showToast('Отчёт скопирован в буфер обмена')).catch(() => showToast('Не удалось скопировать'));
    }
  },

  downloadReportTxt() {
    const txt = this.buildExecutiveReportText();
    const fileName = `life_tracker_report_${analysisPeriod}d.txt`;
    try {
      const blob = new Blob([txt], { type: 'text/plain;charset=utf-8;' });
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
      this.copyReportText();
    }
  },

  downloadFullCsv() {
    if (!this.requirePro('Сводный CSV по всем сферам')) return;
    const days = getLastNDays(analysisPeriod);
    const engineData = typeof LifeAnalysisEngine !== 'undefined'
      ? LifeAnalysisEngine.generateAllCorrelations(days)
      : { matrix: [] };

    const escCsv = v => {
      const s = String(v === undefined || v === null ? '' : v);
      return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };

    const lines = [
      ['Дата', 'Индекс %', 'Задачи %', 'Привычки %', 'Сон (ч)', 'Настроение', 'Энергия', 'Стресс', 'Спорт (мин)', 'Ккал еды', 'Вода (мл)', 'Расходы (₽)', 'Доходы (₽)'].join(';')
    ];
    engineData.matrix.forEach(r => {
      lines.push([
        escCsv(r.date),
        escCsv(r.score),
        escCsv(r.taskPct !== null ? r.taskPct : ''),
        escCsv(r.habitPct !== null ? r.habitPct : ''),
        escCsv(r.sleep ? String(r.sleep).replace('.', ',') : ''),
        escCsv(r.mood !== null ? r.mood : ''),
        escCsv(r.energy !== null ? r.energy : ''),
        escCsv(r.stress !== null ? r.stress : ''),
        escCsv(r.sportMins || ''),
        escCsv(r.nutKcal || ''),
        escCsv(r.water || ''),
        escCsv(r.expense || ''),
        escCsv(r.income || '')
      ].join(';'));
    });

    const csv = '\uFEFF' + lines.join('\r\n');
    const fileName = `life_tracker_matrix_${analysisPeriod}d.csv`;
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
      showToast('Не удалось скачать CSV');
    }
  },

  /* =========================================================
     ОБЩИЙ РЕНДЕР ВСЕХ PRO-БЛОКОВ ВО ВКЛАДКЕ АНАЛИЗ
     ========================================================= */
  renderProSections(days, prevDays, balanceRows) {
    if (!this.isProActive()) {
      return `
        <button type="button" class="anp-teaser" onclick="LifeAnalysisPro.requirePro('Анализ PRO (1500+ связей)')">
          <div>
            <div class="item-title" style="font-size:14px">🧠 Анализ PRO: 1500+ связей, Радар и Детектор рисков <span class="anp-pro-pill">PRO</span></div>
            <div class="item-sub">Горизонт 90/365д, Колесо баланса, профиль дней недели, рекорды и отчёт</div>
          </div>
          <span class="set-menu-arr">🔒</span>
        </button>
      `;
    }

    const engineData = typeof LifeAnalysisEngine !== 'undefined'
      ? LifeAnalysisEngine.generateAllCorrelations(days)
      : { correlations: [], matrix: [], norm: getHealthySleepNorm(state.settings && state.settings.age) };

    return `
      <div class="anp-top-actions">
        <button type="button" class="qdate-btn" onclick="LifeAnalysisPro.openReportModal()">📋 Исполнительный отчёт</button>
        <button type="button" class="qdate-btn" style="color:var(--mint);border-color:var(--mint)" onclick="LifeAnalysisPro.downloadFullCsv()">📥 Матрица CSV</button>
      </div>
      ${this.renderPeriodAndSummaryCard(days, prevDays)}
      ${this.renderRadarBalanceCard(balanceRows)}
      ${this.renderRisksCard(engineData.matrix, engineData.norm)}
      ${this.renderCorrelationsCard(engineData.correlations)}
      ${this.renderWeekdayProfileCard(engineData.matrix)}
      ${this.renderFinLifeCard(days)}
      ${this.renderHallOfFameCard()}
    `;
  },

  ensureModals() {
    if (document.getElementById('anp-report-modal')) return;
    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <div class="modal-bg" id="anp-report-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">📋 Исполнительный отчёт</div>
            <button type="button" class="del" onclick="document.getElementById('anp-report-modal').classList.remove('open')">×</button>
          </div>
          <div class="item-sub" style="margin-bottom:8px">Комплексная сводка по всем сферам, рискам и перекрёстным связям за ${analysisPeriod} дн.</div>
          <div class="field"><textarea id="anp-report-text" rows="11" readonly></textarea></div>
          <div class="row" style="margin-bottom:0">
            <button type="button" class="btn-blue" style="flex:1;margin-bottom:0" onclick="LifeAnalysisPro.copyReportText()">Скопировать</button>
            <button type="button" class="btn-ghost" style="flex:1;margin-bottom:0" onclick="LifeAnalysisPro.downloadReportTxt()">Скачать .txt</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
  }
};
