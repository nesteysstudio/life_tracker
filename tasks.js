let tasksMode = 'day'; // 'day' | 'habits' | 'matrix'
let expandedTaskId = null;
let quickDraft = { quadrant: 4, period: 'day' };

const QUADRANTS = {
  1: { short: 'Q1', label: 'Срочно и важно', hint: 'Сделать сейчас', color: 'danger' },
  2: { short: 'Q2', label: 'Важно, не срочно', hint: 'Запланировать', color: 'amber' },
  3: { short: 'Q3', label: 'Срочно, мелкое', hint: 'Быстро закрыть', color: 'blue' },
  4: { short: 'Q4', label: 'Обычные / Потом', hint: 'Если есть время', color: 'muted' }
};

function setTasksMode(mode) {
  tasksMode = mode;
  ['day', 'habits', 'matrix'].forEach(m => {
    document.getElementById('tm-' + m).classList.toggle('active', m === mode);
    document.getElementById('tasks-panel-' + m).style.display = (m === mode) ? 'block' : 'none';
  });
  renderTasksSection();
}

/* --- Умный парсер текста (Todoist / Singularity стиль) --- */
function parseSmartTask(rawText, defaults) {
  let text = String(rawText || '').trim();
  let quadrant = defaults.quadrant || 4;
  let period = defaults.period || 'day';
  let date = defaults.date || selectedDate;
  let tag = defaults.tag || '';

  const prioMatch = text.match(/(?:^|\s)!([1-4])(?=\s|$)/);
  if (prioMatch) {
    quadrant = Number(prioMatch[1]);
    text = text.replace(prioMatch[0], ' ');
  }

  const tagMatch = text.match(/(?:^|\s)#([а-яА-ЯёЁa-zA-Z0-9_-]+)/);
  if (tagMatch) {
    tag = tagMatch[1];
    text = text.replace(tagMatch[0], ' ');
  }

  if (/(?:^|\s)завтра(?=\s|$)/i.test(text)) {
    date = shiftDateKey(todayStr(), 1);
    text = text.replace(/(?:^|\s)завтра(?=\s|$)/i, ' ');
  } else if (/(?:^|\s)сегодня(?=\s|$)/i.test(text)) {
    date = todayStr();
    text = text.replace(/(?:^|\s)сегодня(?=\s|$)/i, ' ');
  }

  if (/(?:^|\s)вечером(?=\s|$)/i.test(text)) {
    period = 'evening';
    text = text.replace(/(?:^|\s)вечером(?=\s|$)/i, ' ');
  }

  text = text.replace(/\s+/g, ' ').trim();
  return { text, quadrant, period, date, tag };
}

function setQuickQuadrant(q) {
  quickDraft.quadrant = (quickDraft.quadrant === q) ? 4 : q;
  updateQuickChips();
}

function toggleQuickPeriod() {
  quickDraft.period = quickDraft.period === 'evening' ? 'day' : 'evening';
  updateQuickChips();
}

function updateQuickChips() {
  [1, 2, 3].forEach(q => {
    const el = document.getElementById('chip-q' + q);
    if (el) el.classList.toggle('active', quickDraft.quadrant === q);
  });
  const pEl = document.getElementById('chip-period');
  if (pEl) {
    pEl.classList.toggle('active', quickDraft.period === 'evening');
    pEl.textContent = quickDraft.period === 'evening' ? '🌙 На вечер' : '☀️ Днём';
  }
}

function createTaskObj(parsed) {
  return {
    id: Date.now() + Math.floor(Math.random() * 1000),
    date: parsed.date,
    text: parsed.text,
    done: false,
    quadrant: parsed.quadrant,
    period: parsed.period,
    tag: parsed.tag,
    subtasks: [],
    focusSec: 0
  };
}

function addQuickTask() {
  const inp = document.getElementById('quick-task-input');
  const parsed = parseSmartTask(inp.value, {
    quadrant: quickDraft.quadrant,
    period: quickDraft.period,
    date: selectedDate
  });
  if (!parsed.text) return;

  state.tasks.unshift(createTaskObj(parsed));
  inp.value = '';
  quickDraft = { quadrant: 4, period: 'day' };
  updateQuickChips();
  haptic('light');
  saveAndRender();
  showToast(parsed.date === selectedDate ? 'Задача добавлена' : 'Добавлено на ' + prettyDate(parsed.date));
}

function addTask() {
  const inp = document.getElementById('task-text');
  const qEl = document.getElementById('task-quadrant');
  const pEl = document.getElementById('task-period');
  const tEl = document.getElementById('task-tag');

  const parsed = parseSmartTask(inp.value, {
    quadrant: qEl ? Number(qEl.value) : 4,
    period: pEl ? pEl.value : 'day',
    tag: tEl ? tEl.value.trim().replace(/^#/, '') : '',
    date: selectedDate
  });
  if (!parsed.text) return;

  state.tasks.unshift(createTaskObj(parsed));
  inp.value = '';
  if (tEl) tEl.value = '';
  if (qEl) qEl.value = '4';
  if (pEl) pEl.value = 'day';
  closeModal();
  haptic('light');
  saveAndRender();
  showToast('Задача добавлена');
}

function openMatrixAdd(q) {
  openQuickModal('task');
  const qEl = document.getElementById('task-quadrant');
  if (qEl) qEl.value = String(q);
}

function toggleTask(id) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  t.done = !t.done;
  haptic(t.done ? 'success' : 'light');
  saveAndRender();
}

function toggleExpandTask(id) {
  expandedTaskId = (expandedTaskId === id) ? null : id;
  renderTasksSection();
}

function toggleTaskPeriod(id) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  t.period = (t.period === 'evening') ? 'day' : 'evening';
  saveAndRender();
}

function moveTaskToDate(id, newDate) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  t.date = newDate;
  saveAndRender();
  showToast('Перенесено на ' + prettyDate(newDate));
}

function moveAllOverdueToday() {
  const today = todayStr();
  let count = 0;
  state.tasks.forEach(t => {
    if (!t.done && t.date < today) {
      t.date = today;
      count++;
    }
  });
  if (count > 0) {
    haptic('success');
    saveAndRender();
    showToast('Перенесено задач: ' + count);
  }
}

function setTaskQuadrant(id, q) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  t.quadrant = q;
  saveAndRender();
}

/* --- Подзадачи (чек-листы) --- */
function addSubtask(taskId) {
  const inp = document.getElementById('sub-inp-' + taskId);
  if (!inp) return;
  const text = inp.value.trim();
  if (!text) return;
  const t = state.tasks.find(x => x.id === taskId);
  if (!t) return;
  if (!Array.isArray(t.subtasks)) t.subtasks = [];
  t.subtasks.push({ id: Date.now(), text, done: false });
  inp.value = '';
  saveAndRender();
}

function toggleSubtask(taskId, subId) {
  const t = state.tasks.find(x => x.id === taskId);
  if (!t || !Array.isArray(t.subtasks)) return;
  const s = t.subtasks.find(x => x.id === subId);
  if (!s) return;
  s.done = !s.done;
  haptic('light');
  saveAndRender();
}

function delSubtask(taskId, subId) {
  const t = state.tasks.find(x => x.id === taskId);
  if (!t || !Array.isArray(t.subtasks)) return;
  t.subtasks = t.subtasks.filter(x => x.id !== subId);
  saveAndRender();
}

/* --- Привычки и серии дней (Streaks) --- */
function isHabitScheduled(habit, dateKey) {
  if (habit.freq === 'weekdays') {
    const wd = parseDateKey(dateKey).getDay();
    return wd !== 0 && wd !== 6;
  }
  return true;
}

function getHabitStreak(habit) {
  const logs = habit.logs || {};
  let streak = 0;
  let cursor = todayStr();
  if (!logs[cursor]) cursor = shiftDateKey(cursor, -1);

  for (let i = 0; i < 365; i++) {
    const wd = parseDateKey(cursor).getDay();
    const isWeekend = (wd === 0 || wd === 6);
    if (logs[cursor]) {
      streak++;
    } else if (habit.freq === 'weekdays' && isWeekend) {
      // выходной не ломает будничную серию
    } else {
      break;
    }
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

function addHabit() {
  const inp = document.getElementById('habit-input');
  const freq = document.getElementById('habit-freq').value;
  const title = inp.value.trim();
  if (!title) return;
  state.habits.unshift({
    id: Date.now(),
    title,
    freq,
    logs: {}
  });
  inp.value = '';
  haptic('light');
  saveAndRender();
  showToast('Привычка добавлена');
}

function toggleHabitLog(id, dateKey) {
  const h = state.habits.find(x => x.id === id);
  if (!h) return;
  if (!h.logs) h.logs = {};
  if (h.logs[dateKey]) {
    delete h.logs[dateKey];
  } else {
    h.logs[dateKey] = true;
    haptic('success');
  }
  saveAndRender();
}

/* --- Таймер фокуса (Помодоро + Секундомер) --- */
let focusTimer = {
  taskId: null,
  mode: 'pomo25', // pomo25 | pomo15 | break5 | stopwatch
  durationSec: 1500,
  elapsedBeforePause: 0,
  startedAt: null,
  intervalId: null
};

function fmtFocusShort(sec) {
  if (!sec || sec < 1) return '';
  if (sec < 60) return sec + 'с';
  const m = Math.round(sec / 60);
  if (m < 60) return m + 'м';
  const h = Math.floor(m / 60);
  const rm = m % 60;
  return rm ? (h + 'ч ' + rm + 'м') : (h + 'ч');
}

function fmtClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return mm + ':' + ss;
}

function getTimerElapsed() {
  const live = focusTimer.startedAt ? Math.floor((Date.now() - focusTimer.startedAt) / 1000) : 0;
  return focusTimer.elapsedBeforePause + live;
}

function openFocusTimer(taskId) {
  focusTimer.taskId = taskId || null;
  const task = state.tasks.find(x => x.id === taskId);
  document.getElementById('focus-task-name').textContent = task ? task.text : 'Свободная сессия фокуса';
  updateFocusUI();
  document.getElementById('focus-modal').classList.add('open');
}

function closeFocusModal() {
  document.getElementById('focus-modal').classList.remove('open');
}

function setFocusMode(mode) {
  if (focusTimer.startedAt) toggleFocusRun();
  focusTimer.mode = mode;
  focusTimer.elapsedBeforePause = 0;
  focusTimer.durationSec = mode === 'pomo25' ? 1500 : mode === 'pomo15' ? 900 : mode === 'break5' ? 300 : 0;
  updateFocusUI();
}

function toggleFocusRun() {
  if (focusTimer.startedAt) {
    focusTimer.elapsedBeforePause = getTimerElapsed();
    focusTimer.startedAt = null;
    clearInterval(focusTimer.intervalId);
    focusTimer.intervalId = null;
  } else {
    focusTimer.startedAt = Date.now();
    focusTimer.intervalId = setInterval(tickFocus, 500);
    haptic('light');
  }
  updateFocusUI();
}

function resetFocusTimer() {
  if (focusTimer.intervalId) clearInterval(focusTimer.intervalId);
  focusTimer.intervalId = null;
  focusTimer.startedAt = null;
  focusTimer.elapsedBeforePause = 0;
  updateFocusUI();
}

function finishFocusSession() {
  const elapsed = getTimerElapsed();
  if (focusTimer.intervalId) clearInterval(focusTimer.intervalId);
  focusTimer.intervalId = null;
  focusTimer.startedAt = null;
  focusTimer.elapsedBeforePause = 0;

  if (focusTimer.taskId && focusTimer.mode !== 'break5' && elapsed >= 5) {
    const t = state.tasks.find(x => x.id === focusTimer.taskId);
    if (t) {
      t.focusSec = (t.focusSec || 0) + elapsed;
      haptic('success');
      saveAndRender();
      showToast('Записано в фокус: +' + fmtFocusShort(elapsed));
    }
  }
  updateFocusUI();
  closeFocusModal();
}

function tickFocus() {
  const elapsed = getTimerElapsed();
  if (focusTimer.mode !== 'stopwatch' && elapsed >= focusTimer.durationSec) {
    finishFocusSession();
    showToast(focusTimer.mode === 'break5' ? 'Перерыв окончен!' : 'Сессия фокуса завершена!');
    return;
  }
  updateFocusUI();
}

function updateFocusUI() {
  const elapsed = getTimerElapsed();
  const display = focusTimer.mode === 'stopwatch'
    ? fmtClock(elapsed)
    : fmtClock(Math.max(0, focusTimer.durationSec - elapsed));

  const dEl = document.getElementById('focus-display');
  if (dEl) dEl.textContent = display;

  const btn = document.getElementById('focus-start-btn');
  if (btn) btn.textContent = focusTimer.startedAt ? 'Пауза' : (elapsed > 0 ? 'Продолжить' : 'Старт');

  ['pomo25', 'pomo15', 'break5', 'stopwatch'].forEach(m => {
    const el = document.getElementById('fm-' + m);
    if (el) el.classList.toggle('active', focusTimer.mode === m);
  });
}

/* --- Отрисовка карточки задачи --- */
function renderTaskCard(t) {
  const q = t.quadrant || 4;
  const subs = Array.isArray(t.subtasks) ? t.subtasks : [];
  const subDone = subs.filter(s => s.done).length;
  const isExp = expandedTaskId === t.id;
  const tomorrow = shiftDateKey(todayStr(), 1);

  const metaParts = [];
  if (t.tag) metaParts.push('<span class="t-tag">#' + esc(t.tag) + '</span>');
  if (subs.length) metaParts.push('<span>✓ ' + subDone + '/' + subs.length + '</span>');
  if (t.focusSec >= 5) metaParts.push('<span class="t-focus">⏱ ' + fmtFocusShort(t.focusSec) + '</span>');
  if (t.date !== selectedDate) metaParts.push('<span>' + esc(prettyDate(t.date)) + '</span>');

  return `
    <div class="task-card q-${q} ${isExp ? 'expanded' : ''}">
      <div class="task-row">
        <button class="check p-${q} ${t.done ? 'checked' : ''}" onclick="toggleTask(${t.id})">${t.done ? '✓' : ''}</button>
        <div class="item-main" onclick="toggleExpandTask(${t.id})">
          <div class="item-title ${t.done ? 'done' : ''}">${esc(t.text)}</div>
          ${metaParts.length ? '<div class="task-meta">' + metaParts.join(' · ') + '</div>' : ''}
        </div>
        ${!t.done ? `<button class="play-btn" onclick="openFocusTimer(${t.id})" aria-label="Фокус">▶</button>` : ''}
        <button class="del" onclick="delItem('tasks', ${t.id})">×</button>
      </div>
      ${isExp ? `
        <div class="task-drawer">
          <div class="sub-list">
            ${subs.map(s => `
              <div class="sub-item">
                <button class="sub-check ${s.done ? 'checked' : ''}" onclick="toggleSubtask(${t.id}, ${s.id})">${s.done ? '✓' : ''}</button>
                <span class="sub-text ${s.done ? 'done' : ''}">${esc(s.text)}</span>
                <button class="sub-del" onclick="delSubtask(${t.id}, ${s.id})">×</button>
              </div>
            `).join('')}
          </div>
          <div class="sub-add">
            <input id="sub-inp-${t.id}" type="text" placeholder="Добавить шаг (подзадачу)..." onkeydown="if(event.key==='Enter') addSubtask(${t.id})">
            <button onclick="addSubtask(${t.id})">+</button>
          </div>
          <div class="drawer-actions">
            <button class="pill-act" onclick="openFocusTimer(${t.id})">▶ Фокус</button>
            <button class="pill-act" onclick="toggleTaskPeriod(${t.id})">${t.period === 'evening' ? '☀️ На день' : '🌙 На вечер'}</button>
            <button class="pill-act" onclick="moveTaskToDate(${t.id}, '${tomorrow}')">→ Завтра</button>
          </div>
          <div class="drawer-q">
            ${[1, 2, 3, 4].map(n => `
              <button class="q-pill q-${n} ${q === n ? 'active' : ''}" onclick="setTaskQuadrant(${t.id}, ${n})">${QUADRANTS[n].short}</button>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

function renderTasksSection() {
  updateQuickChips();
  const today = todayStr();

  // 1. Вкладка ДЕНЬ
  const overdue = state.tasks.filter(t => !t.done && t.date < today);
  const ovEl = document.getElementById('tasks-overdue');
  if (overdue.length) {
    ovEl.style.display = 'block';
    ovEl.innerHTML = `
      <div class="overdue-head">
        <span>Просрочено: ${overdue.length}</span>
        <button onclick="moveAllOverdueToday()">Перенести на сегодня</button>
      </div>
      ${overdue.map(renderTaskCard).join('')}
    `;
  } else {
    ovEl.style.display = 'none';
    ovEl.innerHTML = '';
  }

  const dayAll = state.tasks
    .filter(t => t.date === selectedDate)
    .sort((a, b) => (a.quadrant || 4) - (b.quadrant || 4));

  const dayActive = dayAll.filter(t => !t.done && t.period !== 'evening');
  const eveActive = dayAll.filter(t => !t.done && t.period === 'evening');
  const doneList = dayAll.filter(t => t.done);

  document.getElementById('tasks-day-list').innerHTML = dayActive.length
    ? dayActive.map(renderTaskCard).join('')
    : '<div class="empty">На день задач нет — добавьте выше</div>';

  const eveWrap = document.getElementById('tasks-evening-wrap');
  if (eveActive.length) {
    eveWrap.style.display = 'block';
    document.getElementById('tasks-evening-list').innerHTML = eveActive.map(renderTaskCard).join('');
  } else {
    eveWrap.style.display = 'none';
  }

  const doneWrap = document.getElementById('tasks-done-wrap');
  if (doneList.length) {
    doneWrap.style.display = 'block';
    document.getElementById('tasks-done-title').textContent = 'Выполнено (' + doneList.length + ')';
    document.getElementById('tasks-done-list').innerHTML = doneList.map(renderTaskCard).join('');
  } else {
    doneWrap.style.display = 'none';
  }

  // 2. Вкладка ПРИВЫЧКИ
  const last7 = getLastNDays(7);
  const habEl = document.getElementById('habits-list');
  habEl.innerHTML = state.habits.length ? state.habits.map(h => {
    const streak = getHabitStreak(h);
    const doneSel = !!(h.logs && h.logs[selectedDate]);
    return `
      <div class="habit-card">
        <div class="habit-top">
          <button class="check ${doneSel ? 'checked' : ''}" onclick="toggleHabitLog(${h.id}, '${selectedDate}')">${doneSel ? '✓' : ''}</button>
          <div class="item-main">
            <div class="item-title ${doneSel ? 'done' : ''}">${esc(h.title)}</div>
            <div class="item-sub">${h.freq === 'weekdays' ? 'По будням' : 'Каждый день'}</div>
          </div>
          <span class="streak-pill ${streak > 0 ? 'hot' : ''}">🔥 ${streak}</span>
          <button class="del" onclick="delItem('habits', ${h.id})">×</button>
        </div>
        <div class="habit-days">
          ${last7.map(k => {
            const d = parseDateKey(k);
            const ok = !!(h.logs && h.logs[k]);
            return `
              <button class="h-dot ${ok ? 'ok' : ''} ${k === selectedDate ? 'sel' : ''}" onclick="toggleHabitLog(${h.id}, '${k}')">
                <span>${WEEKDAYS[d.getDay()]}</span>
                <b>${d.getDate()}</b>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }).join('') : '<div class="empty">Привычек пока нет. Добавьте регулярное действие выше — например, «Зарядка» или «2л воды».</div>';

  // 3. Вкладка МАТРИЦА ЭЙЗЕНХАУЭРА
  const activeAll = state.tasks.filter(t => !t.done);
  document.getElementById('matrix-grid').innerHTML = [1, 2, 3, 4].map(q => {
    const list = activeAll.filter(t => (t.quadrant || 4) === q);
    const info = QUADRANTS[q];
    return `
      <div class="mx-box q-${q}">
        <div class="mx-head">
          <div>
            <div class="mx-title">${info.label}</div>
            <div class="mx-hint">${info.hint}</div>
          </div>
          <button class="mx-add" onclick="openMatrixAdd(${q})">+</button>
        </div>
        <div class="mx-list">
          ${list.length ? list.map(t => `
            <div class="mx-item">
              <button class="sub-check p-${q}" onclick="toggleTask(${t.id})"></button>
              <span class="mx-text" onclick="setTasksMode('day'); selectDate('${t.date}'); toggleExpandTask(${t.id})">${esc(t.text)}</span>
            </div>
          `).join('') : '<div class="mx-empty">Пусто</div>'}
        </div>
      </div>
    `;
  }).join('');
}