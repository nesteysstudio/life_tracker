let tasksMode = 'day'; // 'day' | 'habits' | 'matrix'
let matrixTagFilter = 'all';
let tmEditingId = null;
let tmSelectedTags = [];
let tmTimeMode = 'all_day';

function tpGetAllTags() {
  if (typeof LifeTasksPro !== 'undefined') return LifeTasksPro.getAllTags();
  return TASK_TAGS;
}

function tpResolveTag(id) {
  if (typeof LifeTasksPro !== 'undefined') return LifeTasksPro.getTagById(id);
  return getTagById(id);
}

function updateFloatingTaskBtn() {
  const wrap = document.getElementById('fab-task-wrap');
  if (!wrap) return;
  wrap.classList.toggle('visible', currentTab === 'tasks' && tasksMode !== 'habits');
}

function setTasksMode(mode) {
  tasksMode = mode;
  ['day', 'habits', 'matrix'].forEach(m => {
    const b = document.getElementById('tm-' + m);
    const p = document.getElementById('tasks-panel-' + m);
    if (b) b.classList.toggle('active', m === mode);
    if (p) p.style.display = (m === mode) ? 'block' : 'none';
  });
  updateFloatingTaskBtn();
  renderTasksSection();
}

function isHabitScheduled(h, dateKey) {
  if (!h) return false;
  const wd = parseDateKey(dateKey).getDay();
  if (h.freq === 'weekdays') return wd >= 1 && wd <= 5;
  if (h.freq === 'custom' && Array.isArray(h.days) && h.days.length) {
    return h.days.includes(wd);
  }
  return true;
}

function getHabitStreak(h) {
  if (!h || !h.logs) return 0;
  let streak = 0;
  let cur = todayStr();
  let guard = 0;
  while (guard < 365) {
    if (isHabitScheduled(h, cur)) {
      const done = !!h.logs[cur];
      const frozen = !done && (
        (typeof LifeTasksPro !== 'undefined' && LifeTasksPro.isHabitFrozen(h.id, cur)) ||
        (typeof LifeHealthPro !== 'undefined' && LifeHealthPro.isSickDay(cur))
      );
      if (done || frozen) {
        streak++;
      } else {
        if (cur === todayStr()) {
          cur = shiftDateKey(cur, -1);
          guard++;
          continue;
        }
        break;
      }
    }
    cur = shiftDateKey(cur, -1);
    guard++;
  }
  return streak;
}

function toggleHabitLog(id, dateKey) {
  const h = (state.habits || []).find(x => x.id === id);
  if (!h) return;
  if (!h.logs) h.logs = {};
  if (h.logs[dateKey]) delete h.logs[dateKey];
  else h.logs[dateKey] = true;
  haptic(h.logs[dateKey] ? 'success' : 'light');
  saveAndRender();
}

function addHabit() {
  const inp = document.getElementById('habit-input');
  const freqEl = document.getElementById('habit-freq');
  const title = (inp ? inp.value : '').trim();
  if (!title) return showToast('Введите название привычки');
  if (!Array.isArray(state.habits)) state.habits = [];

  let freq = freqEl ? freqEl.value : 'daily';
  let days = [];
  if (freq === 'custom') {
    if (typeof LifeTasksPro !== 'undefined' && LifeTasksPro.isProActive()) {
      days = Array.isArray(LifeTasksPro.customHabitDays) && LifeTasksPro.customHabitDays.length
        ? LifeTasksPro.customHabitDays.slice()
        : [1, 3, 5];
    } else {
      freq = 'daily';
    }
  }

  state.habits.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    title,
    freq,
    days,
    logs: {}
  });
  if (inp) inp.value = '';
  if (freqEl) freqEl.value = 'daily';
  if (typeof LifeTasksPro !== 'undefined') LifeTasksPro.renderCustomHabitDayPicker();
  haptic('success');
  saveAndRender();
  showToast('Привычка добавлена');
}

/* --- Шторка создания / редактирования задачи --- */
function setTmDateQuick(deltaDays) {
  const inp = document.getElementById('tm-date');
  if (inp) inp.value = shiftDateKey(todayStr(), deltaDays);
}

function setTmTimeMode(mode) {
  tmTimeMode = mode === 'time' ? 'time' : 'all_day';
  const bAll = document.getElementById('tmt-all');
  const bEx = document.getElementById('tmt-exact');
  const wrap = document.getElementById('tm-time-wrap');
  if (bAll) bAll.classList.toggle('active', tmTimeMode === 'all_day');
  if (bEx) bEx.classList.toggle('active', tmTimeMode === 'time');
  if (wrap) wrap.style.display = tmTimeMode === 'time' ? 'block' : 'none';
}

function toggleTmTag(tagId) {
  const tag = tpResolveTag(tagId);
  if (tag && tag.readonly && !tmSelectedTags.includes(tagId)) {
    if (typeof LifeTasksPro !== 'undefined') LifeTasksPro.requirePro('Свои цветные теги');
    return;
  }
  const idx = tmSelectedTags.indexOf(tagId);
  if (idx >= 0) tmSelectedTags.splice(idx, 1);
  else tmSelectedTags.push(tagId);
  haptic('light');
  renderTmTagsPicker();
}

function renderTmTagsPicker() {
  const box = document.getElementById('tm-tags-picker');
  if (!box) return;
  const tags = tpGetAllTags();
  const hasProMod = typeof LifeTasksPro !== 'undefined';
  const isPro = hasProMod && LifeTasksPro.isProActive();

  box.innerHTML = tags.map(t => {
    const on = tmSelectedTags.includes(t.id);
    const st = on ? `background:${t.bg};border-color:${t.color};color:${t.color}` : '';
    return `<button type="button" class="tag-pick ${on ? 'active' : ''}" style="${st}" onclick="toggleTmTag('${t.id}')">
      <span class="tag-dot" style="background:${t.color}"></span>${esc(t.label)}${t.readonly ? ' 🔒' : ''}
    </button>`;
  }).join('') + (hasProMod
    ? `<button type="button" class="tag-pick" style="border-style:dashed" onclick="LifeTasksPro.openCustomTagModal()">+ Свой тег${isPro ? '' : ' 🔒'}</button>`
    : '');
}

function openTaskModal(opts) {
  const o = opts || {};
  tmEditingId = o.editId || null;
  const existing = tmEditingId ? (state.tasks || []).find(t => t.id === tmEditingId) : null;

  const titleEl = document.getElementById('tm-modal-title');
  const subBtn = document.getElementById('tm-submit-btn');
  const delBtn = document.getElementById('tm-delete-btn');

  if (existing) {
    if (titleEl) titleEl.textContent = 'Редактировать задачу';
    if (subBtn) subBtn.textContent = 'Сохранить изменения';
    if (delBtn) delBtn.style.display = 'block';
    document.getElementById('tm-title').value = existing.title || '';
    document.getElementById('tm-date').value = existing.date || selectedDate || todayStr();
    setTmTimeMode(existing.timeMode || 'all_day');
    document.getElementById('tm-time').value = existing.timeValue || '12:00';
    tmSelectedTags = Array.isArray(existing.tags) ? existing.tags.slice() : [];
  } else {
    if (titleEl) titleEl.textContent = 'Новая задача';
    if (subBtn) subBtn.textContent = 'Создать задачу';
    if (delBtn) delBtn.style.display = 'none';
    document.getElementById('tm-title').value = '';
    document.getElementById('tm-date').value = o.date || selectedDate || todayStr();
    setTmTimeMode('all_day');
    document.getElementById('tm-time').value = '12:00';
    tmSelectedTags = Array.isArray(o.tags) ? o.tags.slice() : [];
  }

  if (typeof LifeTasksPro !== 'undefined') {
    LifeTasksPro.ensureModals();
    LifeTasksPro.prepareTaskModal(existing);
  }

  renderTmTagsPicker();
  document.getElementById('task-modal').classList.add('open');
}

function closeTaskModal() {
  tmEditingId = null;
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  document.getElementById('task-modal').classList.remove('open');
}

function saveTaskFromModal() {
  const title = document.getElementById('tm-title').value.trim();
  const date = document.getElementById('tm-date').value || selectedDate || todayStr();
  const timeValue = tmTimeMode === 'time' ? (document.getElementById('tm-time').value || '12:00') : '';

  if (!title) return showToast('Введите название задачи');
  if (!Array.isArray(state.tasks)) state.tasks = [];

  const hasPro = typeof LifeTasksPro !== 'undefined' && LifeTasksPro.isProActive();
  const extras = hasPro ? LifeTasksPro.collectTaskExtras() : null;

  if (tmEditingId) {
    const idx = state.tasks.findIndex(t => t.id === tmEditingId);
    if (idx >= 0) {
      const updated = Object.assign({}, state.tasks[idx], {
        title,
        date,
        timeMode: tmTimeMode,
        timeValue,
        tags: tmSelectedTags.slice()
      });
      if (extras) {
        updated.subtasks = extras.subtasks;
        updated.repeat = extras.repeat;
      }
      state.tasks[idx] = updated;
    }
    closeTaskModal();
    haptic('success');
    saveAndRender();
    showToast('Задача обновлена');
    return;
  }

  state.tasks.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    title,
    date,
    timeMode: tmTimeMode,
    timeValue,
    tags: tmSelectedTags.slice(),
    subtasks: extras ? extras.subtasks : [],
    repeat: extras ? extras.repeat : { type: 'none', interval: 1 },
    done: false,
    completedAt: ''
  });

  closeTaskModal();
  haptic('success');
  saveAndRender();
  showToast('Задача создана');
}

function deleteTaskFromModal() {
  if (!tmEditingId) return;
  const id = tmEditingId;
  closeTaskModal();
  delItem('tasks', id);
}

function toggleTask(id) {
  const t = (state.tasks || []).find(x => x.id === id);
  if (!t) return;
  t.done = !t.done;
  t.completedAt = t.done ? nowTimeStr() : '';
  if (t.done && typeof LifeTasksPro !== 'undefined') {
    LifeTasksPro.onTaskToggled(t);
  }
  haptic(t.done ? 'success' : 'light');
  saveAndRender();
}

function formatRepeatLabel(rep) {
  if (!rep || !rep.type || rep.type === 'none') return '';
  if (rep.type === 'daily') return '🔁 Каждый день';
  if (rep.type === 'weekdays') return '🔁 По будням';
  if (rep.type === 'weekly') return '🔁 Раз в неделю';
  if (rep.type === 'monthly') return '🔁 Раз в месяц';
  if (rep.type === 'days') return `🔁 Раз в ${rep.interval || 2} дн.`;
  return '';
}

function renderTaskCardHtml(t) {
  const tags = Array.isArray(t.tags) ? t.tags : [];
  const firstTag = tags.length ? tpResolveTag(tags[0]) : null;
  const borderCol = firstTag ? firstTag.color : 'var(--border-strong)';
  const timeLbl = t.timeMode === 'time' && t.timeValue ? `🕒 ${t.timeValue}` : 'Весь день';
  const dateLbl = t.date !== selectedDate ? `${prettyDate(t.date)} • ` : '';
  const repLbl = formatRepeatLabel(t.repeat);

  const tagsHtml = tags.length
    ? `<div class="task-tags-row">${tags.map(id => {
        const tgObj = tpResolveTag(id);
        return tgObj ? `<span class="tag-pill" style="background:${tgObj.bg};color:${tgObj.color}">${esc(tgObj.label)}</span>` : '';
      }).join('')}</div>`
    : '';

  const subs = Array.isArray(t.subtasks) ? t.subtasks : [];
  let subHtml = '';
  if (subs.length) {
    const doneCount = subs.filter(s => s.done).length;
    const pct = Math.round((doneCount / subs.length) * 100);
    subHtml = `
      <div class="tp-sub-prog">
        <div class="tp-sub-track"><div class="tp-sub-fill" style="width:${pct}%"></div></div>
        <span>☑ ${doneCount}/${subs.length}</span>
      </div>
      <div class="tp-sub-list-card">
        ${subs.map(s => `
          <div class="tp-sub-item ${s.done ? 'done' : ''}" onclick="event.stopPropagation(); LifeTasksPro.toggleTaskSubtask(${t.id}, '${s.id}')">
            <span class="tp-sub-box ${s.done ? 'on' : ''}">${s.done ? '✓' : ''}</span>
            <span>${esc(s.title)}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  const hasProMod = typeof LifeTasksPro !== 'undefined';
  const isPomActive = hasProMod && LifeTasksPro.pomodoro.taskId === t.id && (LifeTasksPro.pomodoro.running || LifeTasksPro.pomodoro.remainingSec > 0);
  const pomBtn = (!t.done && hasProMod)
    ? `<button type="button" class="tp-pom-btn ${isPomActive ? 'active' : ''}" onclick="LifeTasksPro.startPomodoro(${t.id}, 25)">⏱ 25м</button>`
    : '';

  return `
    <div class="task-card ${t.done ? 'is-done' : ''}" style="border-left-color:${borderCol}">
      <div class="task-row">
        <div class="item-main" style="cursor:pointer" onclick="openTaskModal({ editId: ${t.id} })">
          <div class="item-title ${t.done ? 'done' : ''}">${esc(t.title)}</div>
          <div class="task-meta-line">${esc(dateLbl + timeLbl)}${repLbl ? ' • ' + esc(repLbl) : ''}</div>
          ${tagsHtml}
          ${subHtml}
          ${t.done && t.completedAt ? `<div class="task-completed-note">✓ Выполнено в ${esc(t.completedAt)}</div>` : ''}
        </div>
        <div class="tp-card-tools">
          <button type="button" class="check-right ${t.done ? 'checked' : ''}" onclick="toggleTask(${t.id})" aria-label="Выполнить">${t.done ? '✓' : ''}</button>
          ${pomBtn}
        </div>
      </div>
    </div>
  `;
}

function setMatrixTagFilter(tagId) {
  matrixTagFilter = tagId;
  renderTasksSection();
}

function renderTasksSection() {
  const hasProMod = typeof LifeTasksPro !== 'undefined';
  if (hasProMod) {
    LifeTasksPro.ensureModals();
    LifeTasksPro.renderPomodoroBar();
  }

  // 1. Вкладка День
  const ovWrap = document.getElementById('tp-overdue-wrap');
  if (ovWrap) {
    ovWrap.innerHTML = hasProMod ? LifeTasksPro.renderOverdueBanner() : '';
  }

  const dayTitle = document.getElementById('tasks-day-title');
  if (dayTitle) {
    dayTitle.textContent = selectedDate === todayStr() ? 'Задачи на сегодня' : ('Задачи на ' + prettyDate(selectedDate));
  }

  const impTasks = (state.tasks || []).filter(t => !t.done && Array.isArray(t.tags) && t.tags.includes('important') && t.date !== selectedDate);
  const impWrap = document.getElementById('tasks-important-wrap');
  const impList = document.getElementById('tasks-important-list');
  if (impWrap && impList) {
    impWrap.style.display = impTasks.length ? 'block' : 'none';
    impList.innerHTML = impTasks.map(renderTaskCardHtml).join('');
  }

  const dayTasks = (state.tasks || [])
    .filter(t => t.date === selectedDate)
    .sort((a, b) => Number(a.done) - Number(b.done));

  const dayList = document.getElementById('tasks-day-list');
  if (dayList) {
    dayList.innerHTML = dayTasks.length
      ? dayTasks.map(renderTaskCardHtml).join('')
      : `<div class="card"><div class="empty">На ${esc(prettyDate(selectedDate))} задач нет.</div></div>`;
  }

  // 2. Вкладка Привычки
  const habList = document.getElementById('habits-list');
  if (habList) {
    const last7 = getLastNDays(7);
    habList.innerHTML = (state.habits || []).length ? state.habits.map(h => {
      const streak = getHabitStreak(h);
      const schedLbl = hasProMod
        ? LifeTasksPro.formatHabitScheduleLabel(h)
        : (h.freq === 'weekdays' ? 'По будням (Пн–Пт)' : 'Каждый день');
      return `
        <div class="habit-card">
          <div class="habit-top">
            <div class="item-main">
              <div class="item-title">${esc(h.title)}</div>
              <div class="item-sub">${esc(schedLbl)}</div>
            </div>
            <span class="streak-pill ${streak > 0 ? 'hot' : ''}">🔥 ${streak}</span>
            <button class="del" onclick="delItem('habits', ${h.id})">×</button>
          </div>
          <div class="habit-days">
            ${last7.map(k => {
              const d = parseDateKey(k);
              const done = !!(h.logs && h.logs[k]);
              const sickProtected = !done && typeof LifeHealthPro !== 'undefined' && LifeHealthPro.isSickDay(k);
              const frozen = !done && hasProMod && LifeTasksPro.isHabitFrozen(h.id, k);
              const stStyle = sickProtected
                ? 'border-color:#fb7185;color:#fb7185'
                : (frozen ? 'border-color:#38bdf8;color:#7dd3fc' : '');
              const mark = done ? '✓' : (sickProtected ? '🤒' : (frozen ? '❄️' : d.getDate()));
              return `<button type="button" class="h-dot ${done ? 'ok' : ''} ${k === selectedDate ? 'sel' : ''}" style="${stStyle}" onclick="toggleHabitLog(${h.id}, '${k}')">
                <span>${WEEKDAYS[d.getDay()]}</span>
                <b>${mark}</b>
              </button>`;
            }).join('')}
          </div>
          ${hasProMod ? LifeTasksPro.renderHabitProBlock(h) : ''}
        </div>
      `;
    }).join('') : `<div class="card"><div class="empty">Добавьте первую привычку выше.</div></div>`;
  }

  // 3. Вкладка Матрица
  const filterBox = document.getElementById('matrix-tag-filter');
  if (filterBox) {
    const allTags = tpGetAllTags();
    const isPro = hasProMod && LifeTasksPro.isProActive();
    filterBox.innerHTML = `<button class="chip ${matrixTagFilter === 'all' ? 'active' : ''}" onclick="setMatrixTagFilter('all')">Все теги</button>` +
      allTags.map(t => `<button class="chip ${matrixTagFilter === t.id ? 'active' : ''}" onclick="setMatrixTagFilter('${t.id}')"><span class="tag-dot" style="background:${t.color}"></span>${esc(t.label)}</button>`).join('') +
      (hasProMod ? `<button class="chip" onclick="LifeTasksPro.openCustomTagModal()">+ Тег${isPro ? '' : ' 🔒'}</button>` : '');
  }

  const mxGrid = document.getElementById('matrix-grid');
  if (mxGrid) {
    const active = (state.tasks || []).filter(t => !t.done && (matrixTagFilter === 'all' || (Array.isArray(t.tags) && t.tags.includes(matrixTagFilter))));
    const quads = [
      { q: 1, title: '🔥 Срочно и важно', hint: 'Сделать прямо сейчас', tags: ['important', 'urgent'] },
      { q: 2, title: '🎯 Важно, не срочно', hint: 'Запланировать в календарь', tags: ['important'] },
      { q: 3, title: '⚡ Срочно, не важно', hint: 'Делегировать или закрыть быстро', tags: ['urgent'] },
      { q: 4, title: '📥 Остальные', hint: 'Когда будет свободное время', tags: [] }
    ];
    mxGrid.innerHTML = quads.map(qb => {
      const items = active.filter(t => getTaskQuadrant(t) === qb.q);
      return `
        <div class="mx-box q-${qb.q}">
          <div class="mx-head">
            <div><div class="mx-title">${qb.title}</div><div class="mx-hint">${qb.hint}</div></div>
            <button class="mx-add" onclick="openTaskModal({ date: selectedDate, tags: ${JSON.stringify(qb.tags).replace(/"/g, "'")} })">+</button>
          </div>
          ${items.length ? items.map(t => `
            <div class="mx-item">
              <div class="item-main" style="cursor:pointer" onclick="openTaskModal({ editId: ${t.id} })">
                <div class="mx-text">${esc(t.title)}</div>
                <div class="item-sub" style="margin-top:2px">${esc(prettyDate(t.date))}</div>
              </div>
              <button type="button" class="check-right sm ${t.done ? 'checked' : ''}" onclick="toggleTask(${t.id})">${t.done ? '✓' : ''}</button>
            </div>
          `).join('') : '<div class="mx-empty">Пусто</div>'}
        </div>
      `;
    }).join('');
  }
}

/* --- Шторка задач на дату (из графика Анализа) --- */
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
  const tEl = document.getElementById('date-modal-title');
  const lEl = document.getElementById('date-modal-list');
  if (tEl) tEl.textContent = prettyDate(selectedDate);
  if (!lEl) return;
  const list = (state.tasks || []).filter(t => t.date === selectedDate);
  lEl.innerHTML = list.length ? list.map(renderTaskCardHtml).join('') : '<div class="empty">На этот день задач нет</div>';
}
