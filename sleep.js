let smEditingId = null;
let smQuality = 'Бодро';

function getEffectiveSleepNorm() {
  if (typeof LifeSleepPro !== 'undefined') return LifeSleepPro.getEffectiveNorm();
  return getHealthySleepNorm(state.settings.age);
}

function timeToMinutes(tStr) {
  if (!tStr || !String(tStr).includes(':')) return null;
  const p = String(tStr).split(':').map(Number);
  if (isNaN(p[0]) || isNaN(p[1])) return null;
  return p[0] * 60 + p[1];
}

function minutesToTimeStr(mins) {
  let m = Math.round(mins) % (24 * 60);
  if (m < 0) m += 24 * 60;
  const hh = Math.floor(m / 60);
  const mm = m % 60;
  return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}

// Нормализует время отбоя вокруг полуночи: 23:00 -> -60, 01:00 -> +60
function bedtimeToOffset(tStr) {
  const m = timeToMinutes(tStr);
  if (m === null) return null;
  return m >= 12 * 60 ? m - 24 * 60 : m;
}

function calcSleepHours(bedStr, wakeStr) {
  const bMin = timeToMinutes(bedStr);
  let wMin = timeToMinutes(wakeStr);
  if (bMin === null || wMin === null) return 0;
  if (wMin <= bMin) wMin += 24 * 60;
  return Number(((wMin - bMin) / 60).toFixed(1));
}

function isNapRecord(s) {
  if (!s) return false;
  const hrs = Number(s.hours || 0);
  if (hrs > 0 && hrs <= 2.5) return true;
  const bMin = timeToMinutes(s.bedTime);
  if (bMin !== null && bMin >= 10 * 60 && bMin <= 19 * 60 && hrs <= 4) return true;
  return false;
}

function getSleepEval(hours, norm) {
  if (!hours || hours <= 0) return { label: 'Нет данных', cls: '' };
  if (hours < norm.min - 1.5) return { label: 'Сильный недосып', cls: 'danger' };
  if (hours < norm.min) return { label: 'Недосып', cls: 'amber' };
  if (hours > norm.max + 1) return { label: 'Пересып', cls: 'purple' };
  if (hours > norm.max) return { label: 'Чуть выше нормы', cls: 'blue' };
  return { label: 'В норме', cls: 'mint' };
}

function setSmBedPreset(t) {
  const el = document.getElementById('sm-bed');
  if (el) el.value = t;
  updateSleepPreview();
}

function setSmWakePreset(t) {
  const el = document.getElementById('sm-wake');
  if (el) el.value = t;
  updateSleepPreview();
}

function setSmQuality(q) {
  smQuality = q;
  const list = ['Разбито', 'Нормально', 'Бодро'];
  list.forEach((val, idx) => {
    const b = document.getElementById('sq-' + idx);
    if (b) {
      b.textContent = val;
      b.setAttribute('onclick', `setSmQuality('${val}')`);
      b.classList.toggle('active', val === q);
    }
  });
}

function updateSleepPreview() {
  const box = document.getElementById('sm-live-preview');
  if (!box) return;
  const bed = document.getElementById('sm-bed').value;
  const wake = document.getElementById('sm-wake').value;
  const hrs = calcSleepHours(bed, wake);
  const norm = getEffectiveSleepNorm();
  const nap = isNapRecord({ bedTime: bed, wakeTime: wake, hours: hrs });
  const ev = nap
    ? { label: 'Дневной сон / дремота', cls: 'blue' }
    : getSleepEval(hrs, norm);

  box.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
      <div>
        <div class="item-sub" style="margin-top:0">Длительность этого сна</div>
        <div style="font-size:22px;font-weight:800;color:var(--blue)">${hrs} ч</div>
      </div>
      <span class="sleep-eval-badge ${ev.cls}">${esc(ev.label)}</span>
    </div>
  `;
}

function openSleepModal(arg) {
  let dateKey = selectedDate || todayStr();
  smEditingId = null;

  if (typeof arg === 'string' && arg) {
    dateKey = arg;
  } else if (arg && typeof arg === 'object') {
    if (arg.date) dateKey = arg.date;
    if (arg.editId) smEditingId = arg.editId;
  }

  const existing = smEditingId ? (state.sleep || []).find(s => s.id === smEditingId) : null;
  const titleEl = document.getElementById('sm-modal-title');
  const subBtn = document.getElementById('sm-submit-btn');

  if (existing) {
    if (titleEl) titleEl.textContent = 'Редактировать сон';
    if (subBtn) subBtn.textContent = 'Сохранить изменения';
    document.getElementById('sm-bed').value = existing.bedTime || '23:30';
    document.getElementById('sm-wake').value = existing.wakeTime || '07:30';
    document.getElementById('sm-date').value = existing.date || dateKey;
    document.getElementById('sm-note').value = existing.note || '';
    setSmQuality(existing.quality || 'Нормально');
  } else {
    if (titleEl) titleEl.textContent = 'Записать сон';
    if (subBtn) subBtn.textContent = 'Сохранить сон';
    const defBed = (state.sleepGoal && state.sleepGoal.targetBedTime) || '23:30';
    document.getElementById('sm-bed').value = defBed;
    document.getElementById('sm-wake').value = '07:30';
    document.getElementById('sm-date').value = dateKey;
    document.getElementById('sm-note').value = '';
    setSmQuality('Бодро');
  }

  if (typeof LifeSleepPro !== 'undefined') {
    LifeSleepPro.prepareSleepModal(existing);
  }

  updateSleepPreview();
  document.getElementById('sleep-modal').classList.add('open');
}

function closeSleepModal() {
  smEditingId = null;
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  document.getElementById('sleep-modal').classList.remove('open');
}

function saveSleepFromModal() {
  const bedTime = document.getElementById('sm-bed').value || '23:30';
  const wakeTime = document.getElementById('sm-wake').value || '07:30';
  const date = document.getElementById('sm-date').value || selectedDate || todayStr();
  const note = document.getElementById('sm-note').value.trim();
  const hours = calcSleepHours(bedTime, wakeTime);

  if (!hours || hours <= 0) {
    showToast('Укажите корректное время сна');
    return;
  }

  if (!Array.isArray(state.sleep)) state.sleep = [];
  const hasPro = typeof LifeSleepPro !== 'undefined' && LifeSleepPro.isProActive();
  const proFactors = hasPro ? LifeSleepPro.collectSleepModalFactors() : null;

  if (smEditingId) {
    const idx = state.sleep.findIndex(s => s.id === smEditingId);
    if (idx >= 0) {
      const updated = Object.assign({}, state.sleep[idx], {
        date, bedTime, wakeTime, hours, quality: smQuality, note
      });
      if (proFactors !== null) updated.factors = proFactors;
      state.sleep[idx] = updated;
    }
    showToast('Запись сна обновлена');
  } else {
    state.sleep.unshift({
      id: Date.now() + Math.floor(Math.random() * 1000),
      date,
      bedTime,
      wakeTime,
      hours,
      quality: smQuality,
      factors: proFactors || [],
      note
    });
    showToast(`Сон записан (+${hours} ч)`);
  }

  closeSleepModal();
  haptic('success');
  saveAndRender();
}

/* --- Улучшение шага сна в шторке «Итог дня за 30 секунд» (готовые кнопки часов + порядок Разбито -> Бодро) --- */
function initDailyCheckinSleepEnhancer() {
  const dcBody = document.getElementById('dc-body');
  if (!dcBody || dcBody.dataset.sleepEnhanced === '1') return;
  dcBody.dataset.sleepEnhanced = '1';

  const applyEnhancements = () => {
    const stepLbl = document.getElementById('dc-step-lbl');
    const isSleepStep = (stepLbl && stepLbl.textContent.includes('1')) ||
      /сон|спал|часов/i.test(dcBody.textContent || '');
    if (!isSleepStep) return;

    // 1. Поворачиваем порядок кнопок самочувствия: Разбито -> Нормально -> Бодро
    const btns = Array.from(dcBody.querySelectorAll('button'));
    const badBtn = btns.find(b => b.textContent.trim() === 'Разбито');
    const midBtn = btns.find(b => b.textContent.trim() === 'Нормально');
    const goodBtn = btns.find(b => b.textContent.trim() === 'Бодро');
    if (badBtn && midBtn && goodBtn && badBtn.parentElement === goodBtn.parentElement) {
      const parent = badBtn.parentElement;
      if (parent.firstElementChild === goodBtn) {
        parent.appendChild(badBtn);
        parent.appendChild(midBtn);
        parent.appendChild(goodBtn);
      }
    }

    // 2. Добавляем готовые кнопки длительности сна
    const numInp = dcBody.querySelector('input[type="number"]');
    if (numInp && !document.getElementById('dc-sleep-presets')) {
      const presets = [5, 6, 6.5, 7, 7.5, 8, 8.5, 9];
      const wrap = document.createElement('div');
      wrap.id = 'dc-sleep-presets';
      wrap.className = 'quick-dates';
      wrap.style.marginTop = '8px';
      wrap.style.marginBottom = '10px';

      const syncActive = () => {
        const cur = parseFloat(numInp.value);
        wrap.querySelectorAll('button').forEach(btn => {
          const v = parseFloat(btn.dataset.hrs);
          btn.classList.toggle('active', !isNaN(cur) && Math.abs(cur - v) < 0.05);
        });
      };

      wrap.innerHTML = presets.map(h =>
        `<button type="button" class="qdate-btn" data-hrs="${h}">${h} ч</button>`
      ).join('');

      wrap.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('click', () => {
          numInp.value = btn.dataset.hrs;
          numInp.dispatchEvent(new Event('input', { bubbles: true }));
          numInp.dispatchEvent(new Event('change', { bubbles: true }));
          syncActive();
          if (typeof haptic === 'function') haptic('light');
        });
      });

      numInp.addEventListener('input', syncActive);
      numInp.insertAdjacentElement('afterend', wrap);
      syncActive();
    }
  };

  const obs = new MutationObserver(() => applyEnhancements());
  obs.observe(dcBody, { childList: true, subtree: true });
  applyEnhancements();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDailyCheckinSleepEnhancer);
} else {
  initDailyCheckinSleepEnhancer();
}

/* --- Умный анализатор сна (выбирает ровно 3 главных совета) --- */
function buildSleepInsights(dateKey, norm) {
  const all = Array.isArray(state.sleep) ? state.sleep : [];
  const dayRecs = all.filter(s => s.date === dateKey);
  const dayMain = dayRecs.filter(s => !isNapRecord(s));
  const dayNaps = dayRecs.filter(s => isNapRecord(s));

  const dayTotal = Number(dayRecs.reduce((a, s) => a + Number(s.hours || 0), 0).toFixed(1));
  const dayNapHours = Number(dayNaps.reduce((a, s) => a + Number(s.hours || 0), 0).toFixed(1));

  const last7Keys = getLastNDays(7);
  const recs7 = all.filter(s => last7Keys.includes(s.date));
  const main7 = recs7.filter(s => !isNapRecord(s));
  const naps7 = recs7.filter(s => isNapRecord(s));

  const dayTotals7 = last7Keys.map(k => {
    const arr = all.filter(s => s.date === k);
    return arr.reduce((a, s) => a + Number(s.hours || 0), 0);
  }).filter(h => h > 0);

  const avg7 = dayTotals7.length
    ? Number((dayTotals7.reduce((a, b) => a + b, 0) / dayTotals7.length).toFixed(1))
    : null;

  const bedOffsets = main7.map(s => bedtimeToOffset(s.bedTime)).filter(v => v !== null);
  const wakeMins = main7.map(s => timeToMinutes(s.wakeTime)).filter(v => v !== null);

  const avgBedOffset = bedOffsets.length
    ? bedOffsets.reduce((a, b) => a + b, 0) / bedOffsets.length
    : null;
  const avgWakeMin = wakeMins.length
    ? wakeMins.reduce((a, b) => a + b, 0) / wakeMins.length
    : null;

  const bedSpreadMin = bedOffsets.length >= 2
    ? (Math.max(...bedOffsets) - Math.min(...bedOffsets))
    : 0;
  const wakeSpreadMin = wakeMins.length >= 2
    ? (Math.max(...wakeMins) - Math.min(...wakeMins))
    : 0;

  const tips = [];

  if (dayTotal > 0 && dayTotal < norm.min) {
    const deficit = Number((norm.min - dayTotal).toFixed(1));
    tips.push({
      prio: 95,
      badge: 'Недосып',
      title: `Не хватило ${deficit} ч до нормы`,
      text: `За ${prettyDate(dateKey)} набралось ${dayTotal} ч (норма ${norm.label}). Постарайтесь лечь сегодня на 30–45 минут раньше, чтобы не копить долг сна.`
    });
  } else if (dayTotal > norm.max + 0.5) {
    tips.push({
      prio: 72,
      badge: 'Пересып',
      title: `Сон выше нормы (${dayTotal} ч)`,
      text: `Избыток сна часто даёт ощущение вялости днём. Если это разовое восстановление — нормально, но лучше держать подъём в одно время.`
    });
  } else if (avg7 !== null && avg7 < norm.min) {
    tips.push({
      prio: 90,
      badge: 'Тренд 7 дней',
      title: `Средний сон за неделю — ${avg7} ч`,
      text: `Хронический недосып снижает концентрацию и усиливает тягу к сладкому. Добавьте хотя бы +30 минут к ночному сну.`
    });
  }

  const latestMain = dayMain[0] || main7[0];
  const latestBedOff = latestMain ? bedtimeToOffset(latestMain.bedTime) : null;
  if (avgBedOffset !== null && avgBedOffset >= 30) {
    tips.push({
      prio: 88,
      badge: 'Отбой',
      title: `Поздний отбой (ср. ${minutesToTimeStr(avgBedOffset)})`,
      text: `При засыпании после полуночи сокращается фаза глубокого сна. Сдвигайте отбой плавно — по 15–20 минут раньше каждые 2–3 дня.`
    });
  } else if (latestBedOff !== null && latestBedOff >= 60) {
    tips.push({
      prio: 82,
      badge: 'Отбой',
      title: `Поздно уснули (${latestMain.bedTime})`,
      text: `Уберите яркий экран и уведомления за 40 минут до сна — мелатонин начёт вырабатываться быстрее.`
    });
  }

  const lateNap = dayNaps.find(s => {
    const wm = timeToMinutes(s.wakeTime);
    return wm !== null && wm >= 17 * 60;
  }) || naps7.find(s => {
    const wm = timeToMinutes(s.wakeTime);
    return wm !== null && wm >= 17 * 60;
  });

  if (lateNap) {
    tips.push({
      prio: 86,
      badge: 'Дневной сон',
      title: `Поздний дневной сон (до ${lateNap.wakeTime})`,
      text: `Дневной сон после 16:00–17:00 сбивает вечернее давление сна и мешает уснуть вовремя. Оптимальное окно — с 13:00 до 15:30.`
    });
  } else if (dayNapHours > 1.2) {
    tips.push({
      prio: 80,
      badge: 'Дневной сон',
      title: `Долгий дневной сон (${dayNapHours} ч)`,
      text: `После 40+ минут мозг уходит в глубокую фазу, из-за чего после пробуждения чувствуется разбитость. Идеально — 20–30 минут (power nap).`
    });
  } else if (dayNaps.length > 0 && dayNapHours <= 0.7) {
    tips.push({
      prio: 55,
      badge: 'Дневной сон',
      title: `Грамотный дневной сон (${Math.round(dayNapHours * 60)} мин)`,
      text: `Короткий сон 20–30 минут перезагружает память и внимание, не ломая ночной режим.`
    });
  }

  if (wakeSpreadMin >= 120) {
    tips.push({
      prio: 84,
      badge: 'Режим',
      title: `Плавает время подъёма (разброс ${Math.round(wakeSpreadMin / 60 * 10) / 10} ч)`,
      text: `Фиксированное время подъёма — главный якорь циркадных ритмов. Старайтесь вставать в коридоре ±45 минут даже в выходные.`
    });
  } else if (bedSpreadMin >= 120) {
    tips.push({
      prio: 78,
      badge: 'Режим',
      title: `Разброс отбоя — ${Math.round(bedSpreadMin / 60 * 10) / 10} ч`,
      text: `Стабильное время отбоя помогает засыпать за 10–15 минут без прокручивания мыслей.`
    });
  }

  const broken7 = recs7.filter(s => s.quality === 'Разбито').length;
  if (broken7 >= 2) {
    tips.push({
      prio: 85,
      badge: 'Качество',
      title: `Частая разбитость утром (${broken7}× за 7 дн.)`,
      text: `Даже при нормальной длительности сон может быть поверхностным. Проверьте проветривание (18–20 °C), кофеин после 15:00 и плотный ужин.`
    });
  }

  if (dayTotal >= norm.min && dayTotal <= norm.max) {
    tips.push({
      prio: 60,
      badge: 'Норма',
      title: `Отличное восстановление (${dayTotal} ч)`,
      text: `Вы попали в свою целевую норму (${norm.label}). Закрепите результат стабильным подъёмом завтра.`
    });
  }

  const fallbacks = [
    {
      prio: 20,
      badge: 'Режим',
      title: 'Якорь пробуждения',
      text: `Ваша норма (${norm.group}): ${norm.label}. Старайтесь просыпаться в одно и то же время — организм сам подстроит вечернюю сонливость.`
    },
    {
      prio: 15,
      badge: 'Дневной сон',
      title: 'Правило 20 минут',
      text: 'Если клонит в сон днём — спите 20–30 минут до 16:00. Более долгий или поздний сон ухудшает ночное засыпание.'
    },
    {
      prio: 10,
      badge: 'Гигиена сна',
      title: 'Прохлада и темнота',
      text: 'Проветренная комната (18–20 °C) и отсутствие кофеина за 6 часов до сна ощутимо повышают долю глубокого сна.'
    }
  ];

  tips.sort((a, b) => b.prio - a.prio);
  const result = tips.slice(0, 3);
  for (let i = 0; i < fallbacks.length && result.length < 3; i++) {
    if (!result.some(t => t.badge === fallbacks[i].badge)) {
      result.push(fallbacks[i]);
    }
  }

  return {
    tips: result.slice(0, 3),
    avg7,
    avgBedStr: avgBedOffset !== null ? minutesToTimeStr(avgBedOffset) : '—',
    avgWakeStr: avgWakeMin !== null ? minutesToTimeStr(avgWakeMin) : '—',
    dayMainHours: Number(dayMain.reduce((a, s) => a + Number(s.hours || 0), 0).toFixed(1)),
    dayNapHours
  };
}

function renderSleepSphere() {
  const hasPro = typeof LifeSleepPro !== 'undefined';
  const norm = getEffectiveSleepNorm();
  const dayList = (state.sleep || []).filter(s => s.date === selectedDate);
  const dayTotal = Number(dayList.reduce((a, s) => a + Number(s.hours || 0), 0).toFixed(1));
  const ev = getSleepEval(dayTotal, norm);
  const analysis = buildSleepInsights(selectedDate, norm);

  const heroEl = document.getElementById('sleep-hero-card');
  if (heroEl) {
    let subTxt = prettyDate(selectedDate);
    if (analysis.dayMainHours > 0 && analysis.dayNapHours > 0) {
      subTxt += ` • ночь ${analysis.dayMainHours} ч + день ${analysis.dayNapHours} ч`;
    } else if (dayList.length > 1) {
      subTxt += ` • ${dayList.length} сна за день`;
    }
    heroEl.innerHTML = `
      <div class="sleep-hero-top">
        <div>
          <div class="item-sub">${esc(subTxt)}</div>
          <div class="sleep-dur-val">${dayTotal > 0 ? (dayTotal + ' ч') : '—'}</div>
        </div>
        <span class="sleep-eval-badge ${ev.cls}">${esc(ev.label)}</span>
      </div>
      <div class="fin-kpis">
        <div class="fk-box"><span>Ср. 7 дн.</span><b style="color:var(--blue)">${analysis.avg7 !== null ? (analysis.avg7 + ' ч') : '—'}</b></div>
        <div class="fk-box"><span>Ср. отбой</span><b>${esc(analysis.avgBedStr)}</b></div>
        <div class="fk-box"><span>Ср. подъём</span><b>${esc(analysis.avgWakeStr)}</b></div>
      </div>
    `;
  }

  const proWrap = document.getElementById('sleep-pro-sections-wrap');
  if (proWrap) {
    proWrap.innerHTML = hasPro ? LifeSleepPro.renderProSections() : '';
  }

  const advEl = document.getElementById('sleep-advice-card');
  if (advEl) {
    advEl.innerHTML = `
      <div class="home-sec-head" style="margin-bottom:8px">
        <div class="item-title" style="font-size:15px">Анализ и советы</div>
        <span class="item-sub">норма ${esc(norm.label)}</span>
      </div>
      ${analysis.tips.map((t, idx) => `
        <div class="advice-box ctx" style="margin-bottom:${idx === analysis.tips.length - 1 ? '0' : '8px'}">
          <div class="advice-badge">${esc(t.badge)}</div>
          <div class="advice-title">${esc(t.title)}</div>
          <div class="advice-text">${esc(t.text)}</div>
        </div>
      `).join('')}
    `;
  }

  const listEl = document.getElementById('sleep-list');
  if (listEl) {
    const sorted = (state.sleep || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.id - a.id));
    listEl.innerHTML = sorted.length ? sorted.slice(0, 30).map(s => {
      const timeRange = (s.bedTime && s.wakeTime) ? `${s.bedTime}–${s.wakeTime}` : '';
      const nap = isNapRecord(s);
      const evItem = nap ? { label: 'Дневной', cls: 'blue' } : getSleepEval(s.hours, norm);
      const factorsHtml = hasPro ? LifeSleepPro.renderRecordFactorsHtml(s) : '';
      return `
        <div class="item" style="cursor:pointer" onclick="openSleepModal({ editId: ${s.id} })">
          <div class="item-main">
            <div class="item-title" style="font-size:14px">
              <span class="sleep-eval-badge sm ${evItem.cls}">${s.hours} ч</span>
              ${esc(prettyDate(s.date))}${nap ? ' <span class="item-sub" style="margin-left:4px">(дневной)</span>' : ''}
            </div>
            <div class="item-sub">${timeRange ? (timeRange + ' • ') : ''}${esc(s.quality || 'Нормально')}${s.note ? (' • ' + esc(s.note)) : ''}</div>
            ${factorsHtml}
          </div>
          <button class="del" onclick="event.stopPropagation(); delItem('sleep', ${s.id})">×</button>
        </div>
      `;
    }).join('') : '<div class="empty">Записей сна пока нет</div>';
  }
}
