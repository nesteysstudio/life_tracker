let editingSleepId = null;
let smQuality = 'Бодро';
let sleepAdviceOffset = 0;
let sleepShowAllAdvice = false;

const SLEEP_ADVICE_DB = {
  critical_low: [
    {
      title: 'Стратегический пауэр-нэп на 20 минут',
      text: 'Если есть возможность днём (строго до 15:00), поспите ровно 20 минут. Это снимет острую сонливость, но не даст провалиться в глубокий сон с тяжёлым пробуждением.'
    },
    {
      title: 'Правило 90 минут без кофеина с утра',
      text: 'Подождите 60–90 минут после подъёма перед первой чашкой кофе — дайте естественному кортизолу разбудить мозг, иначе к обеду накроет двойной энергетический откат.'
    },
    {
      title: 'Яркий дневной свет в первые 15 минут',
      text: 'Выйдите на балкон или подойдите к окну сразу после пробуждения. Естественный свет останавливает выработку мелатонина быстрее любого энергетика.'
    },
    {
      title: 'Осторожнее за рулём и в сложных решениях',
      text: 'При сне меньше 5 часов скорость реакции и концентрация снижаются как при лёгком опьянении. По возможности перенесите критически важные задачи и дальние поездки.'
    },
    {
      title: 'Не отсыпайтесь резким скачком',
      text: 'Сегодня вечером ложитесь на 1–1.5 часа раньше обычного, а не на 4 часа — слишком резкий сдвиг собьёт циркадный ритм на всю оставшуюся неделю.'
    },
    {
      title: 'Белок и вода вместо сладкого',
      text: 'После жёсткого недосыпа мозг требует быстрых углеводов ради дофамина, но сахар даст резкий скачок глюкозы и провал сил через час. Сделайте упор на белковый завтрак и воду.'
    }
  ],
  low: [
    {
      title: 'Комендантский час для кофеина за 9 часов до сна',
      text: 'После недосыпа хочется взбодриться кофе во второй половине дня, но кофеин блокирует аденозиновые рецепторы и урежет фазу глубокого сна следующей ночью.'
    },
    {
      title: 'Сдвиньте сегодняшний отбой на 30–45 минут',
      text: 'Не нужно менять режим радикально — даже полчаса дополнительного сна вернут полноценный цикл восстановления нервной системы.'
    },
    {
      title: 'Тёплый душ за 1 час до кровати',
      text: 'После горячей воды температура ядра тела начинает снижаться — это главный физиологический сигнал для мозга, что пора засыпать.'
    },
    {
      title: 'Уберите яркие экраны за 45 минут до сна',
      text: 'Синий спектр от смартфона подавляет выработку мелатонина. Переведите экран в тёплый режим или замените ленту на книгу или спокойное аудио.'
    },
    {
      title: 'Лёгкий ужин за 3 часа до отбоя',
      text: 'Тяжёлая еда поздно вечером заставляет ЖКТ работать ночью вместо полноценного восстановления мозга и мышц.'
    },
    {
      title: 'Ограничьте дневной сон до 25 минут',
      text: 'Долгий дневной сон «съест» накопленное давление сна к вечеру, и вечером вы снова не сможете уснуть вовремя.'
    }
  ],
  slightly_low: [
    {
      title: 'Не хватает буквально 20–40 минут',
      text: 'Ваш режим уже близок к норме. Поставьте вечерний будильник-напоминание «Пора готовиться ко сну» за 30 минут до желаемого времени отбоя.'
    },
    {
      title: 'Проветрите спальню перед сном',
      text: 'Оптимальная температура для глубокого сна — 18–20 °C. Прохладный воздух ускоряет засыпание и уменьшает количество ночных микропробуждений.'
    },
    {
      title: 'Выгрузите мысли в список задач вечером',
      text: 'Если перед сном в голове крутятся дела на завтра, запишите их в трекер до того, как лечь — мозг перестанет удерживать их в оперативной памяти.'
    },
    {
      title: 'Держите фиксированное время подъёма',
      text: 'Стабильный подъём важнее времени отбоя: если вставать в одно время 3–4 дня подряд, организм сам начнёт хотеть спать раньше.'
    },
    {
      title: 'Утренняя разминка на 5 минут',
      text: 'Лёгкая суставная гимнастика или контрастное умывание помогут быстрее сбросить остаточную сонливость.'
    }
  ],
  optimal: [
    {
      title: 'Эталонное попадание в норму',
      text: 'Мозг и гормональная система получили полноценный цикл восстановления. Постарайтесь удержать это же окно отбоя и подъёма завтра.'
    },
    {
      title: 'Используйте утренний пик энергии',
      text: 'В ближайшие 2–4 часа после качественного сна когнитивная продуктивность на максимуме — закройте самую сложную или «важную» задачу дня прямо сейчас.'
    },
    {
      title: 'Сохраняйте якорь пробуждения',
      text: 'Если вставать в это же время с разбросом не более ±30 минут даже в выходные, просыпаться без будильника станет привычкой.'
    },
    {
      title: 'Дневное движение усиливает глубокий сон',
      text: '30 минут активной ходьбы или тренировка днём увеличивают долю медленного восстановительного сна следующей ночью.'
    },
    {
      title: 'Полная темнота в комнате',
      text: 'Даже тусклые индикаторы техники или свет фонаря с улицы снижают качество глубоких фаз сна, хотя вы можете не просыпаться.'
    },
    {
      title: 'Стакан воды сразу после подъёма',
      text: 'За 7–8 часов сна организм теряет влагу через дыхание. Вода утром быстрее запускает обмен веществ и ясность мышления.'
    }
  ],
  slightly_high: [
    {
      title: 'Восстановительный отсып или лишний цикл?',
      text: 'Если накануне был недосып или тяжёлая физическая нагрузка, такой сон — нормальная компенсация организма.'
    },
    {
      title: 'Осторожно с инерцией сна',
      text: 'Сон дольше 9.5 часов часто вызывает лёгкую заторможенность в первые пару часов. Выйдите на яркий дневной свет и сделайте разминку.'
    },
    {
      title: 'Не засиживайтесь сегодня вечером',
      text: 'Поздний подъём сдвигает вечернюю сонливость. Постарайтесь лечь в привычное время, чтобы не сбить режим рабочей недели.'
    },
    {
      title: 'Избегайте «социального джетлага»',
      text: 'Долгий отсып на выходных по эффекту для биоритмов похож на перелёт в другой часовой пояс — в понедельник вставать будет заметно тяжелее.'
    },
    {
      title: 'Восполните водный баланс',
      text: 'После продолжительного сна часто возникает лёгкое обезвоживание, которое ощущается как вялость и тяжесть в голове.'
    }
  ],
  high: [
    {
      title: 'Почему после 10+ часов сна нет бодрости',
      text: 'Избыток сна нарушает баланс серотонина и сбивает внутренние часы, из-за чего голова может оставаться «ватной» весь день.'
    },
    {
      title: 'Обратите внимание на скрытую усталость',
      text: 'Регулярная потребность спать больше 10 часов у взрослого может говорить о накопленном стрессе, дефиците витамина D/железа или начале простуды.'
    },
    {
      title: 'Обойдитесь без дневного сна сегодня',
      text: 'Чтобы вечером удалось уснуть в нормальное время, сегодня лучше не ложиться спать днём.'
    },
    {
      title: 'Прогулка на свежем воздухе',
      text: 'Активная ходьба днём поможет быстрее разогнать кровообращение и выровнять циркадный ритм после затяжного сна.'
    },
    {
      title: 'Ставьте ограничительный будильник',
      text: 'Даже в выходной день старайтесь не спать дольше чем на 1–1.5 часа сверх своего обычного буднего подъёма.'
    }
  ]
};

/* --- Утилиты расчёта времени сна --- */
function parseTimeToMinutes(hhmm) {
  if (!hhmm || typeof hhmm !== 'string' || !hhmm.includes(':')) return null;
  const parts = hhmm.split(':').map(Number);
  if (isNaN(parts[0]) || isNaN(parts[1])) return null;
  return parts[0] * 60 + parts[1];
}

function calcSleepMinutes(bedTime, wakeTime) {
  const b = parseTimeToMinutes(bedTime);
  const w = parseTimeToMinutes(wakeTime);
  if (b === null || w === null) return null;
  let diff = w - b;
  if (diff <= 0) diff += 1440;
  return diff;
}

function formatDurationMin(totalMin) {
  const min = Math.max(0, Math.round(Number(totalMin || 0)));
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (m === 0) return h + ' ч';
  return h + ' ч ' + m + ' мин';
}

function formatSleepEntryDuration(s) {
  if (s && s.durationMin) return formatDurationMin(s.durationMin);
  const hrs = Number((s && s.hours) || 0);
  return formatDurationMin(Math.round(hrs * 60));
}

function evaluateSleep(hours, norm) {
  const h = Number(hours || 0);
  const n = norm || getHealthySleepNorm(state.settings.age);

  if (h < 5) {
    return { code: 'critical_low', label: 'Очень мало (критично)', short: 'Очень мало', badgeCls: 'danger' };
  }
  if (h < n.min - 0.75) {
    return { code: 'low', label: 'Мало (недосып)', short: 'Мало', badgeCls: 'amber' };
  }
  if (h < n.min) {
    return { code: 'slightly_low', label: 'Неплохо (чуть меньше нормы)', short: 'Неплохо', badgeCls: 'blue' };
  }
  if (h <= n.max) {
    return { code: 'optimal', label: 'Отлично (здоровая норма)', short: 'Норма', badgeCls: 'mint' };
  }
  if (h <= n.max + 1.5) {
    return { code: 'slightly_high', label: 'Многовато (выше нормы)', short: 'Многовато', badgeCls: 'purple' };
  }
  return { code: 'high', label: 'Слишком много (пересып)', short: 'Много', badgeCls: 'amber' };
}

/* --- Шторка добавления и редактирования сна --- */
function setSmQuality(q) {
  smQuality = q;
  ['Бодро', 'Нормально', 'Разбито'].forEach((val, idx) => {
    const btn = document.getElementById('sq-' + idx);
    if (btn) btn.classList.toggle('active', val === q);
  });
}

function setSmBedPreset(timeStr) {
  const el = document.getElementById('sm-bed');
  if (el) {
    el.value = timeStr;
    updateSleepPreview();
  }
}

function setSmWakePreset(timeStr) {
  const el = document.getElementById('sm-wake');
  if (el) {
    el.value = timeStr;
    updateSleepPreview();
  }
}

function updateSleepPreview() {
  const box = document.getElementById('sm-live-preview');
  if (!box) return;
  const bed = document.getElementById('sm-bed').value;
  const wake = document.getElementById('sm-wake').value;
  const mins = calcSleepMinutes(bed, wake);

  if (mins === null || mins <= 0 || mins > 1200) {
    box.innerHTML = `<span class="item-sub">Укажите корректное время отбоя и подъёма</span>`;
    return;
  }

  const hours = Number((mins / 60).toFixed(2));
  const norm = getHealthySleepNorm(state.settings.age);
  const ev = evaluateSleep(hours, norm);

  box.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
      <div>
        <div class="item-sub">Длительность сна (норма ${esc(norm.label)})</div>
        <div style="font-size:18px;font-weight:800;margin-top:2px">${esc(formatDurationMin(mins))}</div>
      </div>
      <span class="sleep-eval-badge ${ev.badgeCls}">${esc(ev.label)}</span>
    </div>
  `;
}

function openSleepModal(dateOverride) {
  editingSleepId = null;
  const qm = document.getElementById('quick-modal');
  if (qm) qm.classList.remove('open');

  const lastSleep = state.sleep[0];
  document.getElementById('sm-modal-title').textContent = 'Записать сон';
  document.getElementById('sm-submit-btn').textContent = 'Сохранить сон';
  document.getElementById('sm-date').value = dateOverride || selectedDate || todayStr();
  document.getElementById('sm-bed').value = (lastSleep && lastSleep.bedTime) ? lastSleep.bedTime : '23:30';
  document.getElementById('sm-wake').value = (lastSleep && lastSleep.wakeTime) ? lastSleep.wakeTime : '07:30';
  document.getElementById('sm-note').value = '';
  setSmQuality('Бодро');
  updateSleepPreview();

  document.getElementById('sleep-modal').classList.add('open');
}

function openEditSleepModal(id) {
  const s = state.sleep.find(x => x.id === id);
  if (!s) return;
  editingSleepId = id;

  document.getElementById('sm-modal-title').textContent = 'Редактировать сон';
  document.getElementById('sm-submit-btn').textContent = 'Сохранить изменения';
  document.getElementById('sm-date').value = s.date || selectedDate || todayStr();
  document.getElementById('sm-bed').value = s.bedTime || '23:30';
  document.getElementById('sm-wake').value = s.wakeTime || '07:30';
  document.getElementById('sm-note').value = s.note || '';

  const qMap = { 'Отлично': 'Бодро', 'Бодро': 'Бодро', 'Нормально': 'Нормально', 'Плохо': 'Разбито', 'Разбито': 'Разбито' };
  setSmQuality(qMap[s.quality] || 'Нормально');
  updateSleepPreview();

  document.getElementById('sleep-modal').classList.add('open');
}

function closeSleepModal() {
  editingSleepId = null;
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  document.getElementById('sleep-modal').classList.remove('open');
}

function saveSleepFromModal() {
  const date = document.getElementById('sm-date').value || selectedDate || todayStr();
  const bedTime = document.getElementById('sm-bed').value;
  const wakeTime = document.getElementById('sm-wake').value;
  const note = document.getElementById('sm-note').value.trim();

  const mins = calcSleepMinutes(bedTime, wakeTime);
  if (mins === null || mins <= 0 || mins > 1200) {
    showToast('Проверьте время отбоя и подъёма');
    return;
  }

  const hours = Number((mins / 60).toFixed(2));
  sleepAdviceOffset = 0;

  if (editingSleepId !== null) {
    const item = state.sleep.find(x => x.id === editingSleepId);
    if (item) {
      item.date = date;
      item.bedTime = bedTime;
      item.wakeTime = wakeTime;
      item.hours = hours;
      item.durationMin = mins;
      item.quality = smQuality;
      item.note = note;
    }
    closeSleepModal();
    haptic('success');
    saveAndRender();
    showToast('Запись сна обновлена');
    return;
  }

  state.sleep.unshift({
    id: Date.now(),
    date,
    bedTime,
    wakeTime,
    hours,
    durationMin: mins,
    quality: smQuality,
    note,
    source: 'manual'
  });

  closeSleepModal();
  haptic('success');
  saveAndRender();
  showToast('Сон сохранён: ' + formatDurationMin(mins));
}

function nextSleepAdvice() {
  sleepAdviceOffset++;
  haptic('light');
  renderSleepSphere();
}

function toggleAllSleepAdvice() {
  sleepShowAllAdvice = !sleepShowAllAdvice;
  haptic('light');
  renderSleepSphere();
}

/* --- Контекстный генератор рекомендаций --- */
function buildContextTips(targetSleep, last7Sleeps, norm) {
  const extra = [];
  if (!targetSleep) return extra;

  if (targetSleep.bedTime) {
    const bMin = parseTimeToMinutes(targetSleep.bedTime);
    if (bMin !== null && bMin >= 60 && bMin < 360) {
      extra.push({
        badge: 'Поздний отбой (' + targetSleep.bedTime + ')',
        title: 'Сдвиг мелатонинового окна',
        text: 'Даже при нормальной длительности сон после 01:00 ночи содержит меньше глубоких фаз, так как пик выработки мелатонина приходится на 23:00–02:00. Попробуйте сдвигать отбой на 15–20 минут раньше каждые пару дней.'
      });
    } else if (bMin !== null && bMin >= 1320 && bMin <= 1410 && targetSleep.hours >= norm.min) {
      extra.push({
        badge: 'Идеальное окно отбоя (' + targetSleep.bedTime + ')',
        title: 'Попадание в циркадный пик',
        text: 'Отбой между 22:00 и 23:30 совпадает с естественным выбросом мелатонина — в это время организм быстрее всего восстанавливает нервную систему.'
      });
    }
  }

  if ((targetSleep.quality === 'Разбито' || targetSleep.quality === 'Плохо') && targetSleep.hours >= norm.min && targetSleep.hours <= norm.max) {
    extra.push({
      badge: 'Норма часов, но тяжёлый подъём',
      title: 'Пробуждение посреди глубокой фазы',
      text: 'По длительности сна хватило, но будильник мог сработать в фазе медленного сна (цикл длится ~90 минут). Попробуйте сдвинуть будильник на 15–20 минут раньше или позже.'
    });
  }

  if (last7Sleeps.length >= 3) {
    const avg7 = last7Sleeps.reduce((a, s) => a + Number(s.hours || 0), 0) / last7Sleeps.length;
    if (avg7 < norm.min - 0.3) {
      const deficitH = ((norm.min - avg7) * last7Sleeps.length).toFixed(1);
      extra.push({
        badge: 'Тренд за 7 дней: ср. ' + avg7.toFixed(1) + ' ч',
        title: 'Накопленный сонный долг (~' + deficitH + ' ч)',
        text: 'Хронический недобор снижает стрессоустойчивость и скорость принятия решений. Добавьте по +40 минут сна в ближайшие 3 ночи, чтобы закрыть дефицит без сбоя режима.'
      });
    }

    const wakeMins = last7Sleeps.map(s => parseTimeToMinutes(s.wakeTime)).filter(x => x !== null);
    if (wakeMins.length >= 3) {
      const spread = Math.max(...wakeMins) - Math.min(...wakeMins);
      if (spread >= 120) {
        extra.push({
          badge: 'Разброс подъёмов: ' + formatDurationMin(spread),
          title: 'Нестабильный график пробуждения',
          text: 'Когда время подъёма гуляет на 2 часа и больше, внутренние часы не понимают, когда запускать выработку гормонов бодрости. Стабилизируйте утренний подъём в пределах 45 минут.'
        });
      }
    }
  }

  return extra;
}

/* --- Статистика сна --- */
function getSleepWeeklyStats(norm) {
  const last7 = getLastNDays(7);
  const s7 = state.sleep.filter(s => last7.includes(s.date));
  if (!s7.length) {
    return { count: 0, avgLabel: '—', avgBed: '—', balanceLabel: '—', balanceCls: '' };
  }

  const totalHours = s7.reduce((a, s) => a + Number(s.hours || 0), 0);
  const avgHours = totalHours / s7.length;
  const avgLabel = formatDurationMin(Math.round(avgHours * 60));

  const bedMins = s7
    .map(s => parseTimeToMinutes(s.bedTime))
    .filter(x => x !== null)
    .map(m => (m < 720 ? m + 1440 : m));

  let avgBed = '—';
  if (bedMins.length) {
    const meanBed = Math.round(bedMins.reduce((a, b) => a + b, 0) / bedMins.length) % 1440;
    const hh = String(Math.floor(meanBed / 60)).padStart(2, '0');
    const mm = String(meanBed % 60).padStart(2, '0');
    avgBed = hh + ':' + mm;
  }

  const diffMin = Math.round((totalHours - norm.min * s7.length) * 60);
  let balanceLabel = 'в норме';
  let balanceCls = 'inc';
  if (diffMin < -15) {
    balanceLabel = '−' + formatDurationMin(Math.abs(diffMin));
    balanceCls = 'exp';
  } else if (diffMin > 15) {
    balanceLabel = '+' + formatDurationMin(diffMin);
    balanceCls = 'inc';
  }

  return { count: s7.length, avgLabel, avgBed, balanceLabel, balanceCls };
}

/* --- Главный рендер сферы Сон --- */
function renderSleepSphere() {
  const norm = getHealthySleepNorm(state.settings.age);
  const last7 = getLastNDays(7);
  const s7 = state.sleep.filter(s => last7.includes(s.date));
  const wStats = getSleepWeeklyStats(norm);

  const targetSleep = state.sleep.find(s => s.date === selectedDate) || state.sleep[0] || null;
  const ev = targetSleep ? evaluateSleep(targetSleep.hours, norm) : null;

  const heroEl = document.getElementById('sleep-hero-card');
  if (heroEl) {
    if (targetSleep) {
      const timeRange = (targetSleep.bedTime && targetSleep.wakeTime)
        ? (targetSleep.bedTime + ' → ' + targetSleep.wakeTime + ' • ')
        : '';
      heroEl.innerHTML = `
        <div class="sleep-hero-top">
          <div>
            <div class="item-sub">${esc(prettyDate(targetSleep.date))} • норма ${esc(norm.label)}</div>
            <div class="sleep-dur-val">${esc(formatSleepEntryDuration(targetSleep))}</div>
            <div class="item-sub" style="margin-top:3px">${esc(timeRange)}Самочувствие: <b>${esc(targetSleep.quality || 'Нормально')}</b></div>
          </div>
          <span class="sleep-eval-badge ${ev.badgeCls}">${esc(ev.label)}</span>
        </div>
        <div class="fin-kpis">
          <div class="fk-box">
            <span>Средний (7 дн.)</span>
            <b>${esc(wStats.avgLabel)}</b>
          </div>
          <div class="fk-box">
            <span>Средний отбой</span>
            <b>${esc(wStats.avgBed)}</b>
          </div>
          <div class="fk-box">
            <span>Баланс к норме</span>
            <b class="${wStats.balanceCls}">${esc(wStats.balanceLabel)}</b>
          </div>
        </div>
      `;
    } else {
      heroEl.innerHTML = `
        <div class="item" style="padding:2px 0">
          <div class="item-main">
            <div class="item-title" style="font-size:15px">Ваша норма здорового сна</div>
            <div class="item-sub">Возрастная группа (${esc(norm.group)}): <b>${esc(norm.label)}</b>. Запишите первый сон, чтобы получить оценку и рекомендации.</div>
          </div>
        </div>
      `;
    }
  }

  const advEl = document.getElementById('sleep-advice-card');
  if (advEl) {
    const code = ev ? ev.code : 'optimal';
    const pool = SLEEP_ADVICE_DB[code] || SLEEP_ADVICE_DB.optimal;
    const contextTips = buildContextTips(targetSleep, s7, norm);

    const displayedPrimary = sleepShowAllAdvice
      ? pool
      : [pool[sleepAdviceOffset % pool.length]];

    advEl.innerHTML = `
      <div class="home-sec-head" style="margin-bottom:8px">
        <div class="item-title" style="font-size:15px">${targetSleep ? 'Рекомендации под ваш сон' : 'Базовые правила здорового сна'}</div>
        <button class="link-btn" onclick="nextSleepAdvice()">Ещё совет ↻</button>
      </div>

      ${displayedPrimary.map(item => `
        <div class="advice-box">
          <div class="advice-title">${esc(item.title)}</div>
          <div class="advice-text">${esc(item.text)}</div>
        </div>
      `).join('')}

      ${contextTips.map(c => `
        <div class="advice-box ctx">
          <div class="advice-badge">${esc(c.badge)}</div>
          <div class="advice-title">${esc(c.title)}</div>
          <div class="advice-text">${esc(c.text)}</div>
        </div>
      `).join('')}

      <button class="qdate-btn" style="width:100%;margin-top:6px;text-align:center" onclick="toggleAllSleepAdvice()">
        ${sleepShowAllAdvice ? 'Свернуть список советов ▲' : ('Показать все советы для этого случая (' + pool.length + ') ▼')}
      </button>
    `;
  }

  const sEl = document.getElementById('sleep-list');
  if (sEl) {
    sEl.innerHTML = state.sleep.length ? state.sleep.map(s => {
      const itemEv = evaluateSleep(s.hours, norm);
      const timeTxt = (s.bedTime && s.wakeTime) ? (s.bedTime + ' → ' + s.wakeTime + ' • ') : '';
      return `
        <div class="item">
          <div class="item-main" style="cursor:pointer" onclick="openEditSleepModal(${s.id})">
            <div class="item-title">
              <span class="sleep-eval-badge sm ${itemEv.badgeCls}">${esc(itemEv.short)}</span>
              ${esc(formatSleepEntryDuration(s))}
            </div>
            <div class="item-sub">${esc(prettyDate(s.date))} • ${esc(timeTxt)}${esc(s.quality || 'Нормально')}${s.note ? ' • ' + esc(s.note) : ''}</div>
          </div>
          <button class="del" onclick="delItem('sleep', ${s.id})">×</button>
        </div>
      `;
    }).join('') : '<div class="empty">Записей сна пока нет</div>';
  }
}
