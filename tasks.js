let tasksMode = 'day'; // 'day' | 'habits' | 'matrix'
let matrixTagFilter = 'all';

let editingTaskId = null;
let tmSelectedTags = [];
let tmTimeMode = 'all_day'; // 'all_day' | 'time'

const QUADRANTS = {
  1: { label: 'Срочно и важно',    hint: 'Теги: Важное + Срочно', preset: ['important', 'urgent'] },
  2: { label: 'Важно, не срочно',  hint: 'Тег: Важное',           preset: ['important'] },
  3: { label: 'Срочно, мелкое',    hint: 'Тег: Срочно',           preset: ['urgent'] },
  4: { label: 'Обычные / Прочие',  hint: 'Без Важное и Срочно',   preset: [] }
};

const EDIT_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
const TRASH_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>';

function updateFloatingTaskBtn() {
  const wrap = document.getElementById('fab-task-wrap');
  if (!wrap) return;
  const show = (currentTab === 'tasks') && (tasksMode === 'day' || tasksMode === 'matrix');
  wrap.classList.toggle('visible', show);
}

function setTasksMode(mode) {
  tasksMode = mode;
  ['day', 'habits', 'matrix'].forEach(m => {
    const btn = document.getElementById('tm-' + m);
    const panel = document.getElementById('tasks-panel-' + m);
    if (btn) btn.classList.toggle('active', m === mode);
    if (panel) panel.style.display = (m === mode) ? 'block' : 'none';
  });
  updateFloatingTaskBtn();
  renderTasksSection();
}

function setMatrixTagFilter(tagId) {
  matrixTagFilter = tagId;
  renderMatrix();
}

/* --- Модальное окно создания / редактирования задачи --- */
function openTaskModal(opts) {
  const o = opts || {};
  editingTaskId = null;

  const qm = document.getElementById('quick-modal');
  if (qm) qm.classList.remove('open');
  const dm = document.getElementById('date-tasks-modal');
  if (dm) dm.classList.remove('open');

  const dateVal = o.date || selectedDate || todayStr();
  document.getElementById('tm-modal-title').textContent = 'Новая задача';
  document.getElementById('tm-submit-btn').textContent = 'Создать задачу';
  document.getElementById('tm-title').value = '';
  document.getElementById('tm-date').value = dateVal;
  document.getElementById('tm-time').value = '12:00';

  tmTimeMode = 'all_day';
  setTmTimeMode('all_day');

  tmSelectedTags = Array.isArray(o.presetTags) ? o.presetTags.slice() : [];
  renderTmTagPicker();

  document.getElementById('task-modal').classList.add('open');
}

function openEditTaskModal(id) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;

  editingTaskId = id;

  const qm = document.getElementById('quick-modal');
  if (qm) qm.classList.remove('open');
  const dm = document.getElementById('date-tasks-modal');
  if (dm) dm.classList.remove('open');

  document.getElementById('tm-modal-title').textContent = 'Редактировать задачу';
  document.getElementById('tm-submit-btn').textContent = 'Сохранить изменения';
  document.getElementById('tm-title').value = t.text || '';
  document.getElementById('tm-date').value = t.date || selectedDate || todayStr();
  document.getElementById('tm-time').value = t.timeValue || '12:00';

  tmTimeMode = (t.timeMode === 'time') ? 'time' : 'all_day';
  setTmTimeMode(tmTimeMode);

  tmSelectedTags = Array.isArray(t.tags) ? t.tags.slice() : [];
  renderTmTagPicker();

  document.getElementById('task-modal').classList.add('open');
}

function closeTaskModal() {
  editingTaskId = null;
  if (document.activeElement) {
    try { document.activeElement.blur(); } catch (e) {}
  }
  document.getElementById('task-modal').classList.remove('open');
}

function setTmDateQuick(delta) {
  document.getElementById('tm-date').value = shiftDateKey(todayStr(), delta);
}

function setTmTimeMode(mode) {
  tmTimeMode = mode;
  document.getElementById('tmt-all').classList.toggle('active', mode === 'all_day');
  document.getElementById('tmt-exact').classList.toggle('active', mode === 'time');
  document.getElementById('tm-time-wrap').style.display = (mode === 'time') ? 'block' : 'none';
}

function toggleTmTag(tagId) {
  if (tmSelectedTags.includes(tagId)) {
    tmSelectedTags = tmSelectedTags.filter(x => x !== tagId);
  } else {
    tmSelectedTags.push(tagId);
  }
  renderTmTagPicker();
}

function renderTmTagPicker() {
  const box = document.getElementById('tm-tags-picker');
  if (!box) return;
  box.innerHTML = TASK_TAGS.map(tag => {
    const active = tmSelectedTags.includes(tag.id);
    const style = active
      ? `background:${tag.bg};border-color:${tag.color};color:${tag.color};`
      : '';
    return `
      <button type="button" class="tag-pick ${active ? 'active' : ''}" style="${style}" onclick="toggleTmTag('${tag.id}')">
        <span class="tag-dot" style="background:${tag.color}"></span>
        <span>${esc(tag.label)}</span>
      </button>
    `;
  }).join('');
}

function saveTaskFromModal() {
  const titleInp = document.getElementById('tm-title');
  const text = titleInp.value.trim();
  if (!text) {
    showToast('Введите название задачи');
    return;
  }
  const date = document.getElementById('tm-date').value || selectedDate || todayStr();
  const timeValue = (tmTimeMode === 'time') ? (document.getElementById('tm-time').value || '') : '';

  if (editingTaskId !== null) {
    const t = state.tasks.find(x => x.id === editingTaskId);
    if (t) {
      t.text = text;
      t.date = date;
      t.tags = tmSelectedTags.slice();
      t.timeMode = tmTimeMode;
      t.timeValue = timeValue;
    }
    closeTaskModal();
    haptic('success');
    saveAndRender();
    showToast('Данные сохранены — задача обновлена');
    return;
  }

  const task = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    date: date,
    text: text,
    done: false,
    tags: tmSelectedTags.slice(),
    timeMode: tmTimeMode,
    timeValue: timeValue,
    completedAt: '',
    completedDate: ''
  };

  state.tasks.unshift(task);
  closeTaskModal();
  haptic('success');
  saveAndRender();
  showToast('Данные сохранены — задача создана');
}

function openMatrixAdd(q) {
  const info = QUADRANTS[q] || QUADRANTS[4];
  openTaskModal({ date: selectedDate, presetTags: info.preset });
}

/* --- Завершение задачи (крестик -> зачёркивание и время завершения) --- */
function toggleTask(id) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  t.done = !t.done;
  if (t.done) {
    t.completedAt = nowTimeStr();
    t.completedDate = todayStr();
    haptic('success');
    saveAndRender();
    showToast('Задача завершена в ' + t.completedAt);
  } else {
    t.completedAt = '';
    t.completedDate = '';
    haptic('light');
    saveAndRender();
    showToast('Задача возвращена в список');
  }
}

/* --- Карточка задачи --- */
function renderTagsBadges(tags) {
  if (!Array.isArray(tags) || !tags.length) return '';
  return tags.map(id => {
    const tag = getTagById(id);
    if (!tag) return '';
    return `<span class="tag-pill" style="color:${tag.color};background:${tag.bg};border-color:${tag.color}33">${esc(tag.label)}</span>`;
  }).join('');
}

function renderTaskCard(t, showDateBadge) {
  const tags = Array.isArray(t.tags) ? t.tags : [];
  const isImp = tags.includes('important');
  const firstTag = isImp ? getTagById('important') : (tags.length ? getTagById(tags[0]) : null);
  const accentColor = firstTag ? firstTag.color : 'var(--border-strong)';

  const timeLabel = (t.timeMode === 'time' && t.timeValue) ? ('🕒 ' + esc(t.timeValue)) : 'Весь день';
  const datePart = showDateBadge ? (' • ' + esc(prettyDate(t.date))) : '';

  let bottomHtml = '';
  if (t.done) {
    const compTime = t.completedAt || 'ранее';
    bottomHtml = `<div class="task-completed-note">Задача завершена в ${esc(compTime)}</div>`;
  } else {
    const tagsHtml = renderTagsBadges(tags);
    bottomHtml = `
      <div class="task-meta-line">${timeLabel}${datePart}</div>
      ${tagsHtml ? `<div class="task-tags-row">${tagsHtml}</div>` : ''}
    `;
  }

  return `
    <div class="task-card ${t.done ? 'is-done' : ''}" style="border-left-color:${t.done ? 'var(--mint)' : accentColor}">
      <div class="task-row">
        <button class="cross-btn ${t.done ? 'checked' : ''}" onclick="toggleTask(${t.id})" aria-label="Выполнить">✕</button>
        <div class="item-main" style="cursor:pointer" onclick="openEditTaskModal(${t.id})">
          <div class="item-title ${t.done ? 'done' : ''}">${esc(t.text)}</div>
          ${bottomHtml}
        </div>
        <div style="display:flex;align-items:center;gap:2px;flex-shrink:0">
          <button class="trash-btn" onclick="openEditTaskModal(${t.id})" aria-label="Редактировать">${EDIT_SVG}</button>
          <button class="trash-btn" onclick="delItem('tasks', ${t.id})" aria-label="Удалить">${TRASH_SVG}</button>
        </div>
      </div>
    </div>
  `;
}

function sortTasksList(list) {
  return list.slice().sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    const ta = (a.timeMode === 'time' && a.timeValue) ? a.timeValue : '99:99';
    const tb = (b.timeMode === 'time' && b.timeValue) ? b.timeValue : '99:99';
    return ta.localeCompare(tb);
  });
}

/* --- Привычки --- */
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
      // выходной не прерывает будничную серию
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
  if (!title) {
    showToast('Введите название привычки');
    return;
  }
  state.habits.unshift({
    id: Date.now(),
    title,
    freq,
    logs: {}
  });
  inp.value = '';
  if (document.activeElement) {
    try { document.activeElement.blur(); } catch (e) {}
  }
  haptic('success');
  saveAndRender();
  showToast('Данные сохранены — привычка добавлена');
}

function toggleHabitLog(id, dateKey) {
  const h = state.habits.find(x => x.id === id);
  if (!h) return;
  if (!h.logs) h.logs = {};
  if (h.logs[dateKey]) {
    delete h.logs[dateKey];
    haptic('light');
    saveAndRender();
    showToast('Отметка привычки снята');
  } else {
    h.logs[dateKey] = true;
    haptic('success');
    saveAndRender();
    showToast('Привычка выполнена');
  }
}

/* --- Шторка задач выбранной даты (по нажатию в календаре) --- */
function openDateTasksModal(dateKey) {
  selectedDate = dateKey;
  render();
  renderDateTasksModal();
  document.getElementById('date-tasks-modal').classList.add('open');
}

function closeDateTasksModal() {
  document.getElementById('date-tasks-modal').classList.remove('open');
}

function renderDateTasksModal() {
  const titleEl = document.getElementById('date-modal-title');
  const listEl = document.getElementById('date-modal-list');
  if (!titleEl || !listEl) return;

  titleEl.textContent = 'Задачи на ' + prettyDate(selectedDate);
  const dayTasks = state.tasks.filter(t => t.date === selectedDate);
  const sorted = dayTasks.slice().sort((a, b) => {
    const aImp = (a.tags || []).includes('important') ? 0 : 1;
    const bImp = (b.tags || []).includes('important') ? 0 : 1;
    if (a.done !== b.done) return a.done ? 1 : -1;
    if (aImp !== bImp) return aImp - bImp;
    const ta = (a.timeMode === 'time' && a.timeValue) ? a.timeValue : '99:99';
    const tb = (b.timeMode === 'time' && b.timeValue) ? b.timeValue : '99:99';
    return ta.localeCompare(tb);
  });

  listEl.innerHTML = sorted.length
    ? sorted.map(t => renderTaskCard(t, false)).join('')
    : '<div class="empty">На эту дату задач пока нет</div>';
}

/* --- Отрисовка раздела Задачи --- */
function renderMatrix() {
  const filterEl = document.getElementById('matrix-tag-filter');
  if (filterEl) {
    filterEl.innerHTML = `
      <button class="chip ${matrixTagFilter === 'all' ? 'active' : ''}" onclick="setMatrixTagFilter('all')">Все теги</button>
      ${TASK_TAGS.map(tag => {
        const act = matrixTagFilter === tag.id;
        const st = act ? `color:${tag.color};border-color:${tag.color};background:${tag.bg};` : '';
        return `<button class="chip ${act ? 'active' : ''}" style="${st}" onclick="setMatrixTagFilter('${tag.id}')">
          <span class="tag-dot" style="background:${tag.color}"></span> ${esc(tag.label)}
        </button>`;
      }).join('')}
    `;
  }

  const today = todayStr();
  let pool = state.tasks.filter(t => !t.done || t.completedDate === today || t.date === selectedDate);
  if (matrixTagFilter !== 'all') {
    pool = pool.filter(t => Array.isArray(t.tags) && t.tags.includes(matrixTagFilter));
  }

  const gridEl = document.getElementById('matrix-grid');
  if (!gridEl) return;

  gridEl.innerHTML = [1, 2, 3, 4].map(q => {
    const list = sortTasksList(pool.filter(t => getTaskQuadrant(t) === q));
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
          ${list.length ? list.map(t => {
            const tagsHtml = renderTagsBadges(t.tags);
            const timeLabel = (t.timeMode === 'time' && t.timeValue) ? ('🕒 ' + esc(t.timeValue)) : 'Весь день';
            return `
              <div class="mx-item">
                <button class="cross-btn sm ${t.done ? 'checked' : ''}" onclick="toggleTask(${t.id})">✕</button>
                <div class="item-main" style="cursor:pointer" onclick="openEditTaskModal(${t.id})">
                  <div class="mx-text ${t.done ? 'done' : ''}">${esc(t.text)}</div>
                  ${t.done
                    ? `<div class="task-completed-note" style="margin-top:3px">Задача завершена в ${esc(t.completedAt || 'ранее')}</div>`
                    : `<div class="task-meta-line">${timeLabel} • ${esc(prettyDate(t.date))}</div>
                       ${tagsHtml ? `<div class="task-tags-row">${tagsHtml}</div>` : ''}`
                  }
                </div>
                <div style="display:flex;align-items:center;gap:2px;flex-shrink:0">
                  <button class="trash-btn" onclick="openEditTaskModal(${t.id})" aria-label="Редактировать">${EDIT_SVG}</button>
                  <button class="trash-btn" onclick="delItem('tasks', ${t.id})" aria-label="Удалить">${TRASH_SVG}</button>
                </div>
              </div>
            `;
          }).join('') : '<div class="mx-empty">Пусто</div>'}
        </div>
      </div>
    `;
  }).join('');
}

function renderTasksSection() {
  const today = todayStr();

  const importantTasks = sortTasksList(
    state.tasks.filter(t => {
      const isImp = Array.isArray(t.tags) && t.tags.includes('important');
      if (!isImp) return false;
      return !t.done || t.date === selectedDate || t.completedDate === today;
    })
  );

  const dailyTasks = sortTasksList(
    state.tasks.filter(t => {
      const isImp = Array.isArray(t.tags) && t.tags.includes('important');
      return !isImp && t.date === selectedDate;
    })
  );

  const impWrap = document.getElementById('tasks-important-wrap');
  const impList = document.getElementById('tasks-important-list');
  if (impWrap && impList) {
    if (importantTasks.length) {
      impWrap.style.display = 'block';
      impList.innerHTML = importantTasks.map(t => renderTaskCard(t, t.date !== selectedDate)).join('');
    } else {
      impWrap.style.display = 'none';
      impList.innerHTML = '';
    }
  }

  const dayTitle = document.getElementById('tasks-day-title');
  if (dayTitle) {
    dayTitle.textContent = (selectedDate === today)
      ? 'Задачи на сегодня'
      : ('Задачи на ' + prettyDate(selectedDate));
  }

  const dayList = document.getElementById('tasks-day-list');
  if (dayList) {
    dayList.innerHTML = dailyTasks.length
      ? dailyTasks.map(t => renderTaskCard(t, false)).join('')
      : '<div class="empty">Обычных задач на этот день нет — нажмите «Создать задачу» внизу</div>';
  }

  const last7 = getLastNDays(7);
  const habEl = document.getElementById('habits-list');
  if (habEl) {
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
            <button class="trash-btn" onclick="delItem('habits', ${h.id})" aria-label="Удалить">${TRASH_SVG}</button>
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
  }

  renderMatrix();
}