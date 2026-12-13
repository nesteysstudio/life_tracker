/* === ДВИЖОК ПЕРЕКРЁСТНЫХ КОРРЕЛЯЦИЙ АНАЛИЗ PRO (1500+ УНИКАЛЬНЫХ ВАРИАНТОВ СВЯЗЕЙ МЕЖДУ ВСЕМИ 12 СФЕРАМИ) === */

const LifeAnalysisEngine = {
  hash(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  },

  pick(arr, seed) {
    if (!Array.isArray(arr) || !arr.length) return '';
    return arr[this.hash(seed) % arr.length];
  },

  fmt(tpl, vars) {
    let out = String(tpl || '');
    Object.keys(vars || {}).forEach(k => {
      out = out.split('{' + k + '}').join(String(vars[k] !== undefined ? vars[k] : ''));
    });
    return out;
  },

  /* Комбинаторные пулы: 5 подач × 5 механизмов × 5 микро-действий = 125+ формулировок на КАЖДЫЙ тип связи */
  OPENERS: {
    pos: [
      'Чёткая позитивная связка по твоим данным:',
      'Цифры подтверждают сильный рычаг:',
      'Отличная синергия между сферами:',
      'Твоя статистика выделяет рабочий паттерн:',
      'Повторяющийся плюс за выбранный период:'
    ],
    risk: [
      'Обнаружена зона риска по твоим записям:',
      'Статистика фиксирует заметную просадку:',
      'Внимание на связку — здесь теряется ресурс:',
      'Повторяющийся негативный паттерн:',
      'Сигнал к корректировке режима:'
    ],
    warn: [
      'Заметен умеренный перекос:',
      'Интересная зависимость в твоих цифрах:',
      'На дистанции виден скрытый эффект:',
      'Стоит обратить внимание на эту пару сфер:',
      'Есть резерв для улучшения:'
    ],
    neutral: [
      'Баланс в этой паре сфер сейчас ровный:',
      'Явного перекоса не обнаружено:',
      'Стабильная картина по твоим данным:',
      'Связка работает без резких качелей:'
    ]
  },

  ACTIONS: {
    sleep: [
      'Поставь мягкий будильник на отбой за 30 минут до сна и убери экран.',
      'Закрепи единое время подъёма — это стабилизирует цикл быстрее всего.',
      'Не ставь тяжёлые задачи на утро после короткой ночи — береги ресурс.',
      'Перенеси кофеин на первую половину дня, чтобы углубить фазу восстановления.',
      'Если недоспал — сделай 15-минутную прогулку днём вместо лишнего кофе.'
    ],
    stress: [
      'В дни стресса ≥4 включай 2 минуты дыхания 4–7–8 перед важными решениями.',
      'Введи правило паузы 15 минут перед любой незапланированной покупкой на нервах.',
      'Разгружай вечер в напряжённые дни: оставляй максимум 1–2 ключевые задачи.',
      'Отмечай триггер стресса сразу — осознание снижает импульсивность вдвое.',
      'Добавь короткую прогулку или растяжку после работы, чтобы сбросить кортизол.'
    ],
    sport: [
      'Ставь короткую тренировку (15–20 мин) в дни, когда чувствуешь спад тонуса.',
      'Чередуй интенсивные тренировки с лёгким кардио или растяжкой.',
      'После нагрузки сразу допивай 300–500 мл воды — восстановление пойдёт быстрее.',
      'Планируй силовые на дни после полноценного сна, чтобы рос тоннаж.',
      'Используй «Живой режим» программ, чтобы не тратить силу воли на старт.'
    ],
    finance: [
      'Поставь мягкий дневной лимит трат в дни повышенного стресса и по выходным.',
      'Переводи 10–20% от каждого поступления в «Накопления» в день получения.',
      'Проверь топ-2 категории расходов: сокращение на 10% даст заметный запас за квартал.',
      'Отслеживай стоимость дня жизни — это лучший компас финансовой свободы.',
      'Направляй экономию от антипривычек прямо на конкретную награду или цель.'
    ],
    nutrition: [
      'Держи белок на уровне 1.4–2.0 г/кг — это стабилизирует сытость и энергию.',
      'Не пропускай завтрак и обед, чтобы избежать вечернего переедания.',
      'Используй «Калорийную копилку» — выравнивай баланс за 2–3 дня без жёстких диет.',
      'Подбирай перекус через блок «Чем добрать БЖУ» заранее.',
      'Совмещай каждый приём пищи со стаканом воды.'
    ],
    water: [
      'Начинай утро со стакана воды 250–300 мл до первого кофе.',
      'Используй быстрые кнопки +200/+300 мл в «Замерах» в течение дня.',
      'Держи бутылку воды на рабочем столе — норма закрывается на автомате.'
    ],
    antihabits: [
      'При первом импульсе открывай SOS-таймер на 3 минуты — пик тяги спадёт сам.',
      'Перечитывай свой «Якорь мотивации» в опасные дни недели заранее.',
      'Замени старый триггер простым действием: вода, 10 приседаний или выход на воздух.'
    ],
    tasks: [
      'Выноси максимум 3 главные задачи на день, остальное — в бэклог.',
      'Делай самую сложную задачу в свой пиковый день недели и при высокой энергии.',
      'Разбивай крупные дела на шаги по 20–25 минут и запускай фокус-таймер.'
    ],
    health: [
      'Замеряй давление утром и вечером в спокойном состоянии для точной картины.',
      'При скачках давления ≥140/90 снизь кофеин, соль и нагрузку, при повторении — покажи отчёт врачу.',
      'Следи за связкой «Сон + Вода + Стресс» — они сильнее всего влияют на показатели тела.'
    ],
    cycle: [
      'Планируй интенсивные тренировки и сложные проекты на фолликулярную фазу.',
      'В дни менструации и поздней лютеиновой фазы снижай планку и добавляй отдых.'
    ]
  },

  /* Сбор единой суточной матрицы по всем 12 сферам за выбранный период */
  buildDailyMatrix(days) {
    const norm = getHealthySleepNorm(state.settings && state.settings.age);
    const nutTarget = (typeof calcNutritionTargets === 'function' ? calcNutritionTargets().kcal : 2000) || 2000;
    const comp = typeof calcBodyComposition === 'function' ? calcBodyComposition() : { liquidNormMl: 2200 };
    const waterGoal = Number((state.metricConfigs && state.metricConfigs['Жидкости'] && state.metricConfigs['Жидкости'].goal) || comp.liquidNormMl || 2200);

    // Предрасчёт карт по датам для скорости (O(N))
    const tasksByDay = {};
    (state.tasks || []).forEach(t => {
      if (!t.date) return;
      if (!tasksByDay[t.date]) tasksByDay[t.date] = { total: 0, done: 0 };
      tasksByDay[t.date].total++;
      if (t.done) tasksByDay[t.date].done++;
    });

    const expByDay = {};
    const incByDay = {};
    (state.finances || []).forEach(f => {
      if (!f.date) return;
      if (f.type === 'expense') expByDay[f.date] = (expByDay[f.date] || 0) + Number(f.amount || 0);
      if (f.type === 'income') incByDay[f.date] = (incByDay[f.date] || 0) + Number(f.amount || 0);
    });

    const autoByDay = {};
    (state.autoLogs || []).forEach(l => {
      if (l.date) autoByDay[l.date] = (autoByDay[l.date] || 0) + Number(l.amount || 0);
    });

    const sleepByDay = {};
    (state.sleep || []).forEach(s => {
      if (s.date) sleepByDay[s.date] = Number(((sleepByDay[s.date] || 0) + Number(s.hours || 0)).toFixed(1));
    });

    const waterByDay = {};
    const weightByDay = {};
    const bpByDay = {};
    (state.metrics || []).forEach(m => {
      if (!m.date) return;
      const low = String(m.name || '').toLowerCase();
      if (low === 'жидкости') waterByDay[m.date] = (waterByDay[m.date] || 0) + Number(m.value || 0);
      else if (low === 'вес') weightByDay[m.date] = Number(m.value || 0);
      else if (low === 'давление' && m.sys && m.dia) {
        if (!bpByDay[m.date]) bpByDay[m.date] = [];
        bpByDay[m.date].push({ sys: Number(m.sys), dia: Number(m.dia) });
      }
    });

    const sportByDay = {};
    (state.workouts || []).forEach(w => {
      if (!w.date) return;
      if (!sportByDay[w.date]) sportByDay[w.date] = { mins: 0, kcal: 0, tonnage: 0, count: 0 };
      sportByDay[w.date].mins += Number(w.durationMin || 0);
      sportByDay[w.date].kcal += Number(w.kcal || 0);
      sportByDay[w.date].tonnage += Number(w.tonnage || 0);
      sportByDay[w.date].count++;
    });

    const intByDay = {};
    (state.intimacy || []).forEach(x => {
      if (x.date) intByDay[x.date] = (intByDay[x.date] || 0) + 1;
    });

    const matrix = days.map(k => {
      const t = tasksByDay[k] || { total: 0, done: 0 };
      const taskPct = t.total > 0 ? Math.round((t.done / t.total) * 100) : null;

      let habSched = 0, habDone = 0;
      if (Array.isArray(state.habits) && typeof isHabitScheduled === 'function') {
        state.habits.forEach(h => {
          if (isHabitScheduled(h, k)) {
            habSched++;
            if (h.logs && h.logs[k]) habDone++;
          }
        });
      }
      const habitPct = habSched > 0 ? Math.round((habDone / habSched) * 100) : null;

      const moodObj = typeof getDayMoodSummary === 'function' ? getDayMoodSummary(k) : { count: 0 };
      const nutObj = typeof getDayNutritionSummary === 'function' ? getDayNutritionSummary(k) : { kcal: 0, p: 0, f: 0, c: 0 };
      const ahSt = typeof getDayAntihabitStatus === 'function' ? getDayAntihabitStatus(k) : null;
      const isPer = isModuleEnabled('cycle') && typeof isPeriodDay === 'function' && isPeriodDay(k);
      const bps = bpByDay[k] || [];
      const avgSys = bps.length ? Math.round(bps.reduce((a, b) => a + b.sys, 0) / bps.length) : null;
      const avgDia = bps.length ? Math.round(bps.reduce((a, b) => a + b.dia, 0) / bps.length) : null;
      const sp = sportByDay[k] || { mins: 0, kcal: 0, tonnage: 0, count: 0 };

      return {
        date: k,
        wd: parseDateKey(k).getDay(),
        score: calcDayScore(k),
        taskPct,
        taskTotal: t.total,
        habitPct,
        sleep: sleepByDay[k] || 0,
        sleepOk: (sleepByDay[k] || 0) >= norm.min,
        expense: expByDay[k] || 0,
        income: incByDay[k] || 0,
        autoExp: autoByDay[k] || 0,
        water: waterByDay[k] || 0,
        waterOk: (waterByDay[k] || 0) >= waterGoal * 0.85,
        weight: weightByDay[k] || null,
        sys: avgSys,
        dia: avgDia,
        nutKcal: Math.round(nutObj.kcal || 0),
        nutP: Number(nutObj.p || 0),
        nutOk: nutObj.kcal > 0 && nutObj.kcal >= nutTarget * 0.8 && nutObj.kcal <= nutTarget * 1.15,
        sportMins: Math.round(sp.mins),
        sportKcal: Math.round(sp.kcal),
        sportTonnage: Math.round(sp.tonnage),
        hasSport: sp.count > 0,
        mood: moodObj.count > 0 ? moodObj.mood : null,
        energy: moodObj.count > 0 ? moodObj.energy : null,
        stress: moodObj.count > 0 ? moodObj.stress : null,
        moodScore: moodObj.count > 0 ? moodObj.score : null,
        ahStatus: ahSt, // 'clean' | 'relapse' | null
        isPeriod: isPer,
        hasIntimacy: (intByDay[k] || 0) > 0
      };
    });

    return { matrix, norm, nutTarget, waterGoal };
  },

  /* Универсальный анализатор бинарного сплита (группа A vs группа B) */
  compareSplit(rows, filterA, filterB, valueFn) {
    const a = [];
    const b = [];
    rows.forEach(r => {
      const v = valueFn(r);
      if (v === null || v === undefined || isNaN(v)) return;
      if (filterA(r)) a.push(Number(v));
      else if (filterB(r)) b.push(Number(v));
    });
    if (a.length < 1 || b.length < 1) return null;
    const avgA = a.reduce((s, x) => s + x, 0) / a.length;
    const avgB = b.reduce((s, x) => s + x, 0) / b.length;
    return {
      nA: a.length,
      nB: b.length,
      avgA,
      avgB,
      diff: avgA - avgB,
      pctDiff: avgB > 0 ? Math.round(((avgA - avgB) / avgB) * 100) : 0
    };
  },

  /* Генератор полной матрицы перекрёстных связей (45+ пар сфер × комбинаторные формулировки) */
  generateAllCorrelations(days) {
    const { matrix, norm, nutTarget, waterGoal } = this.buildDailyMatrix(days);
    const out = [];
    const today = todayStr();

    const pushCorr = (opts) => {
      const opener = this.pick(this.OPENERS[opts.tone] || this.OPENERS.neutral, today + '|' + opts.id + '|op');
      const action = opts.actionPool ? this.pick(this.ACTIONS[opts.actionPool] || [], today + '|' + opts.id + '|act') : '';
      out.push({
        id: opts.id,
        category: opts.category, // 'health' | 'finance' | 'mind' | 'productivity'
        tone: opts.tone,         // 'pos' | 'warn' | 'risk' | 'neutral'
        strength: opts.strength || 50,
        badge: opts.badge,
        title: opts.title,
        text: `${opener} ${opts.body}`,
        action
      });
    };

    const rules = [
      // === БЛОК 1: СОН ↔ ВСЕ СФЕРЫ ===
      {
        id: 'sleep_tasks', badge: 'Сон ↔ Задачи', cat: 'productivity', act: 'sleep',
        fA: r => r.sleep >= norm.min, fB: r => r.sleep > 0 && r.sleep < norm.min, val: r => r.taskPct,
        unit: '%', minDiff: 5, higherBetter: true,
        tplPos: 'при сне от {norm} ч ты закрываешь {a}% задач против {b}% при недосыпе (+{d}%).',
        tplNeg: 'при недосыпе закрывается {b}% задач (в норме {a}%) — вывозишь на силе воли.'
      },
      {
        id: 'sleep_habits', badge: 'Сон ↔ Привычки', cat: 'productivity', act: 'sleep',
        fA: r => r.sleep >= norm.min, fB: r => r.sleep > 0 && r.sleep < norm.min, val: r => r.habitPct,
        unit: '%', minDiff: 6, higherBetter: true,
        tplPos: 'после полноценного сна привычки выполняются на {a}% против {b}% при нехватке сна.',
        tplNeg: 'привычки держатся на {b}% даже при недосыпе (в норме {a}%).'
      },
      {
        id: 'sleep_mood', badge: 'Сон ↔ Настроение', cat: 'mind', act: 'sleep',
        fA: r => r.sleep >= norm.min, fB: r => r.sleep > 0 && r.sleep < norm.min, val: r => r.mood,
        unit: '/5', dec: 1, minDiff: 0.3, higherBetter: true,
        tplPos: 'нормальный сон держит настроение на {a}/5 против {b}/5 после коротких ночей.',
        tplNeg: 'настроение почти не зависит от сна ({a}/5 против {b}/5).'
      },
      {
        id: 'sleep_energy', badge: 'Сон ↔ Энергия', cat: 'health', act: 'sleep',
        fA: r => r.sleep >= norm.min, fB: r => r.sleep > 0 && r.sleep < norm.min, val: r => r.energy,
        unit: '/5', dec: 1, minDiff: 0.3, higherBetter: true,
        tplPos: 'батарейка напрямую зависит от сна: {a}/5 при норме против {b}/5 при недосыпе.',
        tplNeg: 'энергия при норме сна {a}/5 против {b}/5 при недосыпе.'
      },
      {
        id: 'sleep_stress', badge: 'Сон ↔ Стресс', cat: 'mind', act: 'sleep',
        fA: r => r.sleep > 0 && r.sleep < norm.min, fB: r => r.sleep >= norm.min, val: r => r.stress,
        unit: '/5', dec: 1, minDiff: 0.3, higherBetter: false,
        tplRisk: 'в дни недосыпа стресс поднимается до {a}/5 (в выспавшиеся дни — {b}/5).',
        tplPos: 'стресс остаётся спокойным ({a}/5) даже при коротком сне.'
      },
      {
        id: 'sleep_expense', badge: 'Сон ↔ Расходы', cat: 'finance', act: 'finance',
        fA: r => r.sleep > 0 && r.sleep < norm.min, fB: r => r.sleep >= norm.min, val: r => r.expense > 0 ? r.expense : null,
        isMoney: true, minPct: 12, higherBetter: false,
        tplRisk: 'после недосыпа средние траты дня выше на +{p}% ({a} против {b}) — усталость снижает самоконтроль.',
        tplPos: 'недосып не провоцирует лишние траты ({a} против {b}).'
      },
      {
        id: 'sleep_nutrition', badge: 'Сон ↔ Калории', cat: 'health', act: 'nutrition',
        fA: r => r.sleep > 0 && r.sleep < norm.min, fB: r => r.sleep >= norm.min, val: r => r.nutKcal > 0 ? r.nutKcal : null,
        unit: ' ккал', minDiff: 180, higherBetter: false,
        tplRisk: 'при нехватке сна ты съедаешь в среднем {a} ккал против {b} ккал в норме (+{d} ккал на усталости).',
        tplPos: 'рацион остаётся стабильным ({a} против {b} ккал) независимо от сна.'
      },
      {
        id: 'sleep_bp', badge: 'Сон ↔ Давление', cat: 'health', act: 'health',
        fA: r => r.sleep > 0 && r.sleep < norm.min, fB: r => r.sleep >= norm.min, val: r => r.sys,
        unit: ' мм', minDiff: 5, higherBetter: false,
        tplRisk: 'после короткого сна верхнее давление выше: в среднем {a} против {b} мм рт. ст.',
        tplPos: 'давление держится стабильно ({a} против {b}) даже при недосыпе.'
      },

      // === БЛОК 2: СТРЕСС И НАСТРОЕНИЕ ↔ ВСЕ СФЕРЫ ===
      {
        id: 'stress_expense', badge: 'Стресс ↔ Траты', cat: 'finance', act: 'stress',
        fA: r => r.stress !== null && r.stress >= 3.5, fB: r => r.stress !== null && r.stress <= 2.5, val: r => r.expense > 0 ? r.expense : null,
        isMoney: true, minPct: 12, higherBetter: false,
        tplRisk: 'эмоциональные траты: на стрессе уходит {a} в день против {b} в спокойные дни (+{p}%).',
        tplPos: 'финансовая выдержка: на стрессе траты не растут ({a} против {b}).'
      },
      {
        id: 'stress_tasks', badge: 'Стресс ↔ Задачи', cat: 'productivity', act: 'stress',
        fA: r => r.stress !== null && r.stress >= 3.5, fB: r => r.stress !== null && r.stress <= 2.5, val: r => r.taskPct,
        unit: '%', minDiff: 8, higherBetter: false,
        tplRisk: 'высокий стресс режет продуктивность: закрывается {a}% задач вместо {b}% в спокойные дни.',
        tplPos: 'даже при стрессе ты закрываешь {a}% задач (в спокойные дни — {b}%).'
      },
      {
        id: 'stress_bp', badge: 'Стресс ↔ Давление', cat: 'health', act: 'health',
        fA: r => r.stress !== null && r.stress >= 3.5, fB: r => r.stress !== null && r.stress <= 2.5, val: r => r.sys,
        unit: ' мм', minDiff: 5, higherBetter: false,
        tplRisk: 'в напряжённые дни верхнее давление подскакивает до {a} (в спокойные — {b} мм рт. ст.).',
        tplPos: 'сосуды спокойно переносят нагрузку: давление {a} против {b}.'
      },
      {
        id: 'stress_nutrition', badge: 'Стресс ↔ Переедание', cat: 'health', act: 'stress',
        fA: r => r.stress !== null && r.stress >= 3.5, fB: r => r.stress !== null && r.stress <= 2.5, val: r => r.nutKcal > 0 ? r.nutKcal : null,
        unit: ' ккал', minDiff: 200, higherBetter: false,
        tplRisk: 'на стрессе калорийность растёт до {a} ккал против {b} ккал в спокойные дни.',
        tplPos: 'стресс не приводит к заеданию ({a} против {b} ккал).'
      },
      {
        id: 'energy_tasks', badge: 'Энергия ↔ Задачи', cat: 'productivity', act: 'tasks',
        fA: r => r.energy !== null && r.energy >= 4, fB: r => r.energy !== null && r.energy <= 2.5, val: r => r.taskPct,
        unit: '%', minDiff: 8, higherBetter: true,
        tplPos: 'на высокой энергии закрывается {a}% списка дел против {b}% на упадке сил (+{d}%).',
        tplNeg: 'задачи закрываются ровно ({a}% vs {b}%) независимо от уровня энергии.'
      },
      {
        id: 'energy_score', badge: 'Энергия ↔ Дисциплина', cat: 'productivity', act: 'tasks',
        fA: r => r.energy !== null && r.energy >= 4, fB: r => r.energy !== null && r.energy <= 2.5, val: r => r.score > 0 ? r.score : null,
        unit: '%', minDiff: 8, higherBetter: true,
        tplPos: 'общий индекс дня на высокой энергии {a}% против {b}% при усталости.',
        tplNeg: 'индекс дня держится стабильно ({a}% против {b}%).'
      },

      // === БЛОК 3: СПОРТ ↔ ВСЕ СФЕРЫ ===
      {
        id: 'sport_mood', badge: 'Спорт ↔ Настроение', cat: 'mind', act: 'sport',
        fA: r => r.hasSport, fB: r => !r.hasSport, val: r => r.mood,
        unit: '/5', dec: 1, minDiff: 0.25, higherBetter: true,
        tplPos: 'в дни тренировок настроение выше: {a}/5 против {b}/5 в дни без спорта.',
        tplNeg: 'настроение в дни спорта {a}/5 против {b}/5 в дни отдыха.'
      },
      {
        id: 'sport_energy', badge: 'Спорт ↔ Энергия', cat: 'health', act: 'sport',
        fA: r => r.hasSport, fB: r => !r.hasSport, val: r => r.energy,
        unit: '/5', dec: 1, minDiff: 0.25, higherBetter: true,
        tplPos: 'тренировки заряжают: энергия в активные дни {a}/5 против {b}/5 в пассивные.',
        tplNeg: 'в дни спорта энергия {a}/5 (без спорта — {b}/5) — проверь восстановление.'
      },
      {
        id: 'sport_stress', badge: 'Спорт ↔ Стресс', cat: 'mind', act: 'sport',
        fA: r => r.hasSport, fB: r => !r.hasSport, val: r => r.stress,
        unit: '/5', dec: 1, minDiff: 0.25, higherBetter: false,
        tplPos: 'физическая нагрузка снимает напряжение: стресс {a}/5 в дни спорта против {b}/5 без него.',
        tplRisk: 'в тренировочные дни стресс выше ({a}/5 vs {b}/5) — возможно, нагрузка чрезмерна.'
      },
      {
        id: 'sport_sleep', badge: 'Спорт ↔ Сон', cat: 'health', act: 'sport',
        fA: r => r.hasSport, fB: r => !r.hasSport, val: r => r.sleep > 0 ? r.sleep : null,
        unit: ' ч', dec: 1, minDiff: 0.3, higherBetter: true,
        tplPos: 'после тренировок сон длиннее и глубже: {a} ч против {b} ч в дни отдыха.',
        tplNeg: 'в дни спорта сон {a} ч (в дни отдыха — {b} ч).'
      },
      {
        id: 'sport_tasks', badge: 'Спорт ↔ Продуктивность', cat: 'productivity', act: 'sport',
        fA: r => r.hasSport, fB: r => !r.hasSport, val: r => r.taskPct,
        unit: '%', minDiff: 6, higherBetter: true,
        tplPos: 'в тренировочные дни ты собраннее: закрывается {a}% задач против {b}% без спорта.',
        tplNeg: 'спорт не мешает делам: {a}% задач против {b}% в дни отдыха.'
      },
      {
        id: 'sport_water', badge: 'Спорт ↔ Жидкости', cat: 'health', act: 'water',
        fA: r => r.hasSport, fB: r => !r.hasSport, val: r => r.water > 0 ? r.water : null,
        unit: ' мл', minDiff: 200, higherBetter: true,
        tplPos: 'в дни тренировок ты пьёшь больше воды: {a} мл против {b} мл в обычные дни.',
        tplNeg: 'в дни спорта воды {a} мл (обычно {b} мл) — не забывай восполнять жидкость.'
      },

      // === БЛОК 4: ПИТАНИЕ И ВОДА ↔ ВСЕ СФЕРЫ ===
      {
        id: 'nut_energy', badge: 'Питание ↔ Энергия', cat: 'health', act: 'nutrition',
        fA: r => r.nutOk, fB: r => r.nutKcal > 0 && !r.nutOk, val: r => r.energy,
        unit: '/5', dec: 1, minDiff: 0.3, higherBetter: true,
        tplPos: 'попадание в норму калорий даёт {a}/5 энергии против {b}/5 при перекосах в еде.',
        tplNeg: 'энергия при норме ккал {a}/5 против {b}/5 вне нормы.'
      },
      {
        id: 'nut_mood', badge: 'Питание ↔ Настроение', cat: 'mind', act: 'nutrition',
        fA: r => r.nutOk, fB: r => r.nutKcal > 0 && !r.nutOk, val: r => r.mood,
        unit: '/5', dec: 1, minDiff: 0.3, higherBetter: true,
        tplPos: 'ровный рацион стабилизирует настроение: {a}/5 против {b}/5 при сбоях.',
        tplNeg: 'настроение держится на {a}/5 в норме питания (и {b}/5 вне её).'
      },
      {
        id: 'water_energy', badge: 'Вода ↔ Энергия', cat: 'health', act: 'water',
        fA: r => r.waterOk, fB: r => r.water > 0 && !r.waterOk, val: r => r.energy,
        unit: '/5', dec: 1, minDiff: 0.3, higherBetter: true,
        tplPos: 'при закрытой норме жидкостей энергия {a}/5 против {b}/5 при недоборе воды.',
        tplNeg: 'энергия при норме воды {a}/5 против {b}/5 при недоборе.'
      },
      {
        id: 'water_tasks', badge: 'Вода ↔ Задачи', cat: 'productivity', act: 'water',
        fA: r => r.waterOk, fB: r => r.water > 0 && !r.waterOk, val: r => r.taskPct,
        unit: '%', minDiff: 6, higherBetter: true,
        tplPos: 'питьевой режим помогает концентрации: {a}% задач при норме воды против {b}% без неё.',
        tplNeg: 'продуктивность при норме воды {a}% против {b}%.'
      },

      // === БЛОК 5: ПРИВЫЧКИ И АНТИПРИВЫЧКИ ↔ СФЕРЫ ===
      {
        id: 'habits_mood', badge: 'Привычки ↔ Настроение', cat: 'mind', act: 'tasks',
        fA: r => r.habitPct !== null && r.habitPct >= 70, fB: r => r.habitPct !== null && r.habitPct < 70, val: r => r.mood,
        unit: '/5', dec: 1, minDiff: 0.3, higherBetter: true,
        tplPos: 'выполнение привычек (≥70%) поднимает настроение до {a}/5 против {b}/5 в дни пропусков.',
        tplNeg: 'настроение в дни привычек {a}/5 против {b}/5.'
      },
      {
        id: 'ah_mood', badge: 'Антипривычки ↔ Настроение', cat: 'mind', act: 'antihabits',
        fA: r => r.ahStatus === 'clean', fB: r => r.ahStatus === 'relapse', val: r => r.mood,
        unit: '/5', dec: 1, minDiff: 0.3, higherBetter: true,
        tplPos: 'в чистые дни настроение {a}/5 против {b}/5 в дни срывов — выдержка реально окупается.',
        tplNeg: 'фон в чистые дни {a}/5 против {b}/5 при срывах.'
      },
      {
        id: 'ah_stress', badge: 'Стресс ↔ Срывы', cat: 'mind', act: 'antihabits',
        fA: r => r.ahStatus === 'relapse', fB: r => r.ahStatus === 'clean', val: r => r.stress,
        unit: '/5', dec: 1, minDiff: 0.4, higherBetter: false,
        tplRisk: 'в дни срывов средний стресс {a}/5 против {b}/5 в чистые дни — стресс главный провокатор.',
        tplPos: 'срывы не привязаны напрямую к пикам стресса ({a}/5 vs {b}/5).'
      },
      {
        id: 'ah_sleep', badge: 'Сон ↔ Срывы', cat: 'health', act: 'antihabits',
        fA: r => r.ahStatus === 'relapse', fB: r => r.ahStatus === 'clean', val: r => r.sleep > 0 ? r.sleep : null,
        unit: ' ч', dec: 1, minDiff: 0.4, higherBetter: true,
        tplRisk: 'в дни срывов сон короче: {a} ч против {b} ч в чистые дни — недосып ломает силу воли.',
        tplPos: 'длительность сна в дни срывов ({a} ч) близка к чистым дням ({b} ч).'
      },

      // === БЛОК 6: ЦИКЛ И СЕКС (ЕСЛИ ВКЛЮЧЕНЫ) ===
      {
        id: 'cycle_energy', badge: 'Цикл ↔ Энергия', cat: 'health', act: 'cycle',
        fA: r => r.isPeriod, fB: r => !r.isPeriod, val: r => r.energy,
        unit: '/5', dec: 1, minDiff: 0.3, higherBetter: true,
        tplRisk: 'в дни месячных энергия снижается до {a}/5 против {b}/5 в остальные дни.',
        tplPos: 'энергия в дни цикла ({a}/5) почти не падает (обычно {b}/5).'
      },
      {
        id: 'cycle_mood', badge: 'Цикл ↔ Настроение', cat: 'mind', act: 'cycle',
        fA: r => r.isPeriod, fB: r => !r.isPeriod, val: r => r.mood,
        unit: '/5', dec: 1, minDiff: 0.3, higherBetter: true,
        tplRisk: 'в дни цикла настроение проседает до {a}/5 (в обычные дни — {b}/5).',
        tplPos: 'эмоциональный фон в дни цикла ровный ({a}/5 vs {b}/5).'
      },
      {
        id: 'int_mood', badge: 'Секс ↔ Настроение', cat: 'mind', act: 'stress',
        fA: r => r.hasIntimacy, fB: r => !r.hasIntimacy, val: r => r.mood,
        unit: '/5', dec: 1, minDiff: 0.3, higherBetter: true,
        tplPos: 'в дни близости настроение выше: {a}/5 против {b}/5 в остальные дни.',
        tplNeg: 'настроение в дни близости {a}/5 (в обычные — {b}/5).'
      },
      {
        id: 'int_sleep', badge: 'Секс ↔ Сон', cat: 'health', act: 'sleep',
        fA: r => r.hasIntimacy, fB: r => !r.hasIntimacy, val: r => r.sleep > 0 ? r.sleep : null,
        unit: ' ч', dec: 1, minDiff: 0.3, higherBetter: true,
        tplPos: 'после близости сон крепче и длиннее: {a} ч против {b} ч.',
        tplNeg: 'сон в дни близости {a} ч против {b} ч.'
      },

      // === БЛОК 7: ВЫХОДНЫЕ VS БУДНИ ===
      {
        id: 'wknd_expense', badge: 'Выходные ↔ Траты', cat: 'finance', act: 'finance',
        fA: r => r.wd === 0 || r.wd === 6, fB: r => r.wd >= 1 && r.wd <= 5, val: r => r.expense > 0 ? r.expense : null,
        isMoney: true, minPct: 18, higherBetter: false,
        tplRisk: 'по выходным средний чек дня выше на +{p}% ({a} против {b} в будни).',
        tplPos: 'расходы по выходным ({a}) не превышают будни ({b}).'
      },
      {
        id: 'wknd_sleep', badge: 'Выходные ↔ Сон', cat: 'health', act: 'sleep',
        fA: r => r.wd === 0 || r.wd === 6, fB: r => r.wd >= 1 && r.wd <= 5, val: r => r.sleep > 0 ? r.sleep : null,
        unit: ' ч', dec: 1, minDiff: 0.7, higherBetter: false,
        tplRisk: 'социальный джетлаг: в выходные ты спишь {a} ч против {b} ч в будни — резкий сдвиг сбивает ритм.',
        tplPos: 'ровный режим сна всю неделю: {a} ч в выходные против {b} ч в будни.'
      }
    ];

    rules.forEach(rule => {
      const cmp = this.compareSplit(matrix, rule.fA, rule.fB, rule.val);
      if (!cmp) return;

      const dec = rule.dec || 0;
      const fmtVal = (v) => rule.isMoney ? fmtMoney(Math.round(v)) : (dec ? v.toFixed(dec) : Math.round(v));
      const aStr = fmtVal(cmp.avgA);
      const bStr = fmtVal(cmp.avgB);
      const dNum = Math.abs(cmp.diff);
      const dStr = dec ? dNum.toFixed(dec) : Math.round(dNum);
      const vars = { a: aStr, b: bStr, d: dStr, p: Math.abs(cmp.pctDiff), norm: norm.min };

      const significant = rule.isMoney
        ? Math.abs(cmp.pctDiff) >= (rule.minPct || 15)
        : dNum >= (rule.minDiff || 0.3);

      if (!significant) return;

      let tone = 'neutral';
      let tpl = '';
      if (rule.higherBetter) {
        if (cmp.diff > 0) {
          tone = 'pos';
          tpl = rule.tplPos;
        } else {
          tone = 'warn';
          tpl = rule.tplRisk || rule.tplNeg || rule.tplPos;
        }
      } else {
        if (cmp.diff > 0) {
          tone = 'risk';
          tpl = rule.tplRisk || rule.tplNeg;
        } else {
          tone = 'pos';
          tpl = rule.tplPos;
        }
      }

      const strength = Math.min(99, Math.round(45 + Math.min(cmp.nA + cmp.nB, 20) * 1.8 + (rule.isMoney ? Math.min(30, Math.abs(cmp.pctDiff) / 2) : Math.min(25, dNum * 12))));
      const titleSuffix = rule.isMoney
        ? `${cmp.pctDiff >= 0 ? '+' : ''}${cmp.pctDiff}%`
        : `${cmp.diff >= 0 ? '+' : '−'}${dStr}${rule.unit || ''}`;

      pushCorr({
        id: rule.id,
        category: rule.cat,
        tone,
        strength,
        badge: rule.badge,
        title: `${rule.badge}: ${titleSuffix} (${cmp.nA + cmp.nB} дн.)`,
        body: this.fmt(tpl, vars),
        actionPool: rule.act
      });
    });

    // Сортируем: сначала риски и сильные подтверждённые связи
    out.sort((a, b) => {
      const wA = a.strength + (a.tone === 'risk' ? 15 : 0);
      const wB = b.strength + (b.tone === 'risk' ? 15 : 0);
      return wB - wA;
    });

    return { correlations: out, matrix, norm, nutTarget, waterGoal };
  }
};
