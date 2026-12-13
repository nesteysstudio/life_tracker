/* === СПОРТ PRO: ПРОГРАММЫ + ЖИВОЙ РЕЖИМ, ПРОГРЕСС/1ПМ/РЕКОРДЫ, ТОННАЖ ПО НЕДЕЛЯМ, CSV (ПАПКА premium/) === */

const LifeSportPro = {
  selectedProgressEx: '',
  draftProgramItems: [],
  progSearchHits: [],
  live: {
    active: false,
    programId: null,
    programTitle: '',
    steps: [],
    idx: 0,
    completedCount: 0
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
    if (!Array.isArray(state.workouts)) state.workouts = [];
    if (!Array.isArray(state.customExercises)) state.customExercises = [];
    if (!Array.isArray(state.sportPrograms)) {
      state.sportPrograms = [
        {
          id: 'prog_upper',
          title: 'Верх тела (дом / турник)',
          items: [
            { name: 'Отжимания от пола классические', group: 'chest', mode: 'reps', met: 8.0, durationMin: 3, sets: 3, reps: 15, weightKg: 0, distKm: 0, intensity: 'medium' },
            { name: 'Подтягивания на турнике (прямой хват)', group: 'back', mode: 'reps', met: 8.0, durationMin: 3, sets: 3, reps: 8, weightKg: 0, distKm: 0, intensity: 'medium' },
            { name: 'Планка классическая (на локтях)', group: 'core', mode: 'time', met: 3.8, durationMin: 1, sets: 1, reps: 1, weightKg: 0, distKm: 0, intensity: 'medium' }
          ]
        },
        {
          id: 'prog_cardio',
          title: 'Кардио и кор (25 мин)',
          items: [
            { name: 'Бег трусцой лёгкий (7–8 км/ч)', group: 'cardio', mode: 'time', met: 7.5, durationMin: 15, sets: 1, reps: 1, weightKg: 0, distKm: 2, intensity: 'medium' },
            { name: 'Скручивания на пресс (классические)', group: 'core', mode: 'reps', met: 4.5, durationMin: 3, sets: 3, reps: 20, weightKg: 0, distKm: 0, intensity: 'medium' },
            { name: 'Растяжка всего тела (Стретчинг)', group: 'mobility', mode: 'time', met: 2.5, durationMin: 7, sets: 1, reps: 1, weightKg: 0, distKm: 0, intensity: 'light' }
          ]
        }
      ];
    }
  },

  /* =========================================================
     1. ТОННАЖ И НАГРУЗКА ПО НЕДЕЛЯМ (ТЕКУЩАЯ VS ПРОШЛАЯ)
     ========================================================= */
  renderWeeklyLoadCard() {
    const all = state.workouts || [];
    const today = todayStr();

    const getRangeStats = (startOffset, endOffset) => {
      const set = new Set();
      for (let i = startOffset; i <= endOffset; i++) {
        set.add(shiftDateKey(today, i));
      }
      const list = all.filter(w => set.has(w.date));
      return {
        tonnage: Math.round(list.reduce((a, w) => a + Number(w.tonnage || 0), 0)),
        minutes: Math.round(list.reduce((a, w) => a + Number(w.durationMin || 0), 0)),
        kcal: Math.round(list.reduce((a, w) => a + Number(w.kcal || 0), 0)),
        count: list.length
      };
    };

    const cur = getRangeStats(-6, 0);
    const prev = getRangeStats(-13, -7);

    const fmtDiff = (a, b, suffix) => {
      if (!b && !a) return 'нет базы прош. нед.';
      if (!b) return `+${a}${suffix} к прош. нед.`;
      const pct = Math.round(((a - b) / b) * 100);
      return `${pct >= 0 ? '+' : ''}${pct}% к прош. нед. (${b}${suffix})`;
    };

    return `
      <div class="card">
        <div class="item-title" style="font-size:15px;margin-bottom:4px">📊 Нагрузка и тоннаж по неделям</div>
        <div class="item-sub" style="margin-bottom:6px">Последние 7 дней в сравнении с предыдущими 7 днями</div>
        <div class="sp-grid-3">
          <div class="sp-kpi-box">
            <div class="sp-kpi-lbl">Тоннаж 7д</div>
            <div class="sp-kpi-val mint">${cur.tonnage > 0 ? (cur.tonnage.toLocaleString('ru-RU') + ' кг') : '0 кг'}</div>
            <div class="sp-kpi-sub">${esc(fmtDiff(cur.tonnage, prev.tonnage, ' кг'))}</div>
          </div>
          <div class="sp-kpi-box">
            <div class="sp-kpi-lbl">Минуты 7д</div>
            <div class="sp-kpi-val blue">${cur.minutes} мин</div>
            <div class="sp-kpi-sub">${esc(fmtDiff(cur.minutes, prev.minutes, ' мин'))}</div>
          </div>
          <div class="sp-kpi-box">
            <div class="sp-kpi-lbl">Ккал 7д</div>
            <div class="sp-kpi-val amber">−${cur.kcal}</div>
            <div class="sp-kpi-sub">${esc(fmtDiff(cur.kcal, prev.kcal, ' ккал'))}</div>
          </div>
        </div>
      </div>
    `;
  },

  /* =========================================================
     2. ПРОГРЕСС ПО УПРАЖНЕНИЮ, 1ПМ И ЗАЛ РЕКОРДОВ (PR)
     ========================================================= */
  getTrackedExerciseNames() {
    const counts = new Map();
    (state.workouts || []).forEach(w => {
      if (!w || !w.name) return;
      counts.set(w.name, (counts.get(w.name) || 0) + 1);
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(x => x[0]);
  },

  setProgressExercise(name) {
    this.selectedProgressEx = name;
    if (typeof renderSportSphere === 'function') renderSportSphere();
  },

  calcEstimated1RM(weightKg, reps) {
    const w = Number(weightKg || 0);
    const r = Math.max(1, parseInt(reps, 10) || 1);
    if (w <= 0) return 0;
    if (r === 1) return Math.round(w);
    // Формула Эпли: w * (1 + r / 30)
    return Math.round(w * (1 + Math.min(r, 20) / 30));
  },

  renderProgressAndRecordsCard() {
    const names = this.getTrackedExerciseNames();
    const all = state.workouts || [];

    // Собираем Зал рекордов (PR) по всем упражнениям
    const prMap = new Map();
    all.forEach(w => {
      if (!w || !w.name) return;
      const cur = prMap.get(w.name) || { name: w.name, mode: w.mode, bestVal: 0, unit: '', best1rm: 0 };
      let val = 0;
      let unit = '';
      if (w.mode === 'weight') {
        val = Number(w.weightKg || 0);
        unit = 'кг';
        const e1rm = this.calcEstimated1RM(w.weightKg, w.reps);
        if (e1rm > cur.best1rm) cur.best1rm = e1rm;
      } else if (w.mode === 'reps') {
        val = Number(w.reps || 0);
        unit = 'повт.';
      } else {
        val = Number(w.durationMin || 0);
        unit = 'мин';
      }
      if (val > cur.bestVal) {
        cur.bestVal = val;
        cur.unit = unit;
      }
      prMap.set(w.name, cur);
    });

    const topPrs = Array.from(prMap.values())
      .filter(p => p.bestVal > 0)
      .slice(0, 6);

    if (!names.length) {
      return `
        <div class="card">
          <div class="item-title" style="font-size:15px;margin-bottom:4px">🏆 Прогресс, 1ПМ и рекорды</div>
          <div class="item-sub">Запишите пару тренировок — здесь появится динамика по выбранному упражнению, расчётный 1ПМ и ваши рекорды.</div>
        </div>
      `;
    }

    if (!this.selectedProgressEx || !names.includes(this.selectedProgressEx)) {
      this.selectedProgressEx = names[0];
    }

    const activeName = this.selectedProgressEx;
    const exLogs = all
      .filter(w => w.name === activeName)
      .slice()
      .sort((a, b) => (a.date || '').localeCompare(b.date || '') || a.id - b.id);

    const slice = exLogs.slice(-8);
    const getPointMetric = (w) => {
      if (w.mode === 'weight') return Number(w.weightKg || 0);
      if (w.mode === 'reps') return Number(w.reps || 0);
      return Number(w.durationMin || 0);
    };
    const metricUnit = slice[0]
      ? (slice[0].mode === 'weight' ? 'кг' : (slice[0].mode === 'reps' ? 'повт.' : 'мин'))
      : '';

    const pts = slice.map(w => ({
      val: getPointMetric(w),
      lbl: (w.date || '').slice(5, 10),
      e1rm: w.mode === 'weight' ? this.calcEstimated1RM(w.weightKg, w.reps) : 0
    }));

    const maxV = Math.max(...pts.map(p => p.val), 1);
    const minV = Math.min(...pts.map(p => p.val), 0);
    const span = Math.max(1, maxV - minV);
    const best1rmMax = Math.max(0, ...pts.map(p => p.e1rm));

    const chartHtml = pts.length >= 2 ? `
      <div class="sp-prog-chart">
        ${pts.map(p => {
          const hPct = Math.max(18, Math.round(((p.val - minV) / span) * 75 + 20));
          return `
            <div class="sp-pbar-col">
              <span class="sp-pbar-val">${p.val}</span>
              <div class="sp-pbar-fill" style="height:${hPct}%"></div>
              <span class="sp-pbar-lbl">${esc(p.lbl)}</span>
            </div>
          `;
        }).join('')}
      </div>
    ` : `<div class="item-sub" style="margin-top:8px">Нужно минимум 2 записи «${esc(activeName)}» для графика динамики.</div>`;

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:6px">
          <div>
            <div class="item-title" style="font-size:15px">🏆 Прогресс и рекорды</div>
            <div class="item-sub">${best1rmMax > 0 ? ('Расчётный 1ПМ: ~' + best1rmMax + ' кг') : ('Записей: ' + exLogs.length)}</div>
          </div>
        </div>

        <div class="field" style="margin-bottom:4px">
          <select onchange="LifeSportPro.setProgressExercise(this.value)">
            ${names.map(n => `<option value="${esc(n)}" ${n === activeName ? 'selected' : ''}>${esc(n)}</option>`).join('')}
          </select>
        </div>

        ${chartHtml}

        ${topPrs.length ? `
          <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border)">
            <div class="item-sub" style="margin-top:0;margin-bottom:6px;font-weight:700">Зал рекордов (PR)</div>
            ${topPrs.map(pr => `
              <div class="sp-pr-row">
                <span>${esc(pr.name)}${pr.best1rm > 0 ? (' <span class="item-sub">(1ПМ ~' + pr.best1rm + ' кг)</span>') : ''}</span>
                <span class="sp-pr-badge">${pr.bestVal} ${esc(pr.unit)}</span>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;
  },

  /* =========================================================
     3. ПРОГРАММЫ ТРЕНИРОВОК И «ЖИВОЙ РЕЖИМ»
     ========================================================= */
  openProgramsModal() {
    if (!this.requirePro('Программы тренировок')) return;
    if (typeof getLocalExerciseCatalog === 'function') getLocalExerciseCatalog();
    this.ensureModals();
    this.ensureState();
    this.draftProgramItems = [];
    this.progSearchHits = [];
    document.getElementById('sppr-title').value = '';
    document.getElementById('sppr-search').value = '';
    this.renderProgramBuilderState();
    document.getElementById('sp-programs-modal').classList.add('open');
  },

  searchProgramExercise() {
    const inp = document.getElementById('sppr-search');
    const box = document.getElementById('sppr-search-res');
    if (!inp || !box) return;
    const rawQ = inp.value.trim();
    const q = typeof normSportText === 'function' ? normSportText(rawQ) : rawQ.toLowerCase();
    if (q.length < 2) {
      box.style.display = 'none';
      this.progSearchHits = [];
      return;
    }

    const catalog = typeof getLocalExerciseCatalog === 'function' ? getLocalExerciseCatalog() : [];
    const words = q.split(/\s+/).filter(Boolean);
    const hits = [];
    for (let i = 0; i < catalog.length && hits.length < 10; i++) {
      const ex = catalog[i];
      const hay = ex._blob || String(ex.name || '').toLowerCase();
      if (words.every(w => hay.includes(w))) hits.push(ex);
    }
    this.progSearchHits = hits;
    box.style.display = 'block';
    box.innerHTML = hits.length ? hits.map((ex, idx) => `
      <div class="item" style="padding:6px 0;cursor:pointer" onclick="LifeSportPro.pickProgramExercise(${idx})">
        <div class="item-main">
          <div class="item-title" style="font-size:13px">${esc(ex.name)}</div>
          <div class="item-sub">${esc(SPORT_GROUP_MAP[ex.group] || 'Спорт')} • ${ex.mode === 'time' ? (ex.defVal + ' мин') : ((ex.defSets || 3) + '×' + ex.defVal)}</div>
        </div>
        <span style="color:var(--mint);font-weight:800;font-size:16px">+</span>
      </div>
    `).join('') : '<div class="item-sub" style="padding:6px 0">Ничего не найдено</div>';
  },

  pickProgramExercise(idx) {
    const ex = this.progSearchHits[idx];
    if (!ex) return;
    let durationMin = Number(ex.defVal) || 10;
    let sets = Number(ex.defSets) || 3;
    let reps = Number(ex.defVal) || 12;
    let weightKg = 0;

    if (ex.mode === 'time') {
      const mRaw = prompt(`Длительность «${ex.name}» (мин):`, String(durationMin));
      if (mRaw === null) return;
      durationMin = Math.max(0.5, parseFloat(mRaw.replace(',', '.')) || durationMin);
    } else if (ex.mode === 'reps') {
      const rRaw = prompt(`Повторений за подход («${ex.name}», ${sets} подх.):`, String(reps));
      if (rRaw === null) return;
      reps = Math.max(1, parseInt(rRaw, 10) || reps);
      durationMin = Number(Math.max(1, (sets * reps * 3.5) / 60 + sets * 0.4).toFixed(1));
    } else {
      const wRaw = prompt(`Рабочий вес, кг («${ex.name}», ${sets}×${reps}):`, '40');
      if (wRaw === null) return;
      weightKg = Math.max(0, parseFloat(wRaw.replace(',', '.')) || 0);
      durationMin = Number(Math.max(1.5, (sets * reps * 4.2) / 60 + sets * 0.7).toFixed(1));
    }

    this.draftProgramItems.push({
      name: ex.name,
      group: ex.group || 'fullbody',
      mode: ex.mode || 'time',
      met: Number(ex.met) || 5.5,
      durationMin,
      sets,
      reps,
      weightKg,
      distKm: 0,
      intensity: 'medium'
    });

    const inp = document.getElementById('sppr-search');
    const box = document.getElementById('sppr-search-res');
    if (inp) inp.value = '';
    if (box) box.style.display = 'none';
    this.renderProgramBuilderState();
  },

  removeDraftProgramItem(idx) {
    this.draftProgramItems.splice(idx, 1);
    this.renderProgramBuilderState();
  },

  renderProgramBuilderState() {
    const box = document.getElementById('sppr-ing-list');
    if (!box) return;
    box.innerHTML = this.draftProgramItems.length ? this.draftProgramItems.map((it, idx) => {
      const desc = it.mode === 'time'
        ? `${it.durationMin} мин`
        : (it.mode === 'weight' ? `${it.sets}×${it.reps} (${it.weightKg} кг)` : `${it.sets}×${it.reps}`);
      return `
        <div class="np-ing-row">
          <span><b>${esc(it.name)}</b> • ${esc(desc)}</span>
          <button type="button" class="del" onclick="LifeSportPro.removeDraftProgramItem(${idx})">×</button>
        </div>
      `;
    }).join('') : '<div class="item-sub" style="margin-bottom:8px">Добавьте 2–6 упражнений в программу, чтобы запускать её в «Живом режиме».</div>';
  },

  saveProgramFromModal() {
    this.ensureState();
    const title = document.getElementById('sppr-title').value.trim().slice(0, 40);
    if (!title) return showToast('Введите название программы');
    if (!this.draftProgramItems.length) return showToast('Добавьте хотя бы одно упражнение');

    state.sportPrograms.unshift({
      id: 'prog_' + Date.now(),
      title,
      items: this.draftProgramItems.slice()
    });
    document.getElementById('sp-programs-modal').classList.remove('open');
    haptic('success');
    saveAndRender();
    showToast(`Программа «${title}» создана`);
  },

  deleteProgram(progId) {
    this.ensureState();
    state.sportPrograms = (state.sportPrograms || []).filter(p => p.id !== progId);
    haptic('light');
    saveAndRender();
    showToast('Программа удалена');
  },

  startLiveProgram(progId) {
    if (!this.requirePro('Живой режим тренировки')) return;
    this.ensureState();
    const prog = (state.sportPrograms || []).find(p => p.id === progId);
    if (!prog || !Array.isArray(prog.items) || !prog.items.length) {
      return showToast('В программе нет упражнений');
    }

    this.live = {
      active: true,
      programId: prog.id,
      programTitle: prog.title,
      steps: prog.items.slice(),
      idx: 0,
      completedCount: 0
    };
    haptic('success');
    if (typeof renderSportSphere === 'function') renderSportSphere();
    showToast(`▶ Старт: ${prog.title}`);
  },

  completeLiveStep() {
    if (!this.live.active) return;
    const step = this.live.steps[this.live.idx];
    if (step) {
      const calc = typeof calcExerciseMetrics === 'function'
        ? calcExerciseMetrics(step, {
            minutes: step.durationMin,
            sets: step.sets,
            reps: step.reps,
            weightKg: step.weightKg,
            distKm: step.distKm,
            intensity: step.intensity || 'medium'
          })
        : { kcal: 50, durationMin: step.durationMin || 10, sets: step.sets || 1, reps: step.reps || 1, weightKg: step.weightKg || 0, tonnage: 0, distKm: 0 };

      if (!Array.isArray(state.workouts)) state.workouts = [];
      state.workouts.unshift({
        id: Date.now() + Math.floor(Math.random() * 1000),
        date: selectedDate || todayStr(),
        name: step.name,
        group: step.group || 'fullbody',
        mode: step.mode || 'time',
        met: step.met || 5.5,
        durationMin: calc.durationMin,
        sets: calc.sets,
        reps: calc.reps,
        weightKg: calc.weightKg,
        tonnage: calc.tonnage,
        distKm: calc.distKm,
        kcal: calc.kcal,
        intensity: step.intensity || 'medium',
        isPr: false,
        note: 'программа: ' + this.live.programTitle
      });
      this.live.completedCount++;
      if (typeof startRestTimer === 'function' && this.live.idx < this.live.steps.length - 1) {
        startRestTimer(60);
      }
    }

    this.live.idx++;
    if (this.live.idx >= this.live.steps.length) {
      const doneCnt = this.live.completedCount;
      const title = this.live.programTitle;
      this.cancelLiveProgram(false);
      haptic('success');
      saveAndRender();
      showToast(`🎉 Тренировка «${title}» завершена! Записано: ${doneCnt} упр.`);
      return;
    }

    haptic('success');
    saveAndRender();
  },

  skipLiveStep() {
    if (!this.live.active) return;
    this.live.idx++;
    if (this.live.idx >= this.live.steps.length) {
      this.cancelLiveProgram(true);
      return;
    }
    haptic('light');
    if (typeof renderSportSphere === 'function') renderSportSphere();
  },

  cancelLiveProgram(showMsg) {
    this.live = { active: false, programId: null, programTitle: '', steps: [], idx: 0, completedCount: 0 };
    if (typeof renderSportSphere === 'function') renderSportSphere();
    if (showMsg && typeof showToast === 'function') showToast('Живой режим завершён');
  },

  renderLiveBannerHtml() {
    if (!this.live.active) return '';
    const step = this.live.steps[this.live.idx];
    if (!step) return '';
    const total = this.live.steps.length;
    const desc = step.mode === 'time'
      ? `${step.durationMin} мин`
      : (step.mode === 'weight' ? `${step.sets}×${step.reps} • ${step.weightKg} кг` : `${step.sets}×${step.reps} повт.`);

    return `
      <div class="sp-live-banner">
        <div class="home-sec-head" style="margin-bottom:2px">
          <div>
            <div class="item-sub" style="margin:0;color:var(--mint);font-weight:700">▶ ЖИВОЙ РЕЖИМ • ${esc(this.live.programTitle)}</div>
            <div class="item-title" style="font-size:15px">Шаг ${this.live.idx + 1} из ${total}</div>
          </div>
          <button type="button" class="del" onclick="LifeSportPro.cancelLiveProgram(true)">×</button>
        </div>
        <div class="sp-live-dots">
          ${this.live.steps.map((_, i) => `<div class="sp-live-dot ${i < this.live.idx ? 'done' : (i === this.live.idx ? 'cur' : '')}"></div>`).join('')}
        </div>
        <div class="sp-live-step">
          <div class="item-title" style="font-size:15px">${esc(step.name)}</div>
          <div class="item-sub" style="margin-top:2px">${esc(desc)}</div>
        </div>
        <div class="row" style="margin-bottom:0">
          <button type="button" class="btn-ghost" style="flex:1;margin-bottom:0" onclick="LifeSportPro.skipLiveStep()">Пропустить</button>
          <button type="button" class="btn-blue" style="flex:2;margin-bottom:0" onclick="LifeSportPro.completeLiveStep()">✓ Выполнено (отдых 60с)</button>
        </div>
      </div>
    `;
  },

  renderProgramsCard() {
    this.ensureState();
    const progs = state.sportPrograms || [];
    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:6px">
          <div>
            <div class="item-title" style="font-size:15px">📋 Программы тренировок</div>
            <div class="item-sub">Пошаговый «Живой режим» с таймером отдыха</div>
          </div>
          <button type="button" class="link-btn" onclick="LifeSportPro.openProgramsModal()">+ Программа</button>
        </div>
        ${progs.length ? progs.map(p => `
          <div class="sp-prog-card">
            <div class="item" style="padding:0;border:none">
              <div class="item-main">
                <div class="item-title" style="font-size:14px">${esc(p.title)}</div>
                <div class="item-sub">${(p.items || []).length} упр.: ${esc((p.items || []).slice(0, 3).map(x => x.name.split(' (')[0]).join(', '))}${(p.items || []).length > 3 ? '...' : ''}</div>
              </div>
              <div style="display:flex;align-items:center;gap:6px">
                <button type="button" class="qdate-btn active" onclick="LifeSportPro.startLiveProgram('${this.escJs(p.id)}')">▶ Старт</button>
                <button type="button" class="del" onclick="LifeSportPro.deleteProgram('${this.escJs(p.id)}')">×</button>
              </div>
            </div>
          </div>
        `).join('') : '<div class="item-sub">Создайте программу тренировок — например «День ног» или «Утренняя база».</div>'}
      </div>
    `;
  },

  /* =========================================================
     4. ЭКСПОРТ ДНЕВНИКА ТРЕНИРОВОК В CSV
     ========================================================= */
  openExportModal() {
    if (!this.requirePro('Экспорт тренировок в CSV')) return;
    this.ensureModals();
    document.getElementById('sp-export-modal').classList.add('open');
  },

  buildCsv(scope) {
    const keysSet = scope === '30d' ? new Set(getLastNDays(30)) : null;
    const rows = (state.workouts || [])
      .filter(w => !keysSet || keysSet.has(w.date))
      .slice()
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || b.id - a.id);

    const escCsv = v => {
      const s = String(v === undefined || v === null ? '' : v);
      return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };

    const lines = [['Дата', 'Упражнение', 'Группа', 'Минуты', 'Подходы', 'Повторы', 'Вес (кг)', 'Тоннаж (кг)', 'Дист. (км)', 'Ккал', 'Заметка'].join(';')];
    rows.forEach(w => {
      lines.push([
        escCsv(w.date || ''),
        escCsv(w.name || ''),
        escCsv(SPORT_GROUP_MAP[w.group] || w.group || ''),
        escCsv(String(w.durationMin || 0).replace('.', ',')),
        escCsv(w.sets || ''),
        escCsv(w.reps || ''),
        escCsv(w.weightKg ? String(w.weightKg).replace('.', ',') : ''),
        escCsv(w.tonnage || ''),
        escCsv(w.distKm ? String(w.distKm).replace('.', ',') : ''),
        escCsv(Math.round(w.kcal || 0)),
        escCsv(w.note || '')
      ].join(';'));
    });

    return '\uFEFF' + lines.join('\r\n');
  },

  downloadCsv(scope) {
    const csv = this.buildCsv(scope);
    const fileName = `life_tracker_sport_${scope}.csv`;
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
     ОБЩИЙ РЕНДЕР ВСЕХ PRO-БЛОКОВ В СФЕРЕ СПОРТ
     ========================================================= */
  renderProSections() {
    this.ensureState();
    if (!this.isProActive()) {
      return `
        <button type="button" class="sp-teaser" onclick="LifeSportPro.requirePro('Спорт PRO')">
          <div>
            <div class="item-title" style="font-size:14px">🏋️ Спорт PRO: программы, 1ПМ, рекорды и тоннаж <span class="sp-pro-pill">PRO</span></div>
            <div class="item-sub">Живой режим тренировки, график прогресса по упражнению, сравнение недель и CSV</div>
          </div>
          <span class="set-menu-arr">🔒</span>
        </button>
      `;
    }

    return `
      ${this.renderLiveBannerHtml()}
      <div class="sp-pro-actions">
        <button type="button" class="qdate-btn" onclick="LifeSportPro.openProgramsModal()">📋 Программы</button>
        <button type="button" class="qdate-btn" onclick="LifeSportPro.setProgressExercise(LifeSportPro.getTrackedExerciseNames()[0] || '')">🏆 1ПМ и PR</button>
        <button type="button" class="qdate-btn" style="color:var(--mint);border-color:var(--mint)" onclick="LifeSportPro.openExportModal()">📥 CSV</button>
      </div>
      ${this.renderWeeklyLoadCard()}
      ${this.renderProgramsCard()}
      ${this.renderProgressAndRecordsCard()}
    `;
  },

  /* =========================================================
     ДИНАМИЧЕСКИЕ МОДАЛКИ PRO
     ========================================================= */
  ensureModals() {
    if (document.getElementById('sp-programs-modal')) return;
    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <!-- Конструктор программ тренировок -->
      <div class="modal-bg" id="sp-programs-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">📋 Новая программа тренировок</div>
            <button type="button" class="del" onclick="document.getElementById('sp-programs-modal').classList.remove('open')">×</button>
          </div>
          <div class="field">
            <label class="field-lbl" for="sppr-title">Название программы</label>
            <input id="sppr-title" type="text" placeholder="Напр. День ног, Верх тела, Вечерняя заминка">
          </div>
          <div class="field" style="margin-bottom:6px">
            <label class="field-lbl" for="sppr-search">Добавить упражнение из базы</label>
            <input id="sppr-search" type="text" placeholder="Поиск: приседания, жим, планка, бег..." oninput="LifeSportPro.searchProgramExercise()">
          </div>
          <div id="sppr-search-res" class="sp-rec-hit" style="display:none"></div>
          <div id="sppr-ing-list"></div>
          <button type="button" class="btn-blue" onclick="LifeSportPro.saveProgramFromModal()">Сохранить программу</button>
        </div>
      </div>

      <!-- Экспорт CSV -->
      <div class="modal-bg" id="sp-export-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">📥 Экспорт дневника тренировок (CSV)</div>
            <button type="button" class="del" onclick="document.getElementById('sp-export-modal').classList.remove('open')">×</button>
          </div>
          <div class="item-sub" style="margin-bottom:12px">Таблица UTF-8 с разделителем «;» для Excel и Google Таблиц.</div>

          <div class="card" style="margin-bottom:10px">
            <div class="item-title" style="font-size:14px;margin-bottom:8px">Последние 30 дней</div>
            <div class="row" style="margin-bottom:0">
              <button type="button" class="btn-blue" style="flex:1;margin-bottom:0" onclick="LifeSportPro.downloadCsv('30d')">Скачать .csv</button>
              <button type="button" class="btn-ghost" style="flex:1;margin-bottom:0" onclick="LifeSportPro.copyCsv('30d')">Скопировать</button>
            </div>
          </div>

          <div class="card" style="margin-bottom:0">
            <div class="item-title" style="font-size:14px;margin-bottom:8px">Вся история тренировок</div>
            <div class="row" style="margin-bottom:0">
              <button type="button" class="btn-blue" style="flex:1;margin-bottom:0" onclick="LifeSportPro.downloadCsv('all')">Скачать .csv</button>
              <button type="button" class="btn-ghost" style="flex:1;margin-bottom:0" onclick="LifeSportPro.copyCsv('all')">Скопировать</button>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
  }
};
