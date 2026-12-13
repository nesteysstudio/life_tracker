let anHeatmapMetric = 'score'; // 'score' | 'sleep' | 'mood' | 'sport' | 'antihabits'

const WEEKDAYS_FULL = [
  'воскресенье', 'понедельник', 'вторник', 'среда',
  'четверг', 'пятница', 'суббота'
];

function setAnHeatmapMetric(m) {
  anHeatmapMetric = m;
  haptic('light');
  renderAnalysis();
}

function getPrevPeriodDays(n) {
  const arr = [];
  const today = todayStr();
  for (let i = n * 2 - 1; i >= n; i--) {
    arr.push(shiftDateKey(today, -i));
  }
  return arr;
}

function safeDaySleep(dateKey) {
  if (typeof getDaySleepHours === 'function') return getDaySleepHours(dateKey);
  const list = (state.sleep || []).filter(s => s.date === dateKey);
  return Number(list.reduce((a, s) => a + Number(s.hours || 0), 0).toFixed(1));
}

function phraseOrFallback(groupKey, vars, salt, fallback) {
  if (typeof pickAnPhrase === 'function') {
    const out = pickAnPhrase(groupKey, vars, salt);
    if (out) return out;
  }
  return fallback || '';
}

function getHeatmapCellLevel(dateKey, metric) {
  if (metric === 'score') {
    const s = calcDayScore(dateKey);
    if (!s) return { lvl: 0, tip: '0%' };
    if (s >= 80) return { lvl: 4, tip: s + '%' };
    if (s >= 60) return { lvl: 3, tip: s + '%' };
    if (s >= 35) return { lvl: 2, tip: s + '%' };
    return { lvl: 1, tip: s + '%' };
  }
  if (metric === 'sleep') {
    const h = safeDaySleep(dateKey);
    if (!h) return { lvl: 0, tip: 'нет' };
    const norm = getHealthySleepNorm(state.settings.age);
    if (h >= norm.min && h <= norm.max) return { lvl: 4, tip: h + ' ч' };
    if (h >= norm.min - 1) return { lvl: 3, tip: h + ' ч' };
    if (h >= norm.min - 2) return { lvl: 2, tip: h + ' ч' };
    return { lvl: 1, tip: h + ' ч' };
  }
  if (metric === 'mood') {
    if (typeof getDayMoodSummary !== 'function') return { lvl: 0, tip: '' };
    const m = getDayMoodSummary(dateKey);
    if (!m.count) return { lvl: 0, tip: 'нет' };
    if (m.score >= 4.2) return { lvl: 4, tip: m.score + '/5' };
    if (m.score >= 3.4) return { lvl: 3, tip: m.score + '/5' };
    if (m.score >= 2.5) return { lvl: 2, tip: m.score + '/5' };
    return { lvl: 1, tip: m.score + '/5' };
  }
  if (metric === 'sport') {
    const dayW = (state.workouts || []).filter(w => w.date === dateKey);
    if (!dayW.length) return { lvl: 0, tip: 'отдых' };
    const mins = dayW.reduce((a, w) => a + Number(w.durationMin || 0), 0);
    if (mins >= 60) return { lvl: 4, tip: mins + ' мин' };
    if (mins >= 35) return { lvl: 3, tip: mins + ' мин' };
    if (mins >= 15) return { lvl: 2, tip: mins + ' мин' };
    return { lvl: 1, tip: mins + ' мин' };
  }
  if (metric === 'antihabits') {
    if (typeof getDayAntihabitStatus !== 'function') return { lvl: 0, tip: '' };
    const st = getDayAntihabitStatus(dateKey);
    if (st === 'clean') return { lvl: 4, tip: 'чисто' };
    if (st === 'relapse') return { lvl: -1, tip: 'срыв' };
    return { lvl: 0, tip: '' };
  }
  return { lvl: 0, tip: '' };
}

function calcSpheresBalance(days) {
  const rows = [];
  const norm = getHealthySleepNorm(state.settings.age);

  const pTasks = (state.tasks || []).filter(t => days.includes(t.date));
  if (pTasks.length) {
    const done = pTasks.filter(t => t.done).length;
    const pct = Math.round((done / pTasks.length) * 100);
    rows.push({ name: 'Задачи', pct, color: 'var(--mint)', meta: `${done}/${pTasks.length}` });
  }

  if (Array.isArray(state.habits) && state.habits.length && typeof isHabitScheduled === 'function') {
    let sched = 0, done = 0;
    days.forEach(k => {
      state.habits.forEach(h => {
        if (isHabitScheduled(h, k)) {
          sched++;
          if (h.logs && h.logs[k]) done++;
        }
      });
    });
    if (sched > 0) {
      const pct = Math.round((done / sched) * 100);
      rows.push({ name: 'Привычки', pct, color: 'var(--mint)', meta: `${done}/${sched}` });
    }
  }

  if (isModuleEnabled('sleep')) {
    const sVals = days.map(k => safeDaySleep(k)).filter(h => h > 0);
    if (sVals.length) {
      const avg = sVals.reduce((a, b) => a + b, 0) / sVals.length;
      const pct = Math.min(100, Math.round((avg / norm.min) * 100));
      rows.push({ name: 'Сон', pct, color: 'var(--blue)', meta: `ср. ${avg.toFixed(1)} ч` });
    }
  }

  if (isModuleEnabled('sport')) {
    const activeDays = new Set((state.workouts || []).filter(w => days.includes(w.date)).map(w => w.date)).size;
    const wGoal = (state.settings && state.settings.sportWeeklyGoal) || 3;
    const targetDays = Math.max(1, Math.round((days.length / 7) * wGoal));
    const pct = Math.min(100, Math.round((activeDays / targetDays) * 100));
    rows.push({ name: 'Спорт', pct, color: 'var(--mint)', meta: `${activeDays}/${targetDays} дн.` });
  }

  if (isModuleEnabled('nutrition') && typeof getDayNutritionSummary === 'function' && typeof calcNutritionTargets === 'function') {
    const tgt = calcNutritionTargets().kcal || 2000;
    const logged = days.map(k => getDayNutritionSummary(k).kcal).filter(k => k > 0);
    if (logged.length) {
      const inZone = logged.filter(k => k >= tgt * 0.8 && k <= tgt * 1.15).length;
      const pct = Math.round((inZone / logged.length) * 100);
      rows.push({ name: 'Питание', pct, color: 'var(--amber)', meta: `${inZone}/${logged.length} в норме` });
    }
  }

  if (isModuleEnabled('metrics') && Array.isArray(state.metrics) && state.metrics.length) {
    const comp = typeof calcBodyComposition === 'function' ? calcBodyComposition() : { liquidNormMl: 2200 };
    const wGoal = Number((state.metricConfigs && state.metricConfigs['Жидкости'] && state.metricConfigs['Жидкости'].goal) || comp.liquidNormMl || 2200);
    const wMap = {};
    state.metrics.forEach(m => {
      if (String(m.name || '').toLowerCase() === 'жидкости' && days.includes(m.date)) {
        wMap[m.date] = (wMap[m.date] || 0) + Number(m.value || 0);
      }
    });
    const wDays = Object.values(wMap);
    if (wDays.length && wGoal > 0) {
      const avgW = wDays.reduce((a, b) => a + b, 0) / wDays.length;
      const pct = Math.min(100, Math.round((avgW / wGoal) * 100));
      rows.push({ name: 'Вода', pct, color: 'var(--blue)', meta: `ср. ${Math.round(avgW)} мл` });
    }
  }

  if (isModuleEnabled('mood') && typeof getDayMoodSummary === 'function') {
    const mDays = days.map(k => getDayMoodSummary(k)).filter(x => x.count > 0);
    if (mDays.length) {
      const avg = mDays.reduce((a, x) => a + x.score, 0) / mDays.length;
      const pct = Math.round((avg / 5) * 100);
      rows.push({ name: 'Состояние', pct, color: 'var(--blue)', meta: `${avg.toFixed(1)} / 5` });
    }
  }

  if (isModuleEnabled('antihabits') && Array.isArray(state.antihabits) && state.antihabits.length && typeof getDayAntihabitStatus === 'function') {
    let clean = 0, total = 0;
    days.forEach(k => {
      const st = getDayAntihabitStatus(k);
      if (st === 'clean') { clean++; total++; }
      else if (st === 'relapse') { total++; }
    });
    if (total > 0) {
      const pct = Math.round((clean / total) * 100);
      rows.push({ name: 'Антипривычки', pct, color: 'var(--purple)', meta: `${clean}/${total} чистых` });
    }
  }

  if (isModuleEnabled('finance')) {
    const mk = todayStr().slice(0, 7);
    const inc = (state.finances || []).filter(f => f.type === 'income' && (f.date || '').startsWith(mk)).reduce((a, f) => a + Number(f.amount || 0), 0);
    const exp = (state.finances || []).filter(f => f.type === 'expense' && (f.date || '').startsWith(mk)).reduce((a, f) => a + Number(f.amount || 0), 0);
    if (inc > 0) {
      const saveRate = Math.max(0, Math.min(100, Math.round(((inc - exp) / inc) * 100)));
      rows.push({ name: 'Финансы', pct: saveRate, color: 'var(--amber)', meta: `сохранено ${saveRate}%` });
    }
  }

  return rows;
}

function buildWeekdayInsights(days30) {
  const buckets = [0, 1, 2, 3, 4, 5, 6].map(wd => ({ wd, vals: [] }));
  days30.forEach(k => {
    const s = calcDayScore(k);
    if (s > 0) {
      const wd = parseDateKey(k).getDay();
      buckets[wd].vals.push(s);
    }
  });
  const stats = buckets
    .filter(b => b.vals.length > 0)
    .map(b => ({
      wd: b.wd,
      name: WEEKDAYS_FULL[b.wd],
      avg: Math.round(b.vals.reduce((a, x) => a + x, 0) / b.vals.length)
    }))
    .sort((a, b) => b.avg - a.avg);

  const out = [];
  if (stats.length >= 2) {
    const best = stats[0];
    const worst = stats[stats.length - 1];
    out.push({
      badge: 'Ритм недели',
      title: `Сильный день: ${best.name} (${best.avg}%)`,
      text: phraseOrFallback('bestWeekday', { day: best.name, val: best.avg }, 'best-' + best.wd, '')
    });
    if (best.avg - worst.avg >= 10) {
      out.push({
        badge: 'Точка просадки',
        title: `Спад по цифрам: ${worst.name} (${worst.avg}%)`,
        text: phraseOrFallback('worstWeekday', { day: worst.name, val: worst.avg }, 'worst-' + worst.wd, '')
      });
    }
  }
  return out;
}

function buildCrossInsights(days) {
  const insights = [];
  const norm = getHealthySleepNorm(state.settings.age);

  const sleepMap = {};
  (state.sleep || []).forEach(s => {
    sleepMap[s.date] = Number(((sleepMap[s.date] || 0) + Number(s.hours || 0)).toFixed(1));
  });

  // 1. Сон ↔ Задачи
  const goodSleep = [], lowSleep = [];
  Array.from(new Set([...(state.tasks || []).map(t => t.date), ...Object.keys(sleepMap)])).forEach(k => {
    const dt = (state.tasks || []).filter(t => t.date === k);
    if (!dt.length || !sleepMap[k]) return;
    const pct = (dt.filter(t => t.done).length / dt.length) * 100;
    if (sleepMap[k] >= norm.min) goodSleep.push(pct);
    else lowSleep.push(pct);
  });
  if (goodSleep.length && lowSleep.length) {
    const gAvg = Math.round(goodSleep.reduce((a, b) => a + b, 0) / goodSleep.length);
    const lAvg = Math.round(lowSleep.reduce((a, b) => a + b, 0) / lowSleep.length);
    const diff = gAvg - lAvg;
    const vars = { norm: norm.min, val: gAvg, val2: lAvg, diff: Math.abs(diff) };
    insights.push({
      badge: 'Сон ↔ Задачи',
      title: diff > 5 ? `Норма сна даёт +${diff}% к закрытию дел` : 'Сон и продуктивность',
      text: phraseOrFallback(diff > 5 ? 'sleepTasksBoost' : 'sleepTasksNoDiff', vars, 'st-' + gAvg + '-' + lAvg, '')
    });
  }

  // 2. Сон ↔ Энергия
  if (typeof getDayMoodSummary === 'function' && (state.moods || []).length) {
    const eGood = [], eLow = [];
    Object.keys(sleepMap).forEach(k => {
      const m = getDayMoodSummary(k);
      if (!m.count) return;
      if (sleepMap[k] >= norm.min) eGood.push(m.energy);
      else eLow.push(m.energy);
    });
    if (eGood.length && eLow.length) {
      const eg = (eGood.reduce((a, b) => a + b, 0) / eGood.length).toFixed(1);
      const el = (eLow.reduce((a, b) => a + b, 0) / eLow.length).toFixed(1);
      insights.push({
        badge: 'Сон ↔ Энергия',
        title: `Энергия ${eg}/5 при норме сна`,
        text: phraseOrFallback('sleepEnergyDrop', { norm: norm.min, val: eg, val2: el }, 'se-' + eg + '-' + el, '')
      });
    }
  }

  // 3. Сон: пересып
  const sVals = days.map(k => safeDaySleep(k)).filter(h => h > 0);
  if (sVals.length) {
    const avgS = Number((sVals.reduce((a, b) => a + b, 0) / sVals.length).toFixed(1));
    if (avgS > norm.max + 0.5) {
      insights.push({
        badge: 'Длительность сна',
        title: `Средний сон ${avgS} ч (выше нормы ${norm.label})`,
        text: phraseOrFallback('sleepOver', { val: avgS }, 'so-' + avgS, '')
      });
    }
  }

  // 4. Спорт ↔ Настроение
  if (typeof getDayMoodSummary === 'function' && (state.moods || []).length && (state.workouts || []).length) {
    const wDates = new Set((state.workouts || []).map(w => w.date));
    const mSport = [], mRest = [];
    Array.from(new Set((state.moods || []).map(m => m.date))).forEach(k => {
      const s = getDayMoodSummary(k);
      if (!s.count) return;
      if (wDates.has(k)) mSport.push(s.mood);
      else mRest.push(s.mood);
    });
    if (mSport.length && mRest.length) {
      const ms = (mSport.reduce((a, b) => a + b, 0) / mSport.length).toFixed(1);
      const mr = (mRest.reduce((a, b) => a + b, 0) / mRest.length).toFixed(1);
      insights.push({
        badge: 'Спорт ↔ Настроение',
        title: `Настроение в дни спорта: ${ms}/5`,
        text: phraseOrFallback('sportMoodBoost', { val: ms, val2: mr }, 'sm-' + ms + '-' + mr, '')
      });
    }
  }

  // 5. Спорт ↔ Сон
  if ((state.workouts || []).length && Object.keys(sleepMap).length) {
    const wDates = new Set((state.workouts || []).map(w => w.date));
    const sWithW = [], sWithoutW = [];
    Object.keys(sleepMap).forEach(k => {
      if (wDates.has(k)) sWithW.push(sleepMap[k]);
      else sWithoutW.push(sleepMap[k]);
    });
    if (sWithW.length && sWithoutW.length) {
      const sw = (sWithW.reduce((a, b) => a + b, 0) / sWithW.length).toFixed(1);
      const swo = (sWithoutW.reduce((a, b) => a + b, 0) / sWithoutW.length).toFixed(1);
      insights.push({
        badge: 'Спорт ↔ Сон',
        title: `Сон после тренировок: ${sw} ч`,
        text: phraseOrFallback('sportSleepBoost', { val: sw, val2: swo }, 'ss-' + sw + '-' + swo, '')
      });
    }
  }

  // 6. Спорт: прогресс к недельной цели
  if (isModuleEnabled('sport')) {
    const activeDays = new Set((state.workouts || []).filter(w => days.includes(w.date)).map(w => w.date)).size;
    const wGoal = (state.settings && state.settings.sportWeeklyGoal) || 3;
    const targetDays = Math.max(1, Math.round((days.length / 7) * wGoal));
    if (activeDays < targetDays) {
      const pct = Math.round((activeDays / targetDays) * 100);
      insights.push({
        badge: 'Спортивный ритм',
        title: `Активность: ${activeDays} из ${targetDays} дн.`,
        text: phraseOrFallback('sportLowActivity', { val: activeDays, val2: targetDays, pct }, 'sl-' + activeDays + '-' + targetDays, '')
      });
    }
  }

  // 7. Стресс ↔ Импульсивные траты
  if (isModuleEnabled('finance') && typeof getDayMoodSummary === 'function' && (state.moods || []).length && (state.finances || []).length) {
    const expByDate = {};
    (state.finances || []).forEach(f => {
      if (f.type === 'expense' && f.date) {
        expByDate[f.date] = (expByDate[f.date] || 0) + Number(f.amount || 0);
      }
    });
    const highStressExp = [], calmExp = [];
    Object.keys(expByDate).forEach(k => {
      const m = getDayMoodSummary(k);
      if (!m.count) return;
      if (m.stress >= 3.5) highStressExp.push(expByDate[k]);
      else if (m.stress <= 2.5) calmExp.push(expByDate[k]);
    });
    if (highStressExp.length && calmExp.length) {
      const hAvg = Math.round(highStressExp.reduce((a, b) => a + b, 0) / highStressExp.length);
      const cAvg = Math.round(calmExp.reduce((a, b) => a + b, 0) / calmExp.length);
      if (hAvg > cAvg * 1.15 && cAvg > 0) {
        const pct = Math.round(((hAvg - cAvg) / cAvg) * 100);
        insights.push({
          badge: 'Стресс ↔ Траты',
          title: `На стрессе траты выше на +${pct}%`,
          text: phraseOrFallback('stressSpending', { val: fmtMoney(hAvg), val2: fmtMoney(cAvg), pct }, 'sr-' + hAvg + '-' + cAvg, '')
        });
      }
    }
  }

  // 8. Энергия ↔ Задачи
  if (typeof getDayMoodSummary === 'function' && (state.moods || []).length) {
    const tHigh = [], tLow = [];
    Array.from(new Set((state.moods || []).map(m => m.date))).forEach(k => {
      const dt = (state.tasks || []).filter(t => t.date === k);
      if (!dt.length) return;
      const m = getDayMoodSummary(k);
      if (!m.count) return;
      const pct = (dt.filter(t => t.done).length / dt.length) * 100;
      if (m.energy >= 4) tHigh.push(pct);
      else if (m.energy <= 2.5) tLow.push(pct);
    });
    if (tHigh.length && tLow.length) {
      const th = Math.round(tHigh.reduce((a, b) => a + b, 0) / tHigh.length);
      const tl = Math.round(tLow.reduce((a, b) => a + b, 0) / tLow.length);
      insights.push({
        badge: 'Энергия ↔ Задачи',
        title: `При высокой энергии закрывается ${th}% задач`,
        text: phraseOrFallback('energyTasks', { val: th, val2: tl }, 'et-' + th + '-' + tl, '')
      });
    }
  }

  // 9. Привычки ↔ Настроение
  if (typeof getDayMoodSummary === 'function' && typeof isHabitScheduled === 'function' && (state.moods || []).length && (state.habits || []).length) {
    const mGoodH = [], mLowH = [];
    Array.from(new Set((state.moods || []).map(m => m.date))).forEach(k => {
      const sched = (state.habits || []).filter(h => isHabitScheduled(h, k));
      if (!sched.length) return;
      const m = getDayMoodSummary(k);
      if (!m.count) return;
      const done = sched.filter(h => h.logs && h.logs[k]).length;
      if (done / sched.length >= 0.7) mGoodH.push(m.mood);
      else mLowH.push(m.mood);
    });
    if (mGoodH.length && mLowH.length) {
      const mg = (mGoodH.reduce((a, b) => a + b, 0) / mGoodH.length).toFixed(1);
      const ml = (mLowH.reduce((a, b) => a + b, 0) / mLowH.length).toFixed(1);
      insights.push({
        badge: 'Привычки ↔ Настроение',
        title: `Настроение при закрытых привычках: ${mg}/5`,
        text: phraseOrFallback('habitsMood', { val: mg, val2: ml }, 'hm-' + mg + '-' + ml, '')
      });
    }
  }

  // 10. Питание ↔ Энергия
  if (typeof getDayMoodSummary === 'function' && typeof getDayNutritionSummary === 'function' && typeof calcNutritionTargets === 'function' && (state.moods || []).length && (state.nutrition || []).length) {
    const tgt = calcNutritionTargets().kcal || 2000;
    const eNorm = [], eOff = [];
    Array.from(new Set((state.moods || []).map(m => m.date))).forEach(k => {
      const nk = getDayNutritionSummary(k).kcal;
      if (!nk) return;
      const m = getDayMoodSummary(k);
      if (!m.count) return;
      if (nk >= tgt * 0.8 && nk <= tgt * 1.15) eNorm.push(m.energy);
      else eOff.push(m.energy);
    });
    if (eNorm.length && eOff.length) {
      const en = (eNorm.reduce((a, b) => a + b, 0) / eNorm.length).toFixed(1);
      const eo = (eOff.reduce((a, b) => a + b, 0) / eOff.length).toFixed(1);
      insights.push({
        badge: 'Питание ↔ Энергия',
        title: `Энергия в норме калорий: ${en}/5`,
        text: phraseOrFallback('nutritionEnergy', { val: en, val2: eo }, 'ne-' + en + '-' + eo, '')
      });
    }
  }

  // 11. Жидкости ↔ Энергия
  if (typeof getDayMoodSummary === 'function' && (state.moods || []).length && (state.metrics || []).length) {
    const comp = typeof calcBodyComposition === 'function' ? calcBodyComposition() : { liquidNormMl: 2200 };
    const wGoal = (state.metricConfigs && state.metricConfigs['Жидкости'] && state.metricConfigs['Жидкости'].goal) || comp.liquidNormMl || 2200;
    const wMap = {};
    (state.metrics || []).forEach(m => {
      if (String(m.name || '').toLowerCase() === 'жидкости' && m.date) {
        wMap[m.date] = (wMap[m.date] || 0) + Number(m.value || 0);
      }
    });
    const eHi = [], eLo = [];
    Object.keys(wMap).forEach(k => {
      const m = getDayMoodSummary(k);
      if (!m.count) return;
      if (wMap[k] >= wGoal * 0.85) eHi.push(m.energy);
      else eLo.push(m.energy);
    });
    if (eHi.length && eLo.length) {
      const eh = (eHi.reduce((a, b) => a + b, 0) / eHi.length).toFixed(1);
      const el = (eLo.reduce((a, b) => a + b, 0) / eLo.length).toFixed(1);
      insights.push({
        badge: 'Жидкости ↔ Энергия',
        title: `Энергия при достатке воды: ${eh}/5`,
        text: phraseOrFallback('waterEnergy', { val: eh, val2: el }, 'we-' + eh + '-' + el, '')
      });
    }
  }

  // 12. Главные теги состояния (+ / -)
  if (Array.isArray(state.moods) && state.moods.length) {
    const tagStats = new Map();
    state.moods.forEach(m => {
      (m.tags || []).forEach(t => {
        if (!tagStats.has(t)) tagStats.set(t, []);
        tagStats.get(t).push(Number(m.mood || 3));
      });
    });
    const ranked = Array.from(tagStats.entries())
      .filter(([, arr]) => arr.length >= 2)
      .map(([tag, arr]) => ({
        tag,
        count: arr.length,
        avg: Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1))
      }))
      .sort((a, b) => b.avg - a.avg);

    if (ranked.length) {
      const topPos = ranked[0];
      if (topPos.avg >= 3.8) {
        insights.push({
          badge: 'Фактор настроения',
          title: `Поднимает фон: «${topPos.tag}»`,
          text: phraseOrFallback('moodTopPosTag', { tag: topPos.tag, val: topPos.avg, count: topPos.count }, 'tp-' + topPos.tag, '')
        });
      }
      const topNeg = ranked[ranked.length - 1];
      if (ranked.length >= 2 && topNeg.avg <= 3.0) {
        insights.push({
          badge: 'Фактор настроения',
          title: `Снижает фон: «${topNeg.tag}»`,
          text: phraseOrFallback('moodTopNegTag', { tag: topNeg.tag, val: topNeg.avg, count: topNeg.count }, 'tn-' + topNeg.tag, '')
        });
      }
    }
  }

  // 13. Цикл ↔ Энергия
  if (isModuleEnabled('cycle') && typeof isPeriodDay === 'function' && typeof getDayMoodSummary === 'function' && (state.cycle || []).length && (state.moods || []).length) {
    const mPer = [], mOther = [];
    Array.from(new Set((state.moods || []).map(m => m.date))).forEach(k => {
      const s = getDayMoodSummary(k);
      if (!s.count) return;
      if (isPeriodDay(k)) mPer.push(s.energy);
      else mOther.push(s.energy);
    });
    if (mPer.length && mOther.length) {
      const mp = (mPer.reduce((a, b) => a + b, 0) / mPer.length).toFixed(1);
      const mo = (mOther.reduce((a, b) => a + b, 0) / mOther.length).toFixed(1);
      insights.push({
        badge: 'Цикл ↔ Энергия',
        title: `Энергия в дни цикла: ${mp}/5`,
        text: phraseOrFallback('cycleEnergy', { val: mp, val2: mo }, 'ce-' + mp + '-' + mo, '')
      });
    }
  }

  // 14. Финансы месяца: сбережения и топ-категория
  if (isModuleEnabled('finance')) {
    const mk = todayStr().slice(0, 7);
    const mExp = (state.finances || []).filter(f => f.type === 'expense' && (f.date || '').startsWith(mk));
    const mInc = (state.finances || []).filter(f => f.type === 'income' && (f.date || '').startsWith(mk));
    const expSum = mExp.reduce((a, f) => a + Number(f.amount || 0), 0);
    const incSum = mInc.reduce((a, f) => a + Number(f.amount || 0), 0);

    if (incSum > 0) {
      const diff = incSum - expSum;
      const pct = Math.round((diff / incSum) * 100);
      if (diff >= 0) {
        insights.push({
          badge: 'Финансы месяца',
          title: `Сохранено ${pct}% доходов`,
          text: phraseOrFallback(pct >= 25 ? 'finSaveHigh' : 'finSaveMid', { pct, sum: fmtMoney(diff) }, 'fs-' + pct, '')
        });
      } else {
        insights.push({
          badge: 'Финансы месяца',
          title: `Расходы выше доходов на ${fmtMoney(Math.abs(diff))}`,
          text: phraseOrFallback('finOverspend', { sum: fmtMoney(Math.abs(diff)) }, 'fo-' + Math.abs(diff), '')
        });
      }
    }

    if (mExp.length) {
      const catMap = new Map();
      mExp.forEach(f => {
        const c = f.category || 'Прочее';
        catMap.set(c, (catMap.get(c) || 0) + Number(f.amount || 0));
      });
      const topCat = Array.from(catMap.entries()).sort((a, b) => b[1] - a[1])[0];
      if (topCat && expSum > 0) {
        const topPct = Math.round((topCat[1] / expSum) * 100);
        insights.push({
          badge: 'Главная статья трат',
          title: `«${topCat[0]}» — ${topPct}% расходов`,
          text: phraseOrFallback('finTopCat', { cat: topCat[0], sum: fmtMoney(topCat[1]), pct: topPct }, 'fc-' + topCat[0], '')
        });
      }

      if (isModuleEnabled('auto')) {
        const autoSum = mExp.filter(f => String(f.category || '').startsWith('Авто')).reduce((a, f) => a + Number(f.amount || 0), 0);
        const autoPct = expSum > 0 ? Math.round((autoSum / expSum) * 100) : 0;
        if (autoPct >= 20 && autoSum > 0) {
          insights.push({
            badge: 'Авто ↔ Бюджет',
            title: `Автомобиль — ${autoPct}% расходов месяца`,
            text: phraseOrFallback('autoShareHigh', { pct: autoPct, sum: fmtMoney(autoSum) }, 'as-' + autoPct, '')
          });
        }
      }
    }
  }

  // 15. Антипривычки: серия и триггер
  if (isModuleEnabled('antihabits') && typeof getAntihabitsSummary === 'function' && (state.antihabits || []).length) {
    const ahSum = getAntihabitsSummary();
    if (ahSum.maxStreak > 0) {
      const savedTxt = ahSum.totalSaved > 0 ? `Сэкономлено ${fmtMoney(ahSum.totalSaved)}.` : '';
      insights.push({
        badge: 'Антипривычки',
        title: `Серия без срывов: ${ahSum.maxStreak} дн.`,
        text: phraseOrFallback('ahStreakGood', { streak: ahSum.maxStreak, saved: savedTxt }, 'ah-' + ahSum.maxStreak, '')
      });
    }
    const trigMap = new Map();
    state.antihabits.forEach(ah => {
      (ah.relapses || []).forEach(r => {
        const t = r.trigger || 'Другое';
        trigMap.set(t, (trigMap.get(t) || 0) + 1);
      });
    });
    const topTrig = Array.from(trigMap.entries()).sort((a, b) => b[1] - a[1])[0];
    if (topTrig) {
      insights.push({
        badge: 'Триггер срывов',
        title: `Чаще всего срывы из-за «${topTrig[0]}»`,
        text: phraseOrFallback('ahTrigger', { trigger: topTrig[0], count: topTrig[1] }, 'at-' + topTrig[0], '')
      });
    }
  }

  // Добавляем ритм недели (30 дней)
  const wdList = buildWeekdayInsights(getLastNDays(30));
  wdList.forEach(w => insights.push(w));

  if (!insights.length) {
    insights.push({
      badge: 'Старт',
      title: 'Собираем данные для связей',
      text: phraseOrFallback('noData', {}, 'nd-0', 'Заполняйте задачи, сон, состояние и расходы — здесь появятся живые связи между сферами.')
    });
  }

  return insights.slice(0, 8);
}

function renderAnalysis() {
  const hasPro = typeof LifeAnalysisPro !== 'undefined';
  const isPro = hasPro && LifeAnalysisPro.isProActive();
  const days = getLastNDays(analysisPeriod);
  const prevDays = getPrevPeriodDays(analysisPeriod);
  const rows = calcSpheresBalance(days);

  // В PRO скрываем базовый переключатель 7/30 (внутри PRO есть расширенный 7/30/90/365)
  const baseSeg = document.getElementById('an-base-period-seg');
  if (baseSeg) baseSeg.style.display = isPro ? 'none' : 'grid';

  // PRO-секции (горизонт 7/30/90/365, радар баланса, детектор рисков, 1500+ связей, профиль недели, зал славы, отчёт и CSV)
  const proWrap = document.getElementById('an-pro-sections-wrap');
  if (proWrap) {
    proWrap.innerHTML = hasPro ? LifeAnalysisPro.renderProSections(days, prevDays, rows) : '';
  }

  const scores = days.map(k => ({ key: k, score: calcDayScore(k) }));
  const activeScores = scores.filter(x => x.score > 0);
  const avgScore = activeScores.length ? Math.round(activeScores.reduce((a, x) => a + x.score, 0) / activeScores.length) : 0;
  const bestScore = scores.reduce((m, x) => Math.max(m, x.score), 0);

  const prevScores = prevDays.map(k => calcDayScore(k)).filter(s => s > 0);
  const prevAvg = prevScores.length ? Math.round(prevScores.reduce((a, b) => a + b, 0) / prevScores.length) : null;
  const diff = (prevAvg !== null && avgScore > 0) ? (avgScore - prevAvg) : null;

  const avgEl = document.getElementById('an-chart-avg');
  const bestEl = document.getElementById('an-chart-best');
  const trendEl = document.getElementById('an-trend-line');
  if (avgEl) avgEl.textContent = avgScore + '%';
  if (bestEl) bestEl.textContent = bestScore + '%';

  if (trendEl) {
    if (diff === null) {
      trendEl.textContent = 'Нажмите на столбик дня, чтобы открыть задачи';
    } else if (diff >= 15) {
      const txt = phraseOrFallback('trendStrongUp', { diff }, 'tsu-' + diff, '');
      trendEl.innerHTML = `<span style="color:var(--mint);font-weight:600">▲ ${esc(txt)}</span>`;
    } else if (diff >= 3) {
      const txt = phraseOrFallback('trendUp', { diff }, 'tu-' + diff, '');
      trendEl.innerHTML = `<span style="color:var(--mint);font-weight:600">▲ ${esc(txt)}</span>`;
    } else if (diff <= -15) {
      const txt = phraseOrFallback('trendStrongDown', { diff: Math.abs(diff) }, 'tsd-' + diff, '');
      trendEl.innerHTML = `<span style="color:var(--danger);font-weight:600">▼ ${esc(txt)}</span>`;
    } else if (diff <= -3) {
      const txt = phraseOrFallback('trendDown', { diff: Math.abs(diff) }, 'td-' + diff, '');
      trendEl.innerHTML = `<span style="color:var(--amber);font-weight:600">▼ ${esc(txt)}</span>`;
    } else {
      const grp = avgScore >= 70 ? 'trendFlatHigh' : 'trendFlatLow';
      const txt = phraseOrFallback(grp, { val: avgScore }, 'tf-' + avgScore, '');
      trendEl.textContent = txt;
    }
  }

  const chartEl = document.getElementById('an-chart');
  if (chartEl) {
    const chartSlice = scores.length > 30 ? scores.slice(-30) : scores;
    chartEl.className = 'bar-chart ' + (chartSlice.length > 7 ? 'days-30' : 'days-7');
    chartEl.innerHTML = chartSlice.map(item => {
      const d = parseDateKey(item.key);
      const h = item.score > 0 ? Math.max(8, item.score) : 4;
      const lbl = chartSlice.length === 7 ? WEEKDAYS[d.getDay()] : (d.getDate() % 5 === 0 || item.key === todayStr() ? d.getDate() : '');
      return `<div class="bc-col" onclick="openDateTasksModal('${item.key}')"><div class="bc-bar-wrap"><div class="bc-bar ${item.score > 0 ? 'has' : ''}" style="height:${h}%"></div></div><span class="bc-lbl">${lbl}</span></div>`;
    }).join('');
  }

  const hmEl = document.getElementById('an-heatmap-card');
  if (hmEl) {
    const hmTabs = [
      { id: 'score', label: 'Дисциплина' },
      isModuleEnabled('sleep') ? { id: 'sleep', label: 'Сон' } : null,
      isModuleEnabled('mood') ? { id: 'mood', label: 'Состояние' } : null,
      isModuleEnabled('sport') ? { id: 'sport', label: 'Спорт' } : null,
      isModuleEnabled('antihabits') ? { id: 'antihabits', label: 'Антипривычки' } : null
    ].filter(Boolean);

    if (!hmTabs.some(t => t.id === anHeatmapMetric)) anHeatmapMetric = 'score';

    const days30 = getLastNDays(30);
    const cellsHtml = days30.map(k => {
      const d = parseDateKey(k);
      const cell = getHeatmapCellLevel(k, anHeatmapMetric);
      const lvlCls = cell.lvl === -1 ? 'hm-bad' : ('hm-' + cell.lvl);
      return `<button type="button" class="hm-cell ${lvlCls}" onclick="selectDate('${k}'); switchTab('today')" title="${prettyDate(k)}: ${cell.tip}">${d.getDate()}</button>`;
    }).join('');

    hmEl.innerHTML = `
      <div class="home-sec-head" style="margin-bottom:8px">
        <div class="item-title" style="font-size:15px">30 дней в пикселях</div>
        <span class="item-sub">нажмите на день</span>
      </div>
      <div class="mx-filter-scroll" style="margin-bottom:10px">
        ${hmTabs.map(t => `<button type="button" class="chip ${anHeatmapMetric === t.id ? 'active' : ''}" onclick="setAnHeatmapMetric('${t.id}')">${esc(t.label)}</button>`).join('')}
      </div>
      <div class="hm-grid">${cellsHtml}</div>
    `;
  }

  const balEl = document.getElementById('an-balance-card');
  if (balEl) {
    balEl.innerHTML = `
      <div class="home-sec-head" style="margin-bottom:8px">
        <div class="item-title" style="font-size:15px">Баланс сфер за ${analysisPeriod} дн.</div>
        <span class="item-sub">${rows.length} активных</span>
      </div>
      ${rows.length ? rows.map(r => `
        <div class="bud-row" style="margin-bottom:8px">
          <div class="bud-top">
            <span>${esc(r.name)}</span>
            <b>${r.pct}% <span style="color:var(--muted);font-weight:500">(${esc(r.meta)})</span></b>
          </div>
          <div class="mini-track" style="margin-bottom:0"><div class="mini-fill" style="width:${r.pct}%;background:${r.color}"></div></div>
        </div>
      `).join('') : '<div class="empty" style="padding:8px 0">Пока нет данных за выбранный период</div>'}
    `;
  }

  // Базовые инсайты показываем в Free (в PRO их полностью заменяет расширенный движок на 1500+ связей)
  const insHead = document.getElementById('an-insights-head');
  const insEl = document.getElementById('an-insights');
  if (insHead) insHead.style.display = isPro ? 'none' : 'block';
  if (insEl) {
    if (isPro) {
      insEl.style.display = 'none';
    } else {
      insEl.style.display = 'block';
      const insights = buildCrossInsights(days);
      insEl.innerHTML = insights.map((item, idx) => `
        <div class="advice-box ctx" style="margin-bottom:${idx === insights.length - 1 ? '0' : '8px'}">
          <div class="advice-badge">${esc(item.badge)}</div>
          <div class="advice-title">${esc(item.title)}</div>
          <div class="advice-text">${esc(item.text)}</div>
        </div>
      `).join('');
    }
  }
}
