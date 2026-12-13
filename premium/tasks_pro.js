/* === ЗАДАЧИ И ПРИВЫЧКИ PRO (ПАПКА premium/) === */

const TP_TAG_COLORS = ['#10b981', '#3b82f6', '#a855f7', '#ec4899', '#f59e0b', '#06b6d4', '#ef4444', '#84cc16'];
const TP_WEEKDAY_LABELS = ['ВС', 'ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ'];
const TP_MON_TO_SUN = [1, 2, 3, 4, 5, 6, 0];

const LifeTasksPro = {
  draftSubtasks: [],
  draftRepeat: { type: 'none', interval: 1 },
  customHabitDays: [1, 3, 5],
  expandedHabitId: null,
  historyDays: 30,
  selectedTagColor: '#10b981',
  pomodoro: {
    taskId: null,
    taskTitle: '',
    durationMin: 25,
    remainingSec: 0,
    running: false,
    intervalId: null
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

  ensureState() {
    if (typeof state === 'undefined' || !state) return;
    if (!Array.isArray(state.customTaskTags)) state.customTaskTags = [];
    if (!state.habitFreezes || typeof state.habitFreezes !== 'object') state.habitFreezes = {};
  },

  /* =========================================================
     1. СВОИ ЦВЕТНЫЕ ТЕГИ
     ========================================================= */
  getAllTags() {
    this.ensureState();
    const base = (typeof TASK_TAGS !== 'undefined' ? TASK_TAGS : []).slice();
    const isPro = this.isProActive();
    const customs = (state.customTaskTags || []).map(t => ({
      id: t.id,
      label: t.label,
      color: t.color || '#10b981',
      bg: this.hexToRgba(t.color || '#10b981', 0.16),
      isCustom: true,
      readonly: !isPro
    }));
    return base.concat(customs);
  },

  getTagById(id) {
    return this.getAllTags().find(t => t.id === id) || null;
  },

  hexToRgba(hex, alpha) {
    const clean = String(hex || '').replace('#', '');
    if (clean.length !== 6) return `rgba(16, 185, 129, ${alpha})`;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  },

  openCustomTagModal() {
    if (!this.requirePro('Свои цветные теги')) return;
    this.ensureModals();
    this.ensureState();
    this.selectedTagColor = TP_TAG_COLORS[0];
    document.getElementById('tpt-name').value = '';
    this.renderCustomTagModal();
    document.getElementById('tp-tag-modal').classList.add('open');
  },

  selectTagColor(hex) {
    this.selectedTagColor = hex;
    this.renderCustomTagModal();
  },

  renderCustomTagModal() {
    const cBox = document.getElementById('tpt-colors');
    if (cBox) {
      cBox.innerHTML = TP_TAG_COLORS.map(hex => `
        <button type="button" class="tp-color-dot ${hex === this.selectedTagColor ? 'active' : ''}" style="background:${hex}" onclick="LifeTasksPro.selectTagColor('${hex}')"></button>
      `).join('');
    }
    const listBox = document.getElementById('tpt-existing');
    if (listBox) {
      const list = state.customTaskTags || [];
      listBox.innerHTML = list.length ? list.map(t => `
        <div class="item" style="padding:7px 0">
          <div class="item-main" style="display:flex;align-items:center;gap:8px">
            <span class="tag-dot" style="background:${esc(t.color)}"></span>
            <span class="item-title" style="font-size:13.5px">${esc(t.label)}</span>
          </div>
          <button type="button" class="del" onclick="LifeTasksPro.deleteCustomTag('${t.id}')">×</button>
        </div>
      `).join('') : '<div class="item-sub">Своих тегов пока нет</div>';
    }
  },

  saveCustomTag() {
    this.ensureState();
    const label = document.getElementById('tpt-name').value.trim().slice(0, 18);
    if (!label) return showToast('Введите название тега');
    state.customTaskTags.push({
      id: 'ctag_' + Date.now(),
      label,
      color: this.selectedTagColor
    });
    document.getElementById('tpt-name').value = '';
    haptic('success');
    saveAndRender();
    this.renderCustomTagModal();
    if (typeof renderTmTagsPicker === 'function') renderTmTagsPicker();
    showToast(`Тег «${label}» добавлен`);
  },

  deleteCustomTag(tagId) {
    this.ensureState();
    state.customTaskTags = (state.customTaskTags || []).filter(t => t.id !== tagId);
    if (typeof tmSelectedTags !== 'undefined') {
      tmSelectedTags = tmSelectedTags.filter(x => x !== tagId);
    }
    if (typeof matrixTagFilter !== 'undefined' && matrixTagFilter === tagId) {
      matrixTagFilter = 'all';
    }
    haptic('light');
    saveAndRender();
    this.renderCustomTagModal();
    if (typeof renderTmTagsPicker === 'function') renderTmTagsPicker();
  },

  /* =========================================================
     2. ЧЕК-ЛИСТ ПОДЗАДАЧ И ПОВТОРЯЮЩИЕСЯ ЗАДАЧИ В МОДАЛКЕ
     ========================================================= */
  prepareTaskModal(existing) {
    this.ensureState();
    if (existing && Array.isArray(existing.subtasks)) {
      this.draftSubtasks = existing.subtasks.map(s => ({
        id: s.id || (Date.now() + Math.random()),
        title: String(s.title || ''),
        done: !!s.done
      }));
    } else {
      this.draftSubtasks = [];
    }

    if (existing && existing.repeat && existing.repeat.type) {
      this.draftRepeat = {
        type: existing.repeat.type,
        interval: Math.max(1, parseInt(existing.repeat.interval, 10) || 1)
      };
    } else {
      this.draftRepeat = { type: 'none', interval: 1 };
    }

    this.renderTaskModalExtras();
  },

  renderTaskModalExtras() {
    const isPro = this.isProActive();
    const subList = document.getElementById('tm-subtasks-list');
    if (subList) {
      subList.innerHTML = this.draftSubtasks.map((s, idx) => `
        <div class="tp-sub-edit-row">
          <span style="${s.done ? 'text-decoration:line-through;opacity:0.6' : ''}">${esc(s.title)}</span>
          <button type="button" class="del" onclick="LifeTasksPro.removeDraftSubtask(${idx})">×</button>
        </div>
      `).join('');
    }

    const repSel = document.getElementById('tm-repeat-type');
    const repIntWrap = document.getElementById('tm-repeat-interval-wrap');
    const repIntInp = document.getElementById('tm-repeat-interval');
    if (repSel) {
      repSel.value = isPro ? this.draftRepeat.type : 'none';
    }
    if (repIntWrap) {
      repIntWrap.style.display = (isPro && this.draftRepeat.type === 'days') ? 'flex' : 'none';
    }
    if (repIntInp) {
      repIntInp.value = this.draftRepeat.interval || 2;
    }

    const badge = document.getElementById('tm-pro-extras-badge');
    if (badge) badge.style.display = isPro ? 'none' : 'inline-block';
  },

  addDraftSubtask() {
    if (!this.requirePro('Чек-лист подзадач')) return;
    const inp = document.getElementById('tm-subtask-input');
    const title = (inp ? inp.value : '').trim();
    if (!title) return;
    this.draftSubtasks.push({
      id: Date.now() + Math.floor(Math.random() * 1000),
      title,
      done: false
    });
    if (inp) inp.value = '';
    this.renderTaskModalExtras();
  },

  removeDraftSubtask(idx) {
    this.draftSubtasks.splice(idx, 1);
    this.renderTaskModalExtras();
  },

  onRepeatTypeChange(val) {
    if (val !== 'none' && !this.requirePro('Повторяющиеся задачи')) {
      this.draftRepeat = { type: 'none', interval: 1 };
      this.renderTaskModalExtras();
      return;
    }
    this.draftRepeat.type = val || 'none';
    this.renderTaskModalExtras();
  },

  onRepeatIntervalChange(val) {
    this.draftRepeat.interval = Math.max(1, parseInt(val, 10) || 1);
  },

  collectTaskExtras() {
    if (!this.isProActive()) {
      return { subtasks: [], repeat: { type: 'none', interval: 1 } };
    }
    const repSel = document.getElementById('tm-repeat-type');
    const repIntInp = document.getElementById('tm-repeat-interval');
    const type = repSel ? repSel.value : 'none';
    const interval = Math.max(1, parseInt(repIntInp ? repIntInp.value : 1, 10) || 1);
    return {
      subtasks: this.draftSubtasks.slice(),
      repeat: { type, interval }
    };
  },

  toggleTaskSubtask(taskId, subId) {
    if (!this.requirePro('Чек-лист подзадач')) return;
    const t = (state.tasks || []).find(x => x.id === taskId);
    if (!t || !Array.isArray(t.subtasks)) return;
    const sub = t.subtasks.find(s => String(s.id) === String(subId));
    if (!sub) return;
    sub.done = !sub.done;
    haptic('light');
    saveAndRender();
  },

  shiftRepeatDate(dateKey, repeat) {
    const base = dateKey || todayStr();
    const type = repeat.type;
    if (type === 'daily') return shiftDateKey(base, 1);
    if (type === 'weekdays') {
      let next = shiftDateKey(base, 1);
      let guard = 0;
      while (guard < 10) {
        const wd = parseDateKey(next).getDay();
        if (wd >= 1 && wd <= 5) break;
        next = shiftDateKey(next, 1);
        guard++;
      }
      return next;
    }
    if (type === 'weekly') return shiftDateKey(base, 7);
    if (type === 'days') return shiftDateKey(base, Math.max(1, parseInt(repeat.interval, 10) || 2));
    if (type === 'monthly') {
      const p = base.split('-').map(Number);
      const y = p[0];
      const m = (p[1] || 1);
      const day = p[2] || 1;
      const lastDayNextMonth = new Date(y, m + 1, 0).getDate();
      const targetDay = Math.min(day, lastDayNextMonth);
      const dNext = new Date(y, m, targetDay);
      return formatDateKey(dNext);
    }
    return null;
  },

  onTaskToggled(task) {
    if (!task || !task.done || !this.isProActive()) return;
    const rep = task.repeat;
    if (!rep || !rep.type || rep.type === 'none') return;
    const nextDate = this.shiftRepeatDate(task.date, rep);
    if (!nextDate) return;

    const alreadyExists = (state.tasks || []).some(other =>
      !other.done &&
      other.id !== task.id &&
      other.title === task.title &&
      other.date === nextDate
    );
    if (alreadyExists) return;

    const nextSubtasks = Array.isArray(task.subtasks)
      ? task.subtasks.map(s => ({ id: Date.now() + Math.random(), title: s.title, done: false }))
      : [];

    state.tasks.unshift({
      id: Date.now() + Math.floor(Math.random() * 1000),
      title: task.title,
      date: nextDate,
      timeMode: task.timeMode || 'all_day',
      timeValue: task.timeValue || '',
      tags: Array.isArray(task.tags) ? task.tags.slice() : [],
      subtasks: nextSubtasks,
      repeat: { type: rep.type, interval: rep.interval || 1 },
      done: false,
      completedAt: ''
    });

    setTimeout(() => {
      if (typeof showToast === 'function') showToast(`🔁 Повтор создан на ${prettyDate(nextDate)}`);
    }, 150);
  },

  /* =========================================================
     3. УМНЫЙ РАЗБОР ПРОСРОЧЕННЫХ ЗАДАЧ
     ========================================================= */
  renderOverdueBanner() {
    const today = todayStr();
    const overdue = (state.tasks || []).filter(t => !t.done && t.date && t.date < today);
    if (!overdue.length) return '';

    if (!this.isProActive()) {
      return `
        <button type="button" class="tp-teaser" onclick="LifeTasksPro.requirePro('Перенос просроченных задач в 1 тап')">
          <div>
            <div class="item-title" style="font-size:13.5px">⏰ Просрочено задач: ${overdue.length} <span class="tp-pro-pill">PRO</span></div>
            <div class="item-sub">Перенести все незакрытые задачи на сегодня в один тап</div>
          </div>
          <span class="set-menu-arr">🔒</span>
        </button>
      `;
    }

    const preview = overdue.slice(0, 3).map(t => `
      <div class="tp-overdue-row">
        <div class="item-main" style="cursor:pointer" onclick="openTaskModal({ editId: ${t.id} })">
          <div class="item-title" style="font-size:13px">${esc(t.title)}</div>
          <div class="item-sub" style="margin-top:1px">${esc(prettyDate(t.date))}</div>
        </div>
        <button type="button" class="qdate-btn" onclick="LifeTasksPro.moveSingleOverdueToToday(${t.id})">На сегодня</button>
      </div>
    `).join('');

    return `
      <div class="tp-overdue-card">
        <div class="tp-overdue-head">
          <div>
            <div class="item-title" style="font-size:14px;color:var(--amber)">⏰ Просрочено: ${overdue.length}</div>
            <div class="item-sub" style="margin-top:1px">Не закрыты за прошлые дни</div>
          </div>
          <button type="button" class="qdate-btn active" onclick="LifeTasksPro.moveAllOverdueToToday()">Перенести всё (${overdue.length})</button>
        </div>
        ${preview}
      </div>
    `;
  },

  moveSingleOverdueToToday(id) {
    if (!this.requirePro('Перенос просроченных задач')) return;
    const t = (state.tasks || []).find(x => x.id === id);
    if (!t) return;
    t.date = todayStr();
    haptic('light');
    saveAndRender();
    showToast('Задача перенесена на сегодня');
  },

  moveAllOverdueToToday() {
    if (!this.requirePro('Перенос просроченных задач')) return;
    const today = todayStr();
    let count = 0;
    (state.tasks || []).forEach(t => {
      if (!t.done && t.date && t.date < today) {
        t.date = today;
        count++;
      }
    });
    if (!count) return;
    haptic('success');
    saveAndRender();
    showToast(`Перенесено задач на сегодня: ${count}`);
  },

  /* =========================================================
     4. ПРОКАЧАННЫЕ ПРИВЫЧКИ (ДНИ НЕДЕЛИ, ИСТОРИЯ, ЗАМОРОЗКА)
     ========================================================= */
  toggleCustomHabitDay(dayNum) {
    const idx = this.customHabitDays.indexOf(dayNum);
    if (idx >= 0) {
      if (this.customHabitDays.length > 1) this.customHabitDays.splice(idx, 1);
    } else {
      this.customHabitDays.push(dayNum);
    }
    this.renderCustomHabitDayPicker();
  },

  renderCustomHabitDayPicker() {
    const sel = document.getElementById('habit-freq');
    const box = document.getElementById('tp-habit-days-picker');
    if (!box) return;
    const show = sel && sel.value === 'custom';
    box.style.display = show ? 'grid' : 'none';
    if (!show) return;

    box.innerHTML = TP_MON_TO_SUN.map(d => {
      const act = this.customHabitDays.includes(d);
      return `<button type="button" class="tp-wd-btn ${act ? 'active' : ''}" onclick="LifeTasksPro.toggleCustomHabitDay(${d})">${TP_WEEKDAY_LABELS[d]}</button>`;
    }).join('');
  },

  formatHabitScheduleLabel(h) {
    if (!h) return 'Каждый день';
    if (h.freq === 'weekdays') return 'По будням (Пн–Пт)';
    if (h.freq === 'custom' && Array.isArray(h.days) && h.days.length) {
      const names = TP_MON_TO_SUN.filter(d => h.days.includes(d)).map(d => TP_WEEKDAY_LABELS[d]);
      return 'Дни: ' + names.join(', ');
    }
    return 'Каждый день';
  },

  isHabitFrozen(habitId, dateKey) {
    this.ensureState();
    const arr = state.habitFreezes[habitId];
    return Array.isArray(arr) && arr.includes(dateKey);
  },

  getMonthFreezeCount(habitId, monthKey) {
    this.ensureState();
    const arr = state.habitFreezes[habitId] || [];
    return arr.filter(d => String(d).startsWith(monthKey)).length;
  },

  freezeHabitDate(habitId, dateKey) {
    if (!this.requirePro('Заморозка серии привычки')) return;
    this.ensureState();
    const targetDate = dateKey || shiftDateKey(todayStr(), -1);
    const monthKey = targetDate.slice(0, 7);
    if (!Array.isArray(state.habitFreezes[habitId])) state.habitFreezes[habitId] = [];
    const arr = state.habitFreezes[habitId];

    if (arr.includes(targetDate)) {
      state.habitFreezes[habitId] = arr.filter(d => d !== targetDate);
      haptic('light');
      saveAndRender();
      showToast('Заморозка снята');
      return;
    }

    if (this.getMonthFreezeCount(habitId, monthKey) >= 2) {
      return showToast('Лимит заморозок: 2 дня в месяц');
    }

    arr.push(targetDate);
    haptic('success');
    saveAndRender();
    showToast(`❄️ Серия заморожена за ${prettyDate(targetDate)}`);
  },

  calcHabitStats(h, daysCount) {
    const n = daysCount || 30;
    const keys = getLastNDays(n);
    let scheduled = 0;
    let completed = 0;
    let frozen = 0;

    keys.forEach(k => {
      if (isHabitScheduled(h, k)) {
        scheduled++;
        if (h.logs && h.logs[k]) completed++;
        else if (this.isHabitFrozen(h.id, k)) frozen++;
      }
    });

    const pct = scheduled > 0 ? Math.round(((completed + frozen) / scheduled) * 100) : 0;

    // Лучшая серия за последние 120 дней
    const longKeys = getLastNDays(120).reverse();
    let best = 0;
    let cur = 0;
    longKeys.forEach(k => {
      if (isHabitScheduled(h, k)) {
        if ((h.logs && h.logs[k]) || this.isHabitFrozen(h.id, k)) {
          cur++;
          if (cur > best) best = cur;
        } else {
          cur = 0;
        }
      }
    });

    return { pct, best, completed, scheduled, frozen };
  },

  toggleHabitHistory(habitId) {
    if (!this.requirePro('История привычек 30/90 дней')) return;
    this.expandedHabitId = (this.expandedHabitId === habitId) ? null : habitId;
    haptic('light');
    if (typeof renderTasksSection === 'function') renderTasksSection();
  },

  setHistoryRange(days) {
    this.historyDays = days;
    if (typeof renderTasksSection === 'function') renderTasksSection();
  },

  renderHabitProBlock(h) {
    this.ensureState();
    const isPro = this.isProActive();
    const st30 = this.calcHabitStats(h, 30);
    const freezesUsed = this.getMonthFreezeCount(h.id, todayStr().slice(0, 7));
    const isOpen = isPro && this.expandedHabitId === h.id;

    let histHtml = '';
    if (isOpen) {
      const keys = getLastNDays(this.historyDays).reverse();
      const stats = this.calcHabitStats(h, this.historyDays);
      histHtml = `
        <div class="tp-modal-sec" style="margin-top:10px;padding-top:10px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <span class="item-sub" style="margin:0">Выполнение: <b>${stats.pct}%</b> (${stats.completed}/${stats.scheduled})</span>
            <div class="seg" style="width:auto;margin:0">
              <button type="button" style="padding:4px 10px;font-size:11.5px" class="${this.historyDays === 30 ? 'active' : ''}" onclick="LifeTasksPro.setHistoryRange(30)">30 дн.</button>
              <button type="button" style="padding:4px 10px;font-size:11.5px" class="${this.historyDays === 90 ? 'active' : ''}" onclick="LifeTasksPro.setHistoryRange(90)">90 дн.</button>
            </div>
          </div>
          <div class="tp-hist-grid">
            ${keys.map(k => {
              const done = !!(h.logs && h.logs[k]);
              const frz = !done && this.isHabitFrozen(h.id, k);
              const cls = done ? 'done' : (frz ? 'frozen' : '');
              const dNum = parseDateKey(k).getDate();
              return `<button type="button" class="tp-hist-cell ${cls}" title="${esc(prettyDate(k))}" onclick="toggleHabitLog(${h.id}, '${k}')">${dNum}</button>`;
            }).join('')}
          </div>
        </div>
      `;
    }

    return `
      <div class="tp-hab-meta">
        <span>30 дн.: <b>${st30.pct}%</b> • Рекорд: <b>${st30.best} дн.</b></span>
        <div class="tp-hab-actions">
          <button type="button" class="tp-freeze-btn" onclick="LifeTasksPro.freezeHabitDate(${h.id}, '${shiftDateKey(todayStr(), -1)}')">❄️ ${2 - freezesUsed}/2</button>
          <button type="button" class="tp-hist-btn" onclick="LifeTasksPro.toggleHabitHistory(${h.id})">${isOpen ? 'Скрыть' : 'История'}${isPro ? '' : ' 🔒'}</button>
        </div>
      </div>
      ${histHtml}
    `;
  },

  /* =========================================================
     5. ТАЙМЕР ФОКУСА (ПОМОДОРО)
     ========================================================= */
  startPomodoro(taskId, minutes) {
    if (!this.requirePro('Таймер Фокуса')) return;
    const t = (state.tasks || []).find(x => x.id === taskId);
    const mins = minutes || this.pomodoro.durationMin || 25;

    this.stopPomodoro(false);
    this.pomodoro = {
      taskId: t ? t.id : null,
      taskTitle: t ? t.title : 'Фокус-сессия',
      durationMin: mins,
      remainingSec: mins * 60,
      running: true,
      intervalId: setInterval(() => this.tickPomodoro(), 1000)
    };
    haptic('success');
    this.renderPomodoroBar();
    if (typeof renderTasksSection === 'function') renderTasksSection();
    showToast(`⏱ Фокус запущен (${mins} мин)`);
  },

  togglePomodoroPause() {
    if (!this.pomodoro.remainingSec && !this.pomodoro.running) return;
    if (this.pomodoro.running) {
      this.pomodoro.running = false;
      if (this.pomodoro.intervalId) clearInterval(this.pomodoro.intervalId);
      this.pomodoro.intervalId = null;
    } else {
      this.pomodoro.running = true;
      this.pomodoro.intervalId = setInterval(() => this.tickPomodoro(), 1000);
    }
    haptic('light');
    this.renderPomodoroBar();
  },

  stopPomodoro(toastMsg) {
    if (this.pomodoro.intervalId) clearInterval(this.pomodoro.intervalId);
    this.pomodoro.intervalId = null;
    this.pomodoro.running = false;
    this.pomodoro.remainingSec = 0;
    this.pomodoro.taskId = null;
    this.pomodoro.taskTitle = '';
    this.renderPomodoroBar();
    if (typeof renderTasksSection === 'function') renderTasksSection();
    if (toastMsg && typeof showToast === 'function') showToast(toastMsg);
  },

  tickPomodoro() {
    if (!this.pomodoro.running) return;
    this.pomodoro.remainingSec -= 1;
    if (this.pomodoro.remainingSec <= 0) {
      const doneTaskId = this.pomodoro.taskId;
      const doneTitle = this.pomodoro.taskTitle;
      this.stopPomodoro(false);
      haptic('success');
      if (doneTaskId && confirm(`⏱ Время фокуса (${doneTitle}) вышло! Отметить задачу выполненной?`)) {
        toggleTask(doneTaskId);
      } else {
        showToast(`⏱ Фокус завершён: ${doneTitle}`);
      }
      return;
    }
    this.renderPomodoroBar();
  },

  renderPomodoroBar() {
    const bar = document.getElementById('tp-focus-bar');
    if (!bar) return;
    if (!this.pomodoro.remainingSec && !this.pomodoro.running) {
      bar.style.display = 'none';
      return;
    }
    const mins = Math.floor(this.pomodoro.remainingSec / 60);
    const secs = this.pomodoro.remainingSec % 60;
    const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    bar.style.display = 'flex';
    bar.innerHTML = `
      <div style="min-width:0">
        <div class="tp-focus-time">⏱ ${timeStr}</div>
        <div class="tp-focus-title">${esc(this.pomodoro.taskTitle)}</div>
      </div>
      <div class="tp-focus-actions">
        <button type="button" class="qdate-btn" onclick="LifeTasksPro.togglePomodoroPause()">${this.pomodoro.running ? 'Пауза' : 'Далее'}</button>
        <button type="button" class="del" onclick="LifeTasksPro.stopPomodoro('Таймер остановлен')">×</button>
      </div>
    `;
  },

  /* =========================================================
     ДИНАМИЧЕСКИЕ ЭЛЕМЕНТЫ В МОДАЛКАХ
     ========================================================= */
  ensureModals() {
    if (!document.getElementById('tp-tag-modal')) {
      const wrap = document.createElement('div');
      wrap.innerHTML = `
        <div class="modal-bg" id="tp-tag-modal" onclick="if(event.target===this) this.classList.remove('open')">
          <div class="sheet">
            <div class="sheet-head">
              <div class="sheet-title">🏷 Свои цветные теги</div>
              <button type="button" class="del" onclick="document.getElementById('tp-tag-modal').classList.remove('open')">×</button>
            </div>
            <div class="field">
              <label class="field-lbl" for="tpt-name">Название тега</label>
              <input id="tpt-name" type="text" placeholder="Напр. Дом, Здоровье, Проект">
            </div>
            <div class="field">
              <span class="field-lbl">Цвет</span>
              <div class="tp-color-row" id="tpt-colors"></div>
            </div>
            <button type="button" class="btn-blue" style="margin-bottom:14px" onclick="LifeTasksPro.saveCustomTag()">+ Добавить тег</button>
            <span class="field-lbl">Мои теги</span>
            <div id="tpt-existing" style="max-height:190px;overflow-y:auto"></div>
          </div>
        </div>
      `;
      document.body.appendChild(wrap);
    }

    // Встраиваем чек-лист и повтор в #task-modal один раз
    const tmSubmit = document.getElementById('tm-submit-btn');
    if (tmSubmit && !document.getElementById('tp-task-extras-box')) {
      const box = document.createElement('div');
      box.id = 'tp-task-extras-box';
      box.className = 'tp-modal-sec';
      box.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
          <span class="field-lbl" style="margin:0">☑ Чек-лист подзадач <span id="tm-pro-extras-badge" class="tp-pro-pill">PRO</span></span>
        </div>
        <div class="row" style="margin-bottom:6px">
          <input id="tm-subtask-input" type="text" placeholder="Добавить шаг..." onkeydown="if(event.key==='Enter'){event.preventDefault();LifeTasksPro.addDraftSubtask();}">
          <button type="button" class="qdate-btn" onclick="LifeTasksPro.addDraftSubtask()">+ Шаг</button>
        </div>
        <div id="tm-subtasks-list"></div>

        <div style="margin-top:10px">
          <label class="field-lbl" for="tm-repeat-type">🔁 Повтор задачи</label>
          <select id="tm-repeat-type" onchange="LifeTasksPro.onRepeatTypeChange(this.value)">
            <option value="none">Не повторять</option>
            <option value="daily">Каждый день</option>
            <option value="weekdays">По будням (Пн–Пт)</option>
            <option value="weekly">Раз в неделю</option>
            <option value="monthly">Раз в месяц</option>
            <option value="days">Раз в N дней</option>
          </select>
        </div>
        <div id="tm-repeat-interval-wrap" class="row" style="display:none;margin-top:8px;align-items:center">
          <span class="item-sub" style="margin:0">Каждые</span>
          <input id="tm-repeat-interval" type="number" min="1" max="365" value="2" style="width:84px" oninput="LifeTasksPro.onRepeatIntervalChange(this.value)">
          <span class="item-sub" style="margin:0">дн.</span>
        </div>
      `;
      tmSubmit.parentNode.insertBefore(box, tmSubmit);
    }

    // Встраиваем выбор своих дней недели в форму привычек один раз
    const habFreq = document.getElementById('habit-freq');
    if (habFreq && !document.getElementById('tp-habit-days-picker')) {
      if (!Array.from(habFreq.options).some(o => o.value === 'custom')) {
        const opt = document.createElement('option');
        opt.value = 'custom';
        opt.textContent = 'Свои дни (PRO)';
        habFreq.appendChild(opt);
      }
      habFreq.addEventListener('change', () => {
        if (habFreq.value === 'custom' && !this.requirePro('Свои дни недели для привычек')) {
          habFreq.value = 'daily';
        }
        this.renderCustomHabitDayPicker();
      });

      const picker = document.createElement('div');
      picker.id = 'tp-habit-days-picker';
      picker.className = 'tp-wd-row';
      picker.style.display = 'none';
      habFreq.parentNode.parentNode.appendChild(picker);
    }
  }
};
