let autoFilter = 'all'; // 'all' | 'fuel' | 'service' | 'expense'
let editingAutoId = null;
let editingAutoRemId = null;
let amOpType = 'fuel'; // 'fuel' | 'service' | 'expense'

const AUTO_SERVICE_CATS = [
  'Замена масла и фильтра',
  'Воздушный / салонный фильтр',
  'Тормозная система',
  'Подвеска и ходовая',
  'Шины / Шиномонтаж',
  'Аккумулятор и электрика',
  'Плановое ТО / Диагностика',
  'Кузов и ремонт'
];

const AUTO_EXPENSE_CATS = [
  'ОСАГО / КАСКО',
  'Мойка и детейлинг',
  'Парковка / Платные дороги',
  'Штрафы ГИБДД',
  'Налог / Техосмотр',
  'Автохимия и аксессуары'
];

function updateFloatingAutoBtn() {
  const wrap = document.getElementById('fab-auto-wrap');
  if (!wrap) return;
  wrap.classList.toggle('visible', currentTab === 'spheres' && activeSphere === 'auto');
}

function setAutoFilter(f) {
  autoFilter = f;
  ['all', 'fuel', 'service', 'expense'].forEach(k => {
    const btn = document.getElementById('af-' + k);
    if (btn) btn.classList.toggle('active', k === f);
  });
  renderAutoSphere();
}

function getActiveAutoCar() {
  if (typeof LifeAutoPro !== 'undefined') return LifeAutoPro.getActiveCar();
  return state.autoProfile || { id: 'default', name: 'Мой автомобиль', fuelType: 'АИ-95', odometer: 0 };
}

function getActiveAutoCarId() {
  if (typeof LifeAutoPro !== 'undefined') return LifeAutoPro.getActiveCarId();
  return 'default';
}

function getActiveCarLogs() {
  if (typeof LifeAutoPro !== 'undefined') return LifeAutoPro.getCarLogs();
  return state.autoLogs || [];
}

function getActiveCarReminders() {
  if (typeof LifeAutoPro !== 'undefined') return LifeAutoPro.getCarReminders();
  return state.autoReminders || [];
}

function ensureAutoDefaults() {
  if (!state.autoProfile || typeof state.autoProfile !== 'object') {
    state.autoProfile = { name: 'Мой автомобиль', fuelType: 'АИ-95', odometer: 0 };
  }
  if (!Array.isArray(state.autoLogs)) state.autoLogs = [];
  if (!Array.isArray(state.autoReminders)) state.autoReminders = [];

  if (typeof LifeAutoPro !== 'undefined') LifeAutoPro.ensureState();

  if (!state.autoRemindersInit && state.autoReminders.length === 0) {
    const odo = Number(state.autoProfile.odometer || 0);
    const today = todayStr();
    state.autoReminders = [
      { id: 101, carId: 'default', title: 'Замена масла и фильтра', intervalKm: 8000, intervalDays: 365, lastOdo: odo, lastDate: today },
      { id: 102, carId: 'default', title: 'Воздушный и салонный фильтры', intervalKm: 15000, intervalDays: 365, lastOdo: odo, lastDate: today },
      { id: 103, carId: 'default', title: 'Полис ОСАГО', intervalKm: 0, intervalDays: 365, lastOdo: odo, lastDate: today }
    ];
    state.autoRemindersInit = true;
  }
}

/* --- Расчёт статистики расхода (л/100 км) и цены 1 км --- */
function computeAutoStats() {
  ensureAutoDefaults();
  const car = getActiveAutoCar();
  const logs = getActiveCarLogs().slice();
  const fuelAsc = logs
    .filter(l => l.type === 'fuel' && Number(l.odometer) > 0 && Number(l.liters) > 0)
    .sort((a, b) => Number(a.odometer) - Number(b.odometer));

  const tankRates = {};
  let lastFullIdx = -1;
  let totalFullLiters = 0;
  let totalFullDist = 0;

  for (let i = 0; i < fuelAsc.length; i++) {
    if (fuelAsc[i].fullTank) {
      if (lastFullIdx !== -1) {
        const dist = Number(fuelAsc[i].odometer) - Number(fuelAsc[lastFullIdx].odometer);
        let litersSum = 0;
        for (let j = lastFullIdx + 1; j <= i; j++) {
          litersSum += Number(fuelAsc[j].liters || 0);
        }
        if (dist > 0 && litersSum > 0) {
          const rate = (litersSum / dist) * 100;
          tankRates[fuelAsc[i].id] = Number(rate.toFixed(1));
          totalFullLiters += litersSum;
          totalFullDist += dist;
        }
      }
      lastFullIdx = i;
    }
  }

  let avgConsumption = null;
  if (totalFullDist > 0) {
    avgConsumption = Number(((totalFullLiters / totalFullDist) * 100).toFixed(1));
  } else if (fuelAsc.length >= 2) {
    const firstOdo = Number(fuelAsc[0].odometer);
    const lastOdo = Number(fuelAsc[fuelAsc.length - 1].odometer);
    const dist = lastOdo - firstOdo;
    const litersAfterFirst = fuelAsc.slice(1).reduce((s, x) => s + Number(x.liters || 0), 0);
    if (dist > 0 && litersAfterFirst > 0) {
      avgConsumption = Number(((litersAfterFirst / dist) * 100).toFixed(1));
    }
  }

  // Средняя и последняя цена за литр
  const fuelWithLiters = logs.filter(l => l.type === 'fuel' && Number(l.liters) > 0 && Number(l.amount) > 0);
  const sumFuelRub = fuelWithLiters.reduce((s, x) => s + Number(x.amount || 0), 0);
  const sumFuelL = fuelWithLiters.reduce((s, x) => s + Number(x.liters || 0), 0);
  const avgPricePerLiter = sumFuelL > 0 ? Number((sumFuelRub / sumFuelL).toFixed(2)) : null;
  const lastFuel = fuelWithLiters[0];
  const lastPricePerLiter = lastFuel
    ? Number((Number(lastFuel.amount) / Number(lastFuel.liters)).toFixed(2))
    : avgPricePerLiter;

  // Стоимость 1 км пробега
  const allOdos = logs.map(l => Number(l.odometer || 0)).filter(x => x > 0);
  if (Number(car.odometer) > 0) allOdos.push(Number(car.odometer));
  let costPerKm = null;
  let trackedDist = 0;
  if (allOdos.length >= 2) {
    const minOdo = Math.min(...allOdos);
    const maxOdo = Math.max(...allOdos);
    trackedDist = maxOdo - minOdo;
    const totalSpent = logs.reduce((s, x) => s + Number(x.amount || 0), 0);
    if (trackedDist >= 10 && totalSpent > 0) {
      costPerKm = Number((totalSpent / trackedDist).toFixed(1));
    }
  }

  return {
    tankRates,
    avgConsumption,
    avgPricePerLiter,
    lastPricePerLiter,
    costPerKm,
    trackedDist
  };
}

/* --- Профиль автомобиля (Гараж) --- */
function openAutoProfileModal() {
  ensureAutoDefaults();
  const car = getActiveAutoCar();
  document.getElementById('ap-name').value = car.name || '';
  document.getElementById('ap-fuel-type').value = car.fuelType || 'АИ-95';
  document.getElementById('ap-odometer').value = car.odometer || '';
  document.getElementById('auto-profile-modal').classList.add('open');
}

function closeAutoProfileModal() {
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  document.getElementById('auto-profile-modal').classList.remove('open');
}

function saveAutoProfile() {
  ensureAutoDefaults();
  const car = getActiveAutoCar();
  const name = document.getElementById('ap-name').value.trim() || 'Мой автомобиль';
  const fuelType = document.getElementById('ap-fuel-type').value;
  const odo = parseInt(document.getElementById('ap-odometer').value, 10) || 0;

  car.name = name;
  car.fuelType = fuelType;
  if (odo >= 0) car.odometer = odo;

  if (typeof LifeAutoPro !== 'undefined') {
    LifeAutoPro.syncActiveCarToProfile();
  } else {
    state.autoProfile.name = name;
    state.autoProfile.fuelType = fuelType;
    if (odo >= 0) state.autoProfile.odometer = odo;
  }

  closeAutoProfileModal();
  haptic('success');
  saveAndRender();
  showToast('Данные автомобиля сохранены');
}

/* --- Запись по авто (Заправка / ТО / Прочее) --- */
function populateAutoCategories(type, selectedCat) {
  const sel = document.getElementById('am-cat');
  if (!sel) return;
  const list = type === 'service' ? AUTO_SERVICE_CATS : AUTO_EXPENSE_CATS;
  sel.innerHTML = list.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
  if (selectedCat) sel.value = selectedCat;
}

function setAutoOpType(type) {
  amOpType = type;
  ['fuel', 'service', 'expense'].forEach(t => {
    const b = document.getElementById('at-' + t);
    if (b) b.classList.toggle('active', t === type);
  });
  document.getElementById('am-fuel-wrap').style.display = (type === 'fuel') ? 'block' : 'none';
  document.getElementById('am-cat-wrap').style.display = (type === 'fuel') ? 'none' : 'block';
  if (type !== 'fuel') populateAutoCategories(type);
}

function syncFuelInputs(source) {
  const amtEl = document.getElementById('am-amount');
  const litEl = document.getElementById('am-liters');
  const prcEl = document.getElementById('am-price-l');
  const amt = parseFloat(amtEl.value);
  const lit = parseFloat(litEl.value);
  const prc = parseFloat(prcEl.value);

  if (source === 'liters' && lit > 0 && prc > 0 && (!amt || amt <= 0)) {
    amtEl.value = (lit * prc).toFixed(0);
  } else if (source === 'price' && lit > 0 && prc > 0) {
    amtEl.value = (lit * prc).toFixed(0);
  } else if (source === 'amount' && amt > 0 && lit > 0) {
    prcEl.value = (amt / lit).toFixed(2);
  }
}

function openAutoModal(opts) {
  ensureAutoDefaults();
  if (typeof LifeFinancePro !== 'undefined') LifeFinancePro.syncWalletSelects();
  const o = opts || {};
  const car = getActiveAutoCar();
  editingAutoId = null;

  document.getElementById('am-modal-title').textContent = 'Новая запись по авто';
  document.getElementById('am-submit-btn').textContent = 'Сохранить запись';
  document.getElementById('am-amount').value = '';
  document.getElementById('am-date').value = o.date || selectedDate || todayStr();
  document.getElementById('am-odometer').value = car.odometer || '';
  document.getElementById('am-liters').value = '';
  const stats = computeAutoStats();
  document.getElementById('am-price-l').value = stats.lastPricePerLiter || '';
  document.getElementById('am-full-tank').checked = true;
  document.getElementById('am-wallet').value = 'card';
  document.getElementById('am-note').value = '';

  const startType = o.type || 'fuel';
  setAutoOpType(startType);
  if (o.category && startType !== 'fuel') {
    populateAutoCategories(startType, o.category);
  }
  document.getElementById('auto-modal').classList.add('open');
}

function openEditAutoModal(id) {
  ensureAutoDefaults();
  if (typeof LifeFinancePro !== 'undefined') LifeFinancePro.syncWalletSelects();
  const log = state.autoLogs.find(x => x.id === id);
  if (!log) return;
  editingAutoId = id;

  document.getElementById('am-modal-title').textContent = 'Редактировать запись';
  document.getElementById('am-submit-btn').textContent = 'Сохранить изменения';
  document.getElementById('am-amount').value = log.amount || '';
  document.getElementById('am-date').value = log.date || todayStr();
  document.getElementById('am-odometer').value = log.odometer || '';
  document.getElementById('am-liters').value = log.liters || '';
  document.getElementById('am-price-l').value = log.pricePerLiter || '';
  document.getElementById('am-full-tank').checked = !!log.fullTank;
  document.getElementById('am-wallet').value = log.walletId || 'card';
  document.getElementById('am-note').value = log.note || '';

  const type = log.type || 'fuel';
  setAutoOpType(type);
  if (type !== 'fuel') populateAutoCategories(type, log.category);

  document.getElementById('auto-modal').classList.add('open');
}

function closeAutoModal() {
  editingAutoId = null;
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  document.getElementById('auto-modal').classList.remove('open');
}

function syncAutoToFinance(log) {
  const car = getActiveAutoCar();
  const finCat = (log.type === 'fuel') ? 'Авто: Бензин' : 'Авто: ТО/Запчасти';
  const parts = [];
  if (Array.isArray(state.autoCars) && state.autoCars.length > 1 && car.name) {
    parts.push(car.name);
  }
  if (log.type === 'fuel') {
    parts.push((car.fuelType || 'Топливо') + (log.liters ? (' ' + log.liters + ' л') : ''));
  } else {
    parts.push(log.category);
  }
  if (log.odometer) parts.push(Number(log.odometer).toLocaleString('ru-RU') + ' км');
  if (log.note) parts.push(log.note);
  const finNote = parts.join(' • ');

  if (log.linkedFinanceId) {
    const fin = state.finances.find(x => x.id === log.linkedFinanceId);
    if (fin) {
      fin.amount = log.amount;
      fin.date = log.date;
      fin.walletId = log.walletId || 'card';
      fin.category = finCat;
      fin.isCar = true;
      fin.note = finNote;
      return;
    }
  }

  const newFinId = Date.now() + Math.floor(Math.random() * 1000) + 1;
  log.linkedFinanceId = newFinId;
  state.finances.unshift({
    id: newFinId,
    type: 'expense',
    amount: log.amount,
    date: log.date,
    walletId: log.walletId || 'card',
    toWalletId: '',
    category: finCat,
    isCar: true,
    note: finNote
  });
}

function saveAutoFromModal() {
  ensureAutoDefaults();
  const car = getActiveAutoCar();
  const carId = getActiveAutoCarId();
  const amount = parseFloat(document.getElementById('am-amount').value);
  if (!amount || amount <= 0) {
    showToast('Укажите сумму');
    return;
  }
  const date = document.getElementById('am-date').value || selectedDate || todayStr();
  const odometer = parseInt(document.getElementById('am-odometer').value, 10) || 0;
  const walletId = document.getElementById('am-wallet').value || 'card';
  const note = document.getElementById('am-note').value.trim();

  const liters = (amOpType === 'fuel') ? (parseFloat(document.getElementById('am-liters').value) || 0) : 0;
  let pricePerLiter = (amOpType === 'fuel') ? (parseFloat(document.getElementById('am-price-l').value) || 0) : 0;
  if (amOpType === 'fuel' && !pricePerLiter && liters > 0) {
    pricePerLiter = Number((amount / liters).toFixed(2));
  }
  const fullTank = (amOpType === 'fuel') ? !!document.getElementById('am-full-tank').checked : false;
  const category = (amOpType === 'fuel')
    ? ('Заправка ' + (car.fuelType || 'АИ-95'))
    : document.getElementById('am-cat').value;

  if (typeof LifeAutoPro !== 'undefined') {
    LifeAutoPro.updateActiveCarOdometer(odometer);
  } else if (odometer > Number(state.autoProfile.odometer || 0)) {
    state.autoProfile.odometer = odometer;
  }

  if (editingAutoId !== null) {
    const log = state.autoLogs.find(x => x.id === editingAutoId);
    if (log) {
      log.type = amOpType;
      log.amount = amount;
      log.date = date;
      log.odometer = odometer;
      log.liters = liters;
      log.pricePerLiter = pricePerLiter;
      log.fullTank = fullTank;
      log.category = category;
      log.walletId = walletId;
      log.note = note;
      syncAutoToFinance(log);
    }
    closeAutoModal();
    haptic('success');
    saveAndRender();
    showToast('Запись по авто обновлена');
    return;
  }

  const newLog = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    carId,
    type: amOpType,
    amount,
    date,
    odometer,
    liters,
    pricePerLiter,
    fullTank,
    category,
    walletId,
    note,
    linkedFinanceId: null
  };
  syncAutoToFinance(newLog);
  state.autoLogs.unshift(newLog);

  closeAutoModal();
  haptic('success');
  saveAndRender();
  showToast('Запись добавлена и учтена в финансах');
}

function deleteAutoLog(id) {
  const log = (state.autoLogs || []).find(x => x.id === id);
  state.autoLogs = (state.autoLogs || []).filter(x => x.id !== id);
  if (log && log.linkedFinanceId) {
    state.finances = (state.finances || []).filter(f => f.id !== log.linkedFinanceId);
  }
  haptic('light');
  saveAndRender();
  showToast('Запись удалена');
}

/* --- Регламент ТО («Что наступит раньше») --- */
function openAutoRemModal(id) {
  ensureAutoDefaults();
  const car = getActiveAutoCar();
  editingAutoRemId = id || null;
  const r = id ? state.autoReminders.find(x => x.id === id) : null;

  document.getElementById('arm-modal-title').textContent = r ? 'Редактировать регламент' : 'Новое напоминание ТО';
  document.getElementById('arm-title').value = r ? r.title : '';
  document.getElementById('arm-km').value = r ? (r.intervalKm || '') : '10000';
  document.getElementById('arm-days').value = r ? (r.intervalDays || '') : '365';
  document.getElementById('arm-last-odo').value = r ? (r.lastOdo || 0) : (car.odometer || 0);
  document.getElementById('arm-last-date').value = r ? (r.lastDate || todayStr()) : todayStr();
  document.getElementById('auto-rem-modal').classList.add('open');
}

function closeAutoRemModal() {
  editingAutoRemId = null;
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  document.getElementById('auto-rem-modal').classList.remove('open');
}

function saveAutoReminder() {
  ensureAutoDefaults();
  const title = document.getElementById('arm-title').value.trim();
  const intervalKm = Math.max(0, parseInt(document.getElementById('arm-km').value, 10) || 0);
  const intervalDays = Math.max(0, parseInt(document.getElementById('arm-days').value, 10) || 0);
  const lastOdo = Math.max(0, parseInt(document.getElementById('arm-last-odo').value, 10) || 0);
  const lastDate = document.getElementById('arm-last-date').value || todayStr();

  if (!title) {
    showToast('Укажите название работы или документа');
    return;
  }
  if (intervalKm <= 0 && intervalDays <= 0) {
    showToast('Укажите интервал по пробегу или дням');
    return;
  }

  if (editingAutoRemId !== null) {
    const r = state.autoReminders.find(x => x.id === editingAutoRemId);
    if (r) {
      r.title = title;
      r.intervalKm = intervalKm;
      r.intervalDays = intervalDays;
      r.lastOdo = lastOdo;
      r.lastDate = lastDate;
    }
    closeAutoRemModal();
    haptic('success');
    saveAndRender();
    showToast('Регламент обновлён');
    return;
  }

  state.autoReminders.push({
    id: Date.now(),
    carId: getActiveAutoCarId(),
    title,
    intervalKm,
    intervalDays,
    lastOdo,
    lastDate
  });
  closeAutoRemModal();
  haptic('success');
  saveAndRender();
  showToast('Напоминание ТО добавлено');
}

function completeAutoReminder(id) {
  ensureAutoDefaults();
  const car = getActiveAutoCar();
  const r = state.autoReminders.find(x => x.id === id);
  if (!r) return;
  const curOdo = Number(car.odometer || r.lastOdo || 0);
  r.lastOdo = curOdo;
  r.lastDate = todayStr();
  haptic('success');
  saveAndRender();
  showToast('Интервал обновлён от ' + curOdo.toLocaleString('ru-RU') + ' км');
}

function getReminderStatus(r) {
  const car = getActiveAutoCar();
  const curOdo = Number(car.odometer || 0);
  const today = parseDateKey(todayStr());

  let kmRem = null;
  let kmPct = 0;
  if (r.intervalKm > 0) {
    const passed = Math.max(0, curOdo - Number(r.lastOdo || 0));
    kmRem = r.intervalKm - passed;
    kmPct = Math.min(100, Math.round((passed / r.intervalKm) * 100));
  }

  let daysRem = null;
  let daysPct = 0;
  if (r.intervalDays > 0) {
    const lastD = parseDateKey(r.lastDate || todayStr());
    const passedDays = Math.max(0, Math.round((today - lastD) / 86400000));
    daysRem = r.intervalDays - passedDays;
    daysPct = Math.min(100, Math.round((passedDays / r.intervalDays) * 100));
  }

  const wearPct = Math.max(kmPct, daysPct);
  const isOverdue = (kmRem !== null && kmRem <= 0) || (daysRem !== null && daysRem <= 0);
  const isSoon = !isOverdue && ((kmRem !== null && kmRem <= 1000) || (daysRem !== null && daysRem <= 21) || wearPct >= 85);

  const parts = [];
  if (kmRem !== null) {
    parts.push(kmRem <= 0 ? ('просрочено на ' + Math.abs(kmRem).toLocaleString('ru-RU') + ' км') : ('осталось ' + kmRem.toLocaleString('ru-RU') + ' км'));
  }
  if (daysRem !== null) {
    parts.push(daysRem <= 0 ? ('просрочено на ' + Math.abs(daysRem) + ' дн.') : ('осталось ' + daysRem + ' дн.'));
  }

  return {
    wearPct,
    isOverdue,
    isSoon,
    label: parts.join(' или ')
  };
}

/* --- Калькулятор стоимости поездки (+ платные дороги и деление на пассажиров в PRO) --- */
function calcTripCost() {
  const distEl = document.getElementById('trip-dist');
  const consEl = document.getElementById('trip-cons');
  const prcEl = document.getElementById('trip-price');
  const resEl = document.getElementById('trip-result');
  if (!distEl || !consEl || !prcEl || !resEl) return;

  const dist = parseFloat(distEl.value) || 0;
  const cons = parseFloat(consEl.value) || 0;
  const prc = parseFloat(prcEl.value) || 0;
  const extraEl = document.getElementById('trip-extra');
  const pplEl = document.getElementById('trip-people');
  const extra = extraEl ? (parseFloat(extraEl.value) || 0) : 0;
  const people = pplEl ? Math.max(1, parseInt(pplEl.value, 10) || 1) : 1;

  if (dist <= 0 || cons <= 0) {
    resEl.innerHTML = 'Введите расстояние — расчёт обновится сразу';
    return;
  }
  const liters = (dist * cons) / 100;
  const fuelCost = liters * prc;
  const totalCost = fuelCost + extra;
  const perPersonHtml = people > 1
    ? ` • С каждого (×${people}): <b style="color:var(--blue)">${fmtMoney(Math.ceil(totalCost / people))}</b>`
    : '';
  resEl.innerHTML = `Потребуется <b>${liters.toFixed(1)} л</b> • Итого: <b style="color:var(--mint)">${fmtMoney(totalCost)}</b>${perPersonHtml}`;
}

/* --- Главный рендер сферы Авто --- */
function renderAutoSphere() {
  ensureAutoDefaults();
  const hasPro = typeof LifeAutoPro !== 'undefined';
  const isPro = hasPro && LifeAutoPro.isProActive();
  const car = getActiveAutoCar();
  const carLogs = getActiveCarLogs();
  const carRems = getActiveCarReminders();
  const stats = computeAutoStats();
  const monthKey = selectedDate.slice(0, 7);

  // 1. Карточка гаража (+ мульти-авто и кнопки паспорта/артикулов/сервисной книжки)
  const garageEl = document.getElementById('auto-garage-card');
  if (garageEl) {
    const odoStr = Number(car.odometer || 0).toLocaleString('ru-RU');
    garageEl.innerHTML = `
      ${hasPro ? LifeAutoPro.renderGarageHeaderAddon() : ''}
      <div class="auto-garage-top">
        <div>
          <div class="item-sub">Мой гараж • ${esc(car.fuelType || 'АИ-95')}</div>
          <div class="item-title" style="font-size:18px;margin-top:2px">${esc(car.name || 'Мой автомобиль')}</div>
        </div>
        <div style="display:flex;gap:6px;align-items:center">
          <button class="qdate-btn" onclick="openAutoProfileModal()">Изменить</button>
          ${isPro && car.id !== 'default' ? `<button class="del" onclick="LifeAutoPro.deleteActiveCar()" aria-label="Удалить авто">×</button>` : ''}
        </div>
      </div>
      <div class="auto-odo-bar" onclick="openAutoProfileModal()">
        <span>Текущий пробег</span>
        <b>${odoStr} км ✎</b>
      </div>
      ${hasPro ? LifeAutoPro.renderGarageQuickBar() : ''}
    `;
  }

  // 2. KPI 2x2
  const kpiEl = document.getElementById('auto-kpi-grid');
  if (kpiEl) {
    const mLogs = carLogs.filter(l => (l.date || '').startsWith(monthKey));
    const mTotal = mLogs.reduce((s, x) => s + Number(x.amount || 0), 0);
    const mFuel = mLogs.filter(x => x.type === 'fuel').reduce((s, x) => s + Number(x.amount || 0), 0);
    const mServ = mLogs.filter(x => x.type !== 'fuel').reduce((s, x) => s + Number(x.amount || 0), 0);

    kpiEl.innerHTML = `
      <div class="auto-kpi">
        <span>Средний расход</span>
        <b style="color:var(--purple)">${stats.avgConsumption !== null ? stats.avgConsumption + ' л/100' : '—'}</b>
        <small>${stats.avgConsumption !== null ? 'по заправкам' : 'нужны 2 заправки'}</small>
      </div>
      <div class="auto-kpi">
        <span>Стоимость 1 км</span>
        <b style="color:var(--mint)">${stats.costPerKm !== null ? fmtMoney(stats.costPerKm) + '/км' : '—'}</b>
        <small>${stats.trackedDist > 0 ? ('база ' + stats.trackedDist.toLocaleString('ru-RU') + ' км') : 'укажите пробег'}</small>
      </div>
      <div class="auto-kpi">
        <span>Траты за месяц</span>
        <b style="color:var(--amber)">${fmtMoney(mTotal)}</b>
        <small>топливо ${fmtMoney(mFuel)} • ТО ${fmtMoney(mServ)}</small>
      </div>
      <div class="auto-kpi">
        <span>Цена топлива</span>
        <b>${stats.lastPricePerLiter !== null ? stats.lastPricePerLiter + ' ₽/л' : '—'}</b>
        <small>${stats.avgPricePerLiter !== null ? ('средняя ' + stats.avgPricePerLiter + ' ₽/л') : 'нет заправок'}</small>
      </div>
    `;
  }

  // 2.5 PRO-блоки: TCO/графики, сезонная резина, радар документов
  const proWrap = document.getElementById('auto-pro-sections-wrap');
  if (proWrap) {
    proWrap.innerHTML = hasPro ? LifeAutoPro.renderProSections(stats) : '';
  }

  // 3. Регламент ТО («Что наступит раньше»)
  const remEl = document.getElementById('auto-reminders-card');
  if (remEl) {
    const sortedRems = carRems.slice().sort((a, b) => getReminderStatus(b).wearPct - getReminderStatus(a).wearPct);
    remEl.innerHTML = `
      <div class="home-sec-head" style="margin-bottom:8px">
        <div class="item-title" style="font-size:15px">Регламент ТО и документы</div>
        <button class="link-btn" onclick="openAutoRemModal(null)">+ Пункт</button>
      </div>
      ${sortedRems.length ? sortedRems.map(r => {
        const st = getReminderStatus(r);
        const barCol = st.isOverdue ? 'var(--danger)' : st.isSoon ? 'var(--amber)' : 'var(--mint)';
        return `
          <div class="rem-item">
            <div class="bud-top">
              <b style="cursor:pointer" onclick="openAutoRemModal(${r.id})">${esc(r.title)}</b>
              <span class="debt-due ${st.isOverdue ? 'overdue' : st.isSoon ? 'soon' : ''}">${esc(st.label)}</span>
            </div>
            <div class="mini-track" style="margin-bottom:8px">
              <div class="mini-fill" style="width:${st.wearPct}%;background:${barCol}"></div>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center">
              <button class="qdate-btn" style="color:var(--mint)" onclick="completeAutoReminder(${r.id})">✓ Сделано</button>
              <button class="trash-btn" onclick="delItem('autoReminders', ${r.id})" aria-label="Удалить">×</button>
            </div>
          </div>
        `;
      }).join('') : '<div class="item-sub">Добавьте замену масла, фильтров или ОСАГО</div>'}
    `;
  }

  // 4. Калькулятор поездки
  const tripEl = document.getElementById('auto-trip-card');
  const tripKey = `${car.id}_${isPro ? 'pro' : 'free'}`;
  if (tripEl && tripEl.dataset.ready !== tripKey) {
    tripEl.dataset.ready = tripKey;
    const defCons = stats.avgConsumption || 8.5;
    const defPrice = stats.lastPricePerLiter || 60;
    tripEl.innerHTML = `
      <div class="item-title" style="font-size:15px;margin-bottom:8px">Калькулятор поездки</div>
      <div class="row" style="margin-bottom:8px">
        <div><label class="field-lbl">Путь, км</label><input id="trip-dist" type="number" inputmode="decimal" placeholder="Напр. 350" oninput="calcTripCost()"></div>
        <div><label class="field-lbl">Расход, л/100</label><input id="trip-cons" type="number" step="0.1" inputmode="decimal" value="${defCons}" oninput="calcTripCost()"></div>
        <div><label class="field-lbl">Цена, ₽/л</label><input id="trip-price" type="number" step="0.1" inputmode="decimal" value="${defPrice}" oninput="calcTripCost()"></div>
      </div>
      ${hasPro ? LifeAutoPro.renderTripProExtrasHtml() : ''}
      <div class="item-sub" id="trip-result">Введите расстояние — расчёт обновится сразу</div>
    `;
  }

  // 5. Журнал событий
  let list = carLogs.slice();
  if (autoFilter !== 'all') list = list.filter(l => l.type === autoFilter);

  const listEl = document.getElementById('auto-list');
  if (listEl) {
    listEl.innerHTML = list.length ? list.map(l => {
      const isFuel = l.type === 'fuel';
      const isServ = l.type === 'service';
      const badgeCls = isFuel ? 'car' : isServ ? 'inc' : '';
      const rate = stats.tankRates[l.id];

      const subParts = [prettyDate(l.date)];
      if (l.odometer) subParts.push(Number(l.odometer).toLocaleString('ru-RU') + ' км');
      if (isFuel && l.liters) subParts.push(l.liters + ' л' + (l.pricePerLiter ? (' × ' + l.pricePerLiter + ' ₽') : ''));
      if (l.note) subParts.push(l.note);

      return `
        <div class="item">
          <div class="item-main" style="cursor:pointer" onclick="openEditAutoModal(${l.id})">
            <div class="item-title">
              <span class="badge ${badgeCls}">${esc(l.category)}</span>
              ${fmtMoney(l.amount)}
              ${rate ? `<span class="rate-pill">${rate} л/100</span>` : ''}
            </div>
            <div class="item-sub">${esc(subParts.join(' • '))}</div>
          </div>
          <button class="del" onclick="deleteAutoLog(${l.id})">×</button>
        </div>
      `;
    }).join('') : '<div class="empty">Записей по выбранному фильтру пока нет</div>';
  }
} 
