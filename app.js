function applyTheme(theme) {
  const t = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', t);
  document.getElementById('th-dark').classList.toggle('active', t === 'dark');
  document.getElementById('th-light').classList.toggle('active', t === 'light');
  if (tg) {
    const hex = t === 'light' ? '#f2f4f8' : '#0c0e14';
    try {
      tg.setHeaderColor(hex);
      tg.setBackgroundColor(hex);
    } catch (e) {}
  }
}

function setTheme(theme) {
  state.settings.theme = theme;
  applyTheme(theme);
  DB.save(state);
  showToast(theme === 'light' ? 'Светлая тема' : 'Тёмная тема');
}

function togglePrivacy() {
  state.settings.hideNumbers = !state.settings.hideNumbers;
  document.getElementById('sw-privacy').classList.toggle('on', state.settings.hideNumbers);
  DB.save(state);
  render();
}

function selectDate(key) {
  selectedDate = key;
  render();
}

function switchTab(tab, sub) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('view-' + tab).classList.add('active');
  const navBtn = document.querySelector('.nav-btn[data-tab="' + tab + '"]');
  if (navBtn) navBtn.classList.add('active');

  if (tab === 'tasks' && sub) setTasksMode(sub);
  if (tab === 'finance' && sub) setFinFilter(sub);
  if (tab === 'body' && sub) setBodySub(sub);
  if (tab === 'settings') fillSettingsForm();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function openQuickModal(type) {
  setFormType(type || 'task');
  document.getElementById('modal-date-lbl').textContent = 'Дата: ' + prettyDate(selectedDate);
  document.getElementById('quick-modal').classList.add('open');
}

function closeModal() {
  document.getElementById('quick-modal').classList.remove('open');
}

function setFormType(type) {
  ['task', 'finance', 'sleep', 'metric'].forEach(t => {
    document.getElementById('form-' + t).style.display = (t === type) ? 'block' : 'none';
    document.getElementById('seg-' + t).classList.toggle('active', t === type);
  });
}

function fillSettingsForm() {
  document.getElementById('set-name').value = state.settings.name || '';
  document.getElementById('set-gender').value = state.settings.gender || '';
  document.getElementById('set-age').value = state.settings.age || '';
  document.getElementById('set-height').value = state.settings.height || '';
  document.getElementById('set-weight').value = state.settings.weight || '';
  document.getElementById('sw-privacy').classList.toggle('on', !!state.settings.hideNumbers);

  const norm = getHealthySleepNorm(state.settings.age);
  const hintEl = document.getElementById('settings-sleep-hint');
  if (hintEl) {
    hintEl.textContent = 'Норма здорового сна (' + norm.group + '): ' + norm.label;
  }
  applyTheme(state.settings.theme);
}

function saveSettings() {
  state.settings.name = document.getElementById('set-name').value.trim();
  state.settings.gender = document.getElementById('set-gender').value;

  const age = parseInt(document.getElementById('set-age').value, 10);
  const height = parseFloat(document.getElementById('set-height').value);
  const weight = parseFloat(document.getElementById('set-weight').value);

  state.settings.age = (age > 0 && age < 120) ? age : '';
  state.settings.height = (height > 0 && height < 260) ? height : '';
  state.settings.weight = (weight > 0 && weight < 400) ? weight : '';

  fillSettingsForm();
  saveAndRender();
  showToast('Настройки сохранены');
}

function copyBackup() {
  const json = JSON.stringify(state);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(json).then(() => showToast('Бэкап скопирован')).catch(() => {
      document.getElementById('backup-input').value = json;
      showToast('Бэкап вставлен в поле ниже');
    });
  } else {
    document.getElementById('backup-input').value = json;
    showToast('Бэкап вставлен в поле ниже');
  }
}

function restoreBackup() {
  const raw = document.getElementById('backup-input').value.trim();
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.tasks) || !Array.isArray(parsed.finances)) {
      showToast('Неверный формат копии');
      return;
    }
    state = Object.assign({
      tasks: [], habits: [], finances: [], sleep: [], metrics: []
    }, parsed);
    state.settings = Object.assign({}, DEFAULT_SETTINGS, parsed.settings || {});
    applyTheme(state.settings.theme);
    document.getElementById('backup-input').value = '';
    saveAndRender();
    fillSettingsForm();
    showToast('Данные восстановлены');
  } catch (e) {
    showToast('Ошибка чтения JSON');
  }
}

function clearAllData() {
  if (!confirm('Удалить все задачи, привычки, расходы, сон и замеры?')) return;
  state.tasks = [];
  state.habits = [];
  state.finances = [];
  state.sleep = [];
  state.metrics = [];
  saveAndRender();
  showToast('Все записи очищены');
}

function calcDayScore(dateKey) {
  const parts = [];

  const dTasks = state.tasks.filter(t => t.date === dateKey);
  if (dTasks.length > 0) {
    parts.push((dTasks.filter(t => t.done).length / dTasks.length) * 100);
  }

  const schedHabits = state.habits.filter(h => isHabitScheduled(h, dateKey));
  if (schedHabits.length > 0) {
    const doneH = schedHabits.filter(h => h.logs && h.logs[dateKey]).length;
    parts.push((doneH / schedHabits.length) * 100);
  }

  const dSleep = state.sleep.find(s => s.date === dateKey);
  if (dSleep) {
    const norm = getHealthySleepNorm(state.settings.age);
    const pct = dSleep.hours >= norm.min ? 100 : Math.round((dSleep.hours / norm.min) * 100);
    parts.push(pct);
  }

  if (!parts.length) return 0;
  return Math.round(parts.reduce((a, b) => a + b, 0) / parts.length);
}

function render() {
  const h = new Date().getHours();
  const greet = h < 6 ? 'Доброй ночи,' : h < 12 ? 'Доброе утро,' : h < 18 ? 'Добрый день,' : 'Добрый вечер,';
  document.getElementById('greet-time').textContent = greet;

  const tgUser = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
  const displayName = state.settings.name || (tgUser && tgUser.first_name) || 'Дисциплина';
  document.getElementById('greet-name').textContent = displayName;

  const today = todayStr();
  document.getElementById('day-label').textContent = selectedDate === today ? 'Сегодня:' : 'Выбранный день:';
  document.getElementById('day-date').textContent = prettyDate(selectedDate);
  document.getElementById('btn-back-today').style.display = selectedDate === today ? 'none' : 'inline-block';

  const stripDays = getLastNDays(6);
  document.getElementById('cal-strip').innerHTML = stripDays.map(key => {
    const d = parseDateKey(key);
    const hasTask = state.tasks.some(t => t.date === key && t.done) ||
                    state.habits.some(hb => hb.logs && hb.logs[key]);
    const hasFin = state.finances.some(f => f.date === key);
    const hasSleep = state.sleep.some(s => s.date === key);
    return `
      <button class="cal-day ${key === selectedDate ? 'active' : ''}" onclick="selectDate('${key}')">
        <span class="cal-wd">${WEEKDAYS[d.getDay()]}</span>
        <span class="cal-num">${d.getDate()}</span>
        <span class="cal-dots">
          <span class="dot ${hasTask ? 'mint' : ''}"></span>
          <span class="dot ${hasFin ? 'amber' : ''}"></span>
          <span class="dot ${hasSleep ? 'blue' : ''}"></span>
        </span>
      </button>
    `;
  }).join('');

  const dayScore = calcDayScore(selectedDate);
  const last7 = getLastNDays(7);
  const avg7Score = Math.round(last7.reduce((acc, k) => acc + calcDayScore(k), 0) / 7);

  document.getElementById('prog-pct').textContent = dayScore + '%';
  document.getElementById('prog-bar').style.width = dayScore + '%';
  document.getElementById('prog-done').textContent = dayScore + '%';
  document.getElementById('prog-avg').textContent = avg7Score + '%';

  // Плитка: Задачи
  const dTasks = state.tasks.filter(t => t.date === selectedDate);
  const dDone = dTasks.filter(t => t.done).length;
  const tPct = dTasks.length ? Math.round((dDone / dTasks.length) * 100) : 0;
  const focusTotal = dTasks.reduce((a, t) => a + (t.focusSec || 0), 0);
  const schedH = state.habits.filter(hb => isHabitScheduled(hb, selectedDate));
  const doneH = schedH.filter(hb => hb.logs && hb.logs[selectedDate]).length;

  document.getElementById('num-tasks').textContent = dDone;
  document.getElementById('pct-tasks').textContent = tPct + '%';
  document.getElementById('bar-tasks').style.width = tPct + '%';
  document.getElementById('of-tasks').textContent = 'из ' + dTasks.length + ' задач';
  const taskFoot = [];
  if (schedH.length) taskFoot.push('привычки ' + doneH + '/' + schedH.length);
  if (focusTotal >= 5) taskFoot.push('фокус ' + fmtFocusShort(focusTotal));
  document.getElementById('foot-tasks').textContent = taskFoot.length ? taskFoot.join(' • ') : 'нажмите для плана';

  // Плитка: Расходы
  const monthKey = selectedDate.slice(0, 7);
  const dFin = state.finances.filter(f => f.date === selectedDate);
  const mFin = state.finances.filter(f => (f.date || '').startsWith(monthKey));
  const dSpent = dFin.reduce((a, f) => a + f.amount, 0);
  const mSpent = mFin.reduce((a, f) => a + f.amount, 0);
  const dayShare = mSpent > 0 ? Math.min(100, Math.round((dSpent / mSpent) * 100)) : 0;

  document.getElementById('num-fin').textContent = fmtMoney(dSpent);
  document.getElementById('pct-fin').textContent = dSpent > 0 ? dayShare + '%' : '';
  document.getElementById('bar-fin').style.width = dSpent > 0 ? Math.max(12, dayShare) + '%' : '0%';
  document.getElementById('of-fin').textContent = 'за выбранный день';
  document.getElementById('foot-fin').textContent = 'месяц: ' + fmtMoney(mSpent);

  // Плитка: Сон (по норме здорового сна для возраста)
  const dSleep = state.sleep.find(s => s.date === selectedDate);
  const sleepNorm = getHealthySleepNorm(state.settings.age);
  const sHours = dSleep ? dSleep.hours : 0;
  const sPct = dSleep
    ? (sHours >= sleepNorm.min ? 100 : Math.round((sHours / sleepNorm.min) * 100))
    : 0;
  const s7 = state.sleep.filter(s => last7.includes(s.date));
  const s7Avg = s7.length ? (s7.reduce((a, s) => a + s.hours, 0) / s7.length).toFixed(1) : null;

  document.getElementById('num-sleep').textContent = dSleep ? sHours + ' ч' : '—';
  document.getElementById('pct-sleep').textContent = dSleep ? (sHours > sleepNorm.max ? 'выше' : sPct + '%') : '0%';
  document.getElementById('bar-sleep').style.width = sPct + '%';
  document.getElementById('of-sleep').textContent = 'норма ' + sleepNorm.label;
  document.getElementById('foot-sleep').textContent = s7Avg ? 'ср. ' + s7Avg + ' ч за 7 дн.' : 'нет записей за 7 дн.';

  // Плитка: Авто
  const mCar = mFin.filter(f => f.isCar).reduce((a, f) => a + f.amount, 0);
  const carShare = mSpent > 0 ? Math.round((mCar / mSpent) * 100) : 0;
  document.getElementById('num-car').textContent = fmtMoney(mCar);
  document.getElementById('pct-car').textContent = carShare + '%';
  document.getElementById('bar-car').style.width = carShare + '%';
  document.getElementById('foot-car').textContent = 'доля от трат месяца';

  // Плитка: Питание
  const mFood = mFin.filter(f => f.category === 'Питание').reduce((a, f) => a + f.amount, 0);
  const dFood = dFin.filter(f => f.category === 'Питание').reduce((a, f) => a + f.amount, 0);
  const foodShare = mSpent > 0 ? Math.round((mFood / mSpent) * 100) : 0;
  document.getElementById('num-food').textContent = fmtMoney(mFood);
  document.getElementById('pct-food').textContent = foodShare + '%';
  document.getElementById('bar-food').style.width = foodShare + '%';
  document.getElementById('foot-food').textContent = 'за день: ' + fmtMoney(dFood);

  // Плитка: Замеры
  const dMet = state.metrics.find(m => m.date === selectedDate) || state.metrics[0];
  if (dMet) {
    document.getElementById('lbl-metric').textContent = dMet.name;
    document.getElementById('num-metric').textContent = state.settings.hideNumbers ? '•••' : dMet.value;
    document.getElementById('unit-metric').textContent = dMet.unit || '';
    document.getElementById('bar-metric').style.width = '100%';
    document.getElementById('of-metric').textContent = prettyDate(dMet.date);
  } else {
    document.getElementById('lbl-metric').textContent = 'Замеры';
    document.getElementById('num-metric').textContent = '—';
    document.getElementById('unit-metric').textContent = '';
    document.getElementById('bar-metric').style.width = '0%';
    document.getElementById('of-metric').textContent = 'ручной ввод';
  }
  document.getElementById('foot-metric').textContent = 'всего записей: ' + state.metrics.length;

  renderTasksSection();
  renderFinanceList();
  renderBodyLists();
}

document.getElementById('app-version').textContent = 'v' + APP_VERSION;
document.getElementById('dev-username').textContent = '@' + DEV_USERNAME;

DB.load(saved => {
  if (saved) {
    state = Object.assign({
      tasks: [], habits: [], finances: [], sleep: [], metrics: []
    }, saved);
    state.settings = Object.assign({}, DEFAULT_SETTINGS, saved.settings || {});
  }
  applyTheme(state.settings.theme);
  render();
});