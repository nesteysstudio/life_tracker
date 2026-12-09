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
  document.getElementById('set-focus').value = state.settings.focus || '';
  document.getElementById('set-daily').value = state.settings.dailyBudget || 2000;
  document.getElementById('set-monthly').value = state.budgetLimit || 50000;
  document.getElementById('set-sleep').value = state.settings.sleepGoal || 8;
  document.getElementById('sw-privacy').classList.toggle('on', !!state.settings.hideNumbers);
  applyTheme(state.settings.theme);
}

function saveSettings() {
  state.settings.name = document.getElementById('set-name').value.trim();
  state.settings.focus = document.getElementById('set-focus').value.trim() || DEFAULT_SETTINGS.focus;
  const d = parseFloat(document.getElementById('set-daily').value);
  const m = parseFloat(document.getElementById('set-monthly').value);
  const s = parseFloat(document.getElementById('set-sleep').value);
  if (d > 0) state.settings.dailyBudget = d;
  if (m > 0) state.budgetLimit = m;
  if (s > 0) state.settings.sleepGoal = s;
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
      tasks: [], finances: [], sleep: [], metrics: [], budgetLimit: 50000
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
  if (!confirm('Удалить все задачи, расходы, сон и замеры?')) return;
  state.tasks = [];
  state.finances = [];
  state.sleep = [];
  state.metrics = [];
  saveAndRender();
  showToast('Все записи очищены');
}

function calcDayScore(dateKey) {
  const dTasks = state.tasks.filter(t => t.date === dateKey);
  const taskPct = dTasks.length ? (dTasks.filter(t => t.done).length / dTasks.length) * 100 : 0;

  const dSleep = state.sleep.find(s => s.date === dateKey);
  const sleepGoal = state.settings.sleepGoal || 8;
  const sleepPct = dSleep ? Math.min(100, (dSleep.hours / sleepGoal) * 100) : 0;

  const dFin = state.finances.filter(f => f.date === dateKey);
  const dMet = state.metrics.filter(m => m.date === dateKey);
  const dSpent = dFin.reduce((a, f) => a + f.amount, 0);
  const dailyLim = state.settings.dailyBudget || 2000;

  let ctrlPct = 0;
  if (dMet.length > 0 || dFin.length > 0) {
    ctrlPct = dSpent <= dailyLim ? 100 : 50;
  }

  return Math.round((taskPct + sleepPct + ctrlPct) / 3);
}

function render() {
  const h = new Date().getHours();
  const greet = h < 6 ? 'Доброй ночи,' : h < 12 ? 'Доброе утро,' : h < 18 ? 'Добрый день,' : 'Добрый вечер,';
  document.getElementById('greet-time').textContent = greet;

  const tgUser = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
  const displayName = state.settings.name || (tgUser && tgUser.first_name) || 'Дисциплина';
  document.getElementById('greet-name').textContent = displayName;
  document.getElementById('focus-text').textContent = state.settings.focus || DEFAULT_SETTINGS.focus;

  const today = todayStr();
  document.getElementById('day-label').textContent = selectedDate === today ? 'Сегодня:' : 'Выбранный день:';
  document.getElementById('day-date').textContent = prettyDate(selectedDate);
  document.getElementById('btn-back-today').style.display = selectedDate === today ? 'none' : 'inline-block';

  const stripDays = getLastNDays(6);
  document.getElementById('cal-strip').innerHTML = stripDays.map(key => {
    const d = parseDateKey(key);
    const hasTask = state.tasks.some(t => t.date === key && t.done);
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

  const dTasks = state.tasks.filter(t => t.date === selectedDate);
  const dDone = dTasks.filter(t => t.done).length;
  const tPct = dTasks.length ? Math.round((dDone / dTasks.length) * 100) : 0;
  const t7Days = last7.map(k => {
    const list = state.tasks.filter(t => t.date === k);
    return list.length ? (list.filter(t => t.done).length / list.length) * 100 : null;
  }).filter(v => v !== null);
  const t7Avg = t7Days.length ? Math.round(t7Days.reduce((a, b) => a + b, 0) / t7Days.length) : 0;

  document.getElementById('num-tasks').textContent = dDone;
  document.getElementById('pct-tasks').textContent = tPct + '%';
  document.getElementById('bar-tasks').style.width = tPct + '%';
  document.getElementById('of-tasks').textContent = 'из ' + dTasks.length + ' задач';
  document.getElementById('foot-tasks').textContent = 'ср. ' + t7Avg + '% за 7 дн.';

  const monthKey = selectedDate.slice(0, 7);
  const dFin = state.finances.filter(f => f.date === selectedDate);
  const mFin = state.finances.filter(f => (f.date || '').startsWith(monthKey));
  const dSpent = dFin.reduce((a, f) => a + f.amount, 0);
  const mSpent = mFin.reduce((a, f) => a + f.amount, 0);
  const dailyLim = state.settings.dailyBudget || 2000;
  const finPct = Math.min(100, Math.round((dSpent / dailyLim) * 100));

  document.getElementById('num-fin').textContent = fmtMoney(dSpent);
  document.getElementById('pct-fin').textContent = Math.round((dSpent / dailyLim) * 100) + '%';
  document.getElementById('bar-fin').style.width = finPct + '%';
  document.getElementById('of-fin').textContent = 'из ' + fmtMoney(dailyLim);
  document.getElementById('foot-fin').textContent = 'месяц: ' + fmtMoney(mSpent);

  const dSleep = state.sleep.find(s => s.date === selectedDate);
  const sleepGoal = state.settings.sleepGoal || 8;
  const sHours = dSleep ? dSleep.hours : 0;
  const sPct = Math.min(100, Math.round((sHours / sleepGoal) * 100));
  const s7 = state.sleep.filter(s => last7.includes(s.date));
  const s7Avg = s7.length ? (s7.reduce((a, s) => a + s.hours, 0) / s7.length).toFixed(1) : null;

  document.getElementById('num-sleep').textContent = dSleep ? sHours + ' ч' : '—';
  document.getElementById('pct-sleep').textContent = sPct + '%';
  document.getElementById('bar-sleep').style.width = sPct + '%';
  document.getElementById('of-sleep').textContent = 'из ' + sleepGoal + ' ч';
  document.getElementById('foot-sleep').textContent = s7Avg ? 'ср. ' + s7Avg + ' ч за 7 дн.' : 'нет записей за 7 дн.';

  const mCar = mFin.filter(f => f.isCar).reduce((a, f) => a + f.amount, 0);
  const carShare = mSpent > 0 ? Math.round((mCar / mSpent) * 100) : 0;
  document.getElementById('num-car').textContent = fmtMoney(mCar);
  document.getElementById('pct-car').textContent = carShare + '%';
  document.getElementById('bar-car').style.width = carShare + '%';
  document.getElementById('foot-car').textContent = 'доля от трат месяца';

  const mFood = mFin.filter(f => f.category === 'Питание').reduce((a, f) => a + f.amount, 0);
  const dFood = dFin.filter(f => f.category === 'Питание').reduce((a, f) => a + f.amount, 0);
  const foodShare = mSpent > 0 ? Math.round((mFood / mSpent) * 100) : 0;
  document.getElementById('num-food').textContent = fmtMoney(mFood);
  document.getElementById('pct-food').textContent = foodShare + '%';
  document.getElementById('bar-food').style.width = foodShare + '%';
  document.getElementById('foot-food').textContent = 'за день: ' + fmtMoney(dFood);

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

  renderTasksList();
  renderFinanceList();
  renderBodyLists();
}

// Запуск приложения
document.getElementById('app-version').textContent = 'v' + APP_VERSION;
document.getElementById('dev-username').textContent = '@' + DEV_USERNAME;

DB.load(saved => {
  if (saved) {
    state = Object.assign({
      tasks: [], finances: [], sleep: [], metrics: [], budgetLimit: 50000
    }, saved);
    state.settings = Object.assign({}, DEFAULT_SETTINGS, saved.settings || {});
  }
  applyTheme(state.settings.theme);
  render();
});
