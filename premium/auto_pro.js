/* === АВТО PRO: МУЛЬТИ-ГАРАЖ, ПАСПОРТ/АРТИКУЛЫ, TCO/ГРАФИКИ, РЕЗИНА, ДОКУМЕНТЫ, СЕРВИСНАЯ КНИЖКА (ПАПКА premium/) === */

const AP_DOC_PRESETS = [
  'Полис ОСАГО',
  'Полис КАСКО',
  'Водительские права',
  'Диагностическая карта',
  'Парковка / Абонемент'
];

const LifeAutoPro = {
  chartMode: 'consumption', // 'consumption' | 'price'
  editingDocId: null,
  editingTireSeason: 'summer',

  isProActive() {
    return typeof LifePremium !== 'undefined' && LifePremium.isActive();
  },

  requirePro(featureName) {
    if (this.isProActive()) return true;
    if (typeof showToast === 'function') showToast(`${featureName} — доступно в Premium`);
    if (typeof openPremiumModal === 'function') openPremiumModal();
    return false;
  },

  escJs(s) {
    return String(s || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  },

  ensureState() {
    if (typeof state === 'undefined' || !state) return;
    if (!state.autoProfile || typeof state.autoProfile !== 'object') {
      state.autoProfile = { name: 'Мой автомобиль', fuelType: 'АИ-95', odometer: 0 };
    }
    if (!Array.isArray(state.autoCars) || !state.autoCars.length) {
      state.autoCars = [{
        id: 'default',
        name: state.autoProfile.name || 'Мой автомобиль',
        fuelType: state.autoProfile.fuelType || 'АИ-95',
        odometer: Number(state.autoProfile.odometer || 0)
      }];
    } else {
      // Синхронизируем основную машину с autoProfile для обратной совместимости
      const def = state.autoCars.find(c => c.id === 'default');
      if (!def) {
        state.autoCars.unshift({
          id: 'default',
          name: state.autoProfile.name || 'Мой автомобиль',
          fuelType: state.autoProfile.fuelType || 'АИ-95',
          odometer: Number(state.autoProfile.odometer || 0)
        });
      }
    }

    if (!state.autoActiveCarId || !state.autoCars.some(c => c.id === state.autoActiveCarId)) {
      state.autoActiveCarId = 'default';
    }
    if (!this.isProActive()) {
      state.autoActiveCarId = 'default';
    }

    if (!state.autoPassports || typeof state.autoPassports !== 'object') state.autoPassports = {};
    if (!state.autoParts || typeof state.autoParts !== 'object') state.autoParts = {};
    if (!state.autoTires || typeof state.autoTires !== 'object') state.autoTires = {};
    if (!Array.isArray(state.autoDocs)) state.autoDocs = [];
  },

  /* =========================================================
     1. МУЛЬТИ-АВТО ГАРАЖ
     ========================================================= */
  getActiveCarId() {
    this.ensureState();
    return this.isProActive() ? (state.autoActiveCarId || 'default') : 'default';
  },

  getActiveCar() {
    this.ensureState();
    const id = this.getActiveCarId();
    const car = state.autoCars.find(c => c.id === id) || state.autoCars[0];
    if (car.id === 'default') {
      // Поддерживаем актуальность state.autoProfile
      if (state.autoProfile && state.autoProfile.name && !car._synced) {
        car.name = state.autoProfile.name;
        car.fuelType = state.autoProfile.fuelType || car.fuelType;
        car.odometer = Math.max(Number(car.odometer || 0), Number(state.autoProfile.odometer || 0));
        car._synced = true;
      }
    }
    return car;
  },

  syncActiveCarToProfile() {
    const car = this.getActiveCar();
    if (car && car.id === 'default') {
      state.autoProfile = {
        name: car.name,
        fuelType: car.fuelType,
        odometer: Number(car.odometer || 0)
      };
    }
  },

  updateActiveCarOdometer(odo) {
    const num = Number(odo || 0);
    const car = this.getActiveCar();
    if (num > Number(car.odometer || 0)) {
      car.odometer = num;
      this.syncActiveCarToProfile();
    }
  },

  getCarLogs(carId) {
    const id = carId || this.getActiveCarId();
    return (state.autoLogs || []).filter(l => (l.carId || 'default') === id);
  },

  getCarReminders(carId) {
    const id = carId || this.getActiveCarId();
    return (state.autoReminders || []).filter(r => (r.carId || 'default') === id);
  },

  getCarDocs(carId) {
    this.ensureState();
    const id = carId || this.getActiveCarId();
    return (state.autoDocs || []).filter(d => (d.carId || 'default') === id);
  },

  selectCar(carId) {
    if (carId !== 'default' && !this.requirePro('Мульти-авто гараж')) return;
    this.ensureState();
    if (!state.autoCars.some(c => c.id === carId)) return;
    state.autoActiveCarId = carId;
    const tripEl = document.getElementById('auto-trip-card');
    if (tripEl) delete tripEl.dataset.ready;
    haptic('light');
    saveAndRender();
  },

  openAddCarModal() {
    if (!this.requirePro('Несколько автомобилей в гараже')) return;
    this.ensureModals();
    document.getElementById('apc-name').value = '';
    document.getElementById('apc-fuel').value = 'АИ-95';
    document.getElementById('apc-odo').value = '';
    document.getElementById('ap-car-modal').classList.add('open');
  },

  saveNewCarFromModal() {
    this.ensureState();
    const name = document.getElementById('apc-name').value.trim().slice(0, 32);
    const fuelType = document.getElementById('apc-fuel').value || 'АИ-95';
    const odometer = Math.max(0, parseInt(document.getElementById('apc-odo').value, 10) || 0);
    if (!name) return showToast('Введите марку и модель');

    const newId = 'car_' + Date.now();
    state.autoCars.push({ id: newId, name, fuelType, odometer });
    state.autoActiveCarId = newId;

    const today = todayStr();
    state.autoReminders.push({
      id: Date.now() + 1,
      carId: newId,
      title: 'Замена масла и фильтра',
      intervalKm: 8000,
      intervalDays: 365,
      lastOdo: odometer,
      lastDate: today
    });

    document.getElementById('ap-car-modal').classList.remove('open');
    const tripEl = document.getElementById('auto-trip-card');
    if (tripEl) delete tripEl.dataset.ready;
    haptic('success');
    saveAndRender();
    showToast(`Автомобиль «${name}» добавлен`);
  },

  deleteActiveCar() {
    const car = this.getActiveCar();
    if (!car || car.id === 'default') return showToast('Основной автомобиль удалить нельзя');
    if (!confirm(`Удалить автомобиль «${car.name}» из гаража?`)) return;
    const delId = car.id;
    state.autoCars = state.autoCars.filter(c => c.id !== delId);
    state.autoActiveCarId = 'default';
    state.autoLogs = (state.autoLogs || []).filter(l => (l.carId || 'default') !== delId);
    state.autoReminders = (state.autoReminders || []).filter(r => (r.carId || 'default') !== delId);
    state.autoDocs = (state.autoDocs || []).filter(d => (d.carId || 'default') !== delId);
    delete state.autoPassports[delId];
    delete state.autoParts[delId];
    delete state.autoTires[delId];
    const tripEl = document.getElementById('auto-trip-card');
    if (tripEl) delete tripEl.dataset.ready;
    haptic('light');
    saveAndRender();
    showToast('Автомобиль удалён');
  },

  renderGarageHeaderAddon() {
    this.ensureState();
    const isPro = this.isProActive();
    const activeId = this.getActiveCarId();
    const cars = state.autoCars || [];

    const strip = `
      <div class="ap-car-strip">
        ${cars.map(c => {
          const locked = !isPro && c.id !== 'default';
          return `<button type="button" class="ap-car-chip ${c.id === activeId ? 'active' : ''}" onclick="LifeAutoPro.selectCar('${this.escJs(c.id)}')">
            🚗 ${esc(c.name)}${locked ? ' 🔒' : ''}
          </button>`;
        }).join('')}
        <button type="button" class="ap-car-chip add" onclick="LifeAutoPro.openAddCarModal()">+ Авто ${isPro ? '' : '🔒'}</button>
      </div>
    `;
    return strip;
  },

  renderGarageQuickBar() {
    const isPro = this.isProActive();
    const lock = isPro ? '' : ' 🔒';
    return `
      <div class="ap-quick-bar">
        <button type="button" class="ap-quick-btn" onclick="LifeAutoPro.openPassportModal()">
          <span>🪪 Паспорт${lock}</span>
        </button>
        <button type="button" class="ap-quick-btn" onclick="LifeAutoPro.openPartsModal()">
          <span>🔩 Артикулы${lock}</span>
        </button>
        <button type="button" class="ap-quick-btn" onclick="LifeAutoPro.openServiceBookModal()">
          <span>📘 Сервисная${lock}</span>
        </button>
      </div>
    `;
  },

  /* =========================================================
     2. ПАСПОРТ АВТО И ШПАРГАЛКА АРТИКУЛОВ
     ========================================================= */
  getCarPassport() {
    this.ensureState();
    const id = this.getActiveCarId();
    return state.autoPassports[id] || {
      vin: '', plate: '', oilSpec: '', tireSize: '', wipers: '', bulbs: ''
    };
  },

  copyText(text, label) {
    const val = String(text || '').trim();
    if (!val) return showToast('Поле пустое');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val)
        .then(() => showToast(`${label || 'Скопировано'}: ${val}`))
        .catch(() => showToast('Не удалось скопировать'));
    } else {
      showToast(val);
    }
  },

  openPassportModal() {
    if (!this.requirePro('Паспорт авто и шпаргалка')) return;
    this.ensureModals();
    const p = this.getCarPassport();
    const car = this.getActiveCar();

    document.getElementById('app-car-name').textContent = car.name;
    document.getElementById('app-vin').value = p.vin || '';
    document.getElementById('app-plate').value = p.plate || '';
    document.getElementById('app-oil').value = p.oilSpec || '';
    document.getElementById('app-tires').value = p.tireSize || '';
    document.getElementById('app-wipers').value = p.wipers || '';
    document.getElementById('app-bulbs').value = p.bulbs || '';
    this.renderPassportSummaryPreview(p);
    document.getElementById('ap-passport-modal').classList.add('open');
  },

  renderPassportSummaryPreview(p) {
    const box = document.getElementById('app-quick-copy-wrap');
    if (!box) return;
    const hasVin = !!(p && p.vin);
    const hasPlate = !!(p && p.plate);
    if (!hasVin && !hasPlate) {
      box.innerHTML = '';
      return;
    }
    box.innerHTML = `
      <div class="ap-pass-grid">
        ${hasVin ? `<div class="ap-pass-cell" style="cursor:pointer" onclick="LifeAutoPro.copyText('${this.escJs(p.vin)}', 'VIN')">
          <div class="ap-pass-lbl">VIN (нажмите, чтобы скопировать)</div>
          <div class="ap-pass-val" style="color:var(--mint)">${esc(p.vin)} 📋</div>
        </div>` : ''}
        ${hasPlate ? `<div class="ap-pass-cell" style="cursor:pointer" onclick="LifeAutoPro.copyText('${this.escJs(p.plate)}', 'Госномер')">
          <div class="ap-pass-lbl">Госномер</div>
          <div class="ap-pass-val">${esc(p.plate)} 📋</div>
        </div>` : ''}
      </div>
    `;
  },

  savePassportFromModal() {
    this.ensureState();
    const id = this.getActiveCarId();
    state.autoPassports[id] = {
      vin: document.getElementById('app-vin').value.trim().toUpperCase(),
      plate: document.getElementById('app-plate').value.trim().toUpperCase(),
      oilSpec: document.getElementById('app-oil').value.trim(),
      tireSize: document.getElementById('app-tires').value.trim(),
      wipers: document.getElementById('app-wipers').value.trim(),
      bulbs: document.getElementById('app-bulbs').value.trim()
    };
    document.getElementById('ap-passport-modal').classList.remove('open');
    haptic('success');
    saveAndRender();
    showToast('Паспорт авто сохранён');
  },

  openPartsModal() {
    if (!this.requirePro('Шпаргалка артикулов')) return;
    this.ensureModals();
    document.getElementById('aprt-name').value = '';
    document.getElementById('aprt-code').value = '';
    document.getElementById('aprt-note').value = '';
    this.renderPartsList();
    document.getElementById('ap-parts-modal').classList.add('open');
  },

  renderPartsList() {
    this.ensureState();
    const id = this.getActiveCarId();
    const list = state.autoParts[id] || [];
    const box = document.getElementById('aprt-list');
    if (!box) return;
    box.innerHTML = list.length ? list.map(pt => `
      <div class="ap-part-row">
        <div class="item-main">
          <div class="item-title" style="font-size:13.5px">${esc(pt.name)}</div>
          ${pt.code ? `<span class="ap-part-code" onclick="LifeAutoPro.copyText('${this.escJs(pt.code)}', 'Артикул')">${esc(pt.code)} 📋</span>` : ''}
          ${pt.note ? `<div class="item-sub" style="margin-top:2px">${esc(pt.note)}</div>` : ''}
        </div>
        <button type="button" class="del" onclick="LifeAutoPro.deletePart(${pt.id})">×</button>
      </div>
    `).join('') : '<div class="item-sub" style="padding:8px 0">Сохраните артикулы фильтров, свечей, колодок — пригодятся в автомагазине.</div>';
  },

  savePartFromModal() {
    this.ensureState();
    const id = this.getActiveCarId();
    const name = document.getElementById('aprt-name').value.trim();
    const code = document.getElementById('aprt-code').value.trim();
    const note = document.getElementById('aprt-note').value.trim();
    if (!name) return showToast('Укажите название запчасти');
    if (!Array.isArray(state.autoParts[id])) state.autoParts[id] = [];
    state.autoParts[id].unshift({ id: Date.now(), name, code, note });
    document.getElementById('aprt-name').value = '';
    document.getElementById('aprt-code').value = '';
    document.getElementById('aprt-note').value = '';
    haptic('success');
    saveAndRender();
    this.renderPartsList();
    showToast('Артикул добавлен');
  },

  deletePart(partId) {
    this.ensureState();
    const id = this.getActiveCarId();
    state.autoParts[id] = (state.autoParts[id] || []).filter(x => x.id !== partId);
    haptic('light');
    saveAndRender();
    this.renderPartsList();
  },

  /* =========================================================
     3. СТОИМОСТЬ ВЛАДЕНИЯ (TCO) + ГРАФИК РАСХОДА И ЦЕНЫ
     ========================================================= */
  setChartMode(mode) {
    this.chartMode = mode;
    if (typeof renderAutoSphere === 'function') renderAutoSphere();
  },

  renderTcoAndChartsCard(stats) {
    const logs = this.getCarLogs();
    const fuelLogs = logs.filter(l => l.type === 'fuel');
    const totalAll = logs.reduce((s, x) => s + Number(x.amount || 0), 0);
    const totalFuel = fuelLogs.reduce((s, x) => s + Number(x.amount || 0), 0);

    const fuelPerKm = (stats.trackedDist >= 10 && totalFuel > 0)
      ? Number((totalFuel / stats.trackedDist).toFixed(1))
      : null;

    // Средние траты в месяц за охваченный период
    const dates = logs.map(l => l.date).filter(Boolean).sort();
    let perDay = null;
    if (dates.length && totalAll > 0) {
      const firstD = parseDateKey(dates[0]);
      const nowD = parseDateKey(todayStr());
      const spanDays = Math.max(1, Math.round((nowD - firstD) / 86400000) + 1);
      perDay = Math.round(totalAll / spanDays);
    }

    // Точки для графика
    let points = [];
    if (this.chartMode === 'consumption') {
      points = fuelLogs
        .slice()
        .sort((a, b) => Number(a.odometer || 0) - Number(b.odometer || 0))
        .filter(l => stats.tankRates[l.id])
        .slice(-8)
        .map(l => ({
          val: stats.tankRates[l.id],
          lbl: (l.date || '').slice(5, 10),
          unit: 'л',
          color: 'var(--purple)'
        }));
    } else {
      points = fuelLogs
        .filter(l => Number(l.pricePerLiter) > 0)
        .slice()
        .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')))
        .slice(-8)
        .map(l => ({
          val: Number(l.pricePerLiter),
          lbl: (l.date || '').slice(5, 10),
          unit: '₽',
          color: 'var(--amber)'
        }));
    }

    const maxV = points.length ? Math.max(...points.map(p => p.val)) : 1;
    const minV = points.length ? Math.min(...points.map(p => p.val)) : 0;

    const chartHtml = points.length >= 2 ? `
      <div class="ap-mini-chart">
        ${points.map(p => {
          const norm = maxV > minV ? ((p.val - minV) / (maxV - minV)) : 0.7;
          const hPct = Math.round(28 + norm * 72);
          return `
            <div class="ap-bar-col">
              <span class="ap-bar-val">${p.val}</span>
              <div class="ap-bar-fill" style="height:${hPct}%;background:${p.color}"></div>
              <span class="ap-bar-lbl">${esc(p.lbl)}</span>
            </div>
          `;
        }).join('')}
      </div>
    ` : `<div class="item-sub" style="margin-top:10px">${this.chartMode === 'consumption' ? 'Для графика расхода нужно минимум 2 заправки «до полного бака»' : 'Добавьте минимум 2 заправки с ценой литра'}</div>`;

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:4px">
          <div class="item-title" style="font-size:15px">📈 Стоимость владения и графики</div>
        </div>
        <div class="ap-tco-grid">
          <div class="ap-tco-box">
            <div class="ap-tco-lbl">Топливо / км</div>
            <div class="ap-tco-val" style="color:var(--purple)">${fuelPerKm !== null ? fmtMoney(fuelPerKm) : '—'}</div>
            <div class="ap-tco-sub">чистый бензин</div>
          </div>
          <div class="ap-tco-box">
            <div class="ap-tco-lbl">Полный 1 км</div>
            <div class="ap-tco-val" style="color:var(--mint)">${stats.costPerKm !== null ? fmtMoney(stats.costPerKm) : '—'}</div>
            <div class="ap-tco-sub">с ТО и мойками</div>
          </div>
          <div class="ap-tco-box">
            <div class="ap-tco-lbl">Владение / дн</div>
            <div class="ap-tco-val" style="color:var(--amber)">${perDay !== null ? fmtMoney(perDay) : '—'}</div>
            <div class="ap-tco-sub">всего ${fmtMoney(totalAll)}</div>
          </div>
        </div>
        <div class="seg" style="margin-top:10px;margin-bottom:0">
          <button type="button" class="${this.chartMode === 'consumption' ? 'active' : ''}" onclick="LifeAutoPro.setChartMode('consumption')">Расход (л/100)</button>
          <button type="button" class="${this.chartMode === 'price' ? 'active' : ''}" onclick="LifeAutoPro.setChartMode('price')">Цена топлива (₽/л)</button>
        </div>
        ${chartHtml}
      </div>
    `;
  },

  /* =========================================================
     4. ТРЕКЕР СЕЗОННОЙ РЕЗИНЫ (ЗИМА / ЛЕТО)
     ========================================================= */
  getCarTires() {
    this.ensureState();
    const id = this.getActiveCarId();
    const car = this.getActiveCar();
    if (!state.autoTires[id]) {
      state.autoTires[id] = {
        active: 'summer',
        installedOdo: Number(car.odometer || 0),
        summer: { name: 'Летний комплект', size: '', year: '', kmTotal: 0, maxKm: 45000 },
        winter: { name: 'Зимний комплект', size: '', year: '', kmTotal: 0, maxKm: 40000 }
      };
    }
    return state.autoTires[id];
  },

  getTireCurrentKm(tires, season) {
    const car = this.getActiveCar();
    const set = tires[season];
    let total = Number(set.kmTotal || 0);
    if (tires.active === season) {
      const delta = Math.max(0, Number(car.odometer || 0) - Number(tires.installedOdo || 0));
      total += delta;
    }
    return total;
  },

  swapSeasonTires() {
    if (!this.requirePro('Трекер сезонной резины')) return;
    const car = this.getActiveCar();
    const tires = this.getCarTires();
    const curOdo = Number(car.odometer || 0);
    const prevSeason = tires.active;
    const nextSeason = prevSeason === 'summer' ? 'winter' : 'summer';

    const delta = Math.max(0, curOdo - Number(tires.installedOdo || 0));
    tires[prevSeason].kmTotal = Number(tires[prevSeason].kmTotal || 0) + delta;
    tires.active = nextSeason;
    tires.installedOdo = curOdo;

    haptic('success');
    saveAndRender();
    showToast(`🛞 Переобулись на ${nextSeason === 'winter' ? 'зиму ❄️' : 'лето ☀️'} (${curOdo.toLocaleString('ru-RU')} км)`);
  },

  openTireModal(season) {
    if (!this.requirePro('Настройка комплекта шин')) return;
    this.ensureModals();
    this.editingTireSeason = season;
    const tires = this.getCarTires();
    const set = tires[season];
    document.getElementById('apt-title').textContent = season === 'winter' ? '❄️ Зимняя резина' : '☀️ Летняя резина';
    document.getElementById('apt-name').value = set.name || '';
    document.getElementById('apt-size').value = set.size || '';
    document.getElementById('apt-year').value = set.year || '';
    document.getElementById('apt-km').value = Number(set.kmTotal || 0);
    document.getElementById('apt-max').value = Number(set.maxKm || 45000);
    document.getElementById('ap-tire-modal').classList.add('open');
  },

  saveTireFromModal() {
    const tires = this.getCarTires();
    const set = tires[this.editingTireSeason];
    set.name = document.getElementById('apt-name').value.trim() || (this.editingTireSeason === 'winter' ? 'Зимний комплект' : 'Летний комплект');
    set.size = document.getElementById('apt-size').value.trim();
    set.year = document.getElementById('apt-year').value.trim();
    set.kmTotal = Math.max(0, parseInt(document.getElementById('apt-km').value, 10) || 0);
    set.maxKm = Math.max(5000, parseInt(document.getElementById('apt-max').value, 10) || 45000);
    document.getElementById('ap-tire-modal').classList.remove('open');
    haptic('success');
    saveAndRender();
    showToast('Комплект шин обновлён');
  },

  renderTiresCard() {
    const tires = this.getCarTires();
    const renderSet = (season, icon, label) => {
      const set = tires[season];
      const isAct = tires.active === season;
      const km = this.getTireCurrentKm(tires, season);
      const pct = Math.min(100, Math.round((km / (set.maxKm || 45000)) * 100));
      const barCol = pct >= 85 ? 'var(--danger)' : (pct >= 65 ? 'var(--amber)' : 'var(--mint)');
      return `
        <div class="ap-tire-card ${isAct ? 'active' : ''}" onclick="LifeAutoPro.openTireModal('${season}')">
          <div class="ap-tire-head">
            <span>${icon} ${label}</span>
            ${isAct ? '<span class="ap-tire-badge">Стоит</span>' : ''}
          </div>
          <div class="item-sub" style="margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(set.name)}${set.size ? ' • ' + esc(set.size) : ''}</div>
          <div style="font-size:13.5px;font-weight:800;margin:6px 0 4px">${km.toLocaleString('ru-RU')} км</div>
          <div class="mini-track" style="margin-bottom:2px"><div class="mini-fill" style="width:${pct}%;background:${barCol}"></div></div>
          <div class="item-sub" style="font-size:10px">износ ~${pct}% от ${(set.maxKm || 45000).toLocaleString('ru-RU')}</div>
        </div>
      `;
    };

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:2px">
          <div>
            <div class="item-title" style="font-size:15px">🛞 Сезонная резина</div>
            <div class="item-sub">Учёт пробега отдельно для лета и зимы</div>
          </div>
          <button type="button" class="qdate-btn active" onclick="LifeAutoPro.swapSeasonTires()">Переобулся</button>
        </div>
        <div class="ap-tire-row">
          ${renderSet('summer', '☀️', 'Лето')}
          ${renderSet('winter', '❄️', 'Зима')}
        </div>
      </div>
    `;
  },

  /* =========================================================
     5. РАДАР ДОКУМЕНТОВ (ОСАГО, ПРАВА, ТЕХОСМОТР)
     ========================================================= */
  openDocModal(editId) {
    if (!this.requirePro('Радар документов')) return;
    this.ensureModals();
    this.ensureState();
    const existing = editId ? (state.autoDocs || []).find(d => d.id === editId) : null;
    this.editingDocId = existing ? existing.id : null;

    document.getElementById('apd-modal-title').textContent = existing ? 'Редактировать документ' : 'Новый документ';
    document.getElementById('apd-title').value = existing ? existing.title : 'Полис ОСАГО';
    document.getElementById('apd-exp').value = existing ? existing.expiresDate : shiftDateKey(todayStr(), 365);
    document.getElementById('apd-cost').value = existing ? (existing.cost || '') : '';
    document.getElementById('apd-note').value = existing ? (existing.note || '') : '';
    document.getElementById('apd-del-btn').style.display = existing ? 'block' : 'none';
    document.getElementById('ap-doc-modal').classList.add('open');
  },

  saveDocFromModal() {
    this.ensureState();
    const title = document.getElementById('apd-title').value.trim();
    const expiresDate = document.getElementById('apd-exp').value;
    const cost = Math.max(0, parseFloat(document.getElementById('apd-cost').value) || 0);
    const note = document.getElementById('apd-note').value.trim();
    if (!title || !expiresDate) return showToast('Укажите название и дату окончания');

    if (this.editingDocId) {
      const doc = state.autoDocs.find(d => d.id === this.editingDocId);
      if (doc) Object.assign(doc, { title, expiresDate, cost, note });
      showToast('Документ обновлён');
    } else {
      state.autoDocs.push({
        id: Date.now(),
        carId: this.getActiveCarId(),
        title,
        expiresDate,
        cost,
        note
      });
      showToast('Документ добавлен');
    }

    document.getElementById('ap-doc-modal').classList.remove('open');
    haptic('success');
    saveAndRender();
  },

  deleteDocFromModal() {
    if (!this.editingDocId) return;
    state.autoDocs = (state.autoDocs || []).filter(d => d.id !== this.editingDocId);
    this.editingDocId = null;
    document.getElementById('ap-doc-modal').classList.remove('open');
    haptic('light');
    saveAndRender();
    showToast('Документ удалён');
  },

  renewDocYear(docId) {
    if (!this.requirePro('Продление документа')) return;
    const doc = (state.autoDocs || []).find(d => d.id === docId);
    if (!doc) return;
    const baseDate = doc.expiresDate && doc.expiresDate > todayStr() ? doc.expiresDate : todayStr();
    const p = baseDate.split('-').map(Number);
    const nextD = new Date(p[0] + 1, (p[1] || 1) - 1, p[2] || 1);
    doc.expiresDate = formatDateKey(nextD);

    if (doc.cost > 0 && confirm(`Записать продление «${doc.title}» (${fmtMoney(doc.cost)}) в расходы по авто и финансы?`)) {
      const car = this.getActiveCar();
      const newLog = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        carId: this.getActiveCarId(),
        type: 'expense',
        amount: doc.cost,
        date: todayStr(),
        odometer: Number(car.odometer || 0),
        liters: 0,
        pricePerLiter: 0,
        fullTank: false,
        category: 'ОСАГО / КАСКО',
        walletId: 'card',
        note: doc.title + ' (продление)',
        linkedFinanceId: null
      };
      if (typeof syncAutoToFinance === 'function') syncAutoToFinance(newLog);
      state.autoLogs.unshift(newLog);
    }

    haptic('success');
    saveAndRender();
    showToast(`«${doc.title}» продлён до ${prettyDate(doc.expiresDate)}`);
  },

  renderDocsCard() {
    const docs = this.getCarDocs().slice().sort((a, b) => String(a.expiresDate || '').localeCompare(String(b.expiresDate || '')));
    const todayD = parseDateKey(todayStr());

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:${docs.length ? '4px' : '0'}">
          <div>
            <div class="item-title" style="font-size:15px">📄 Радар документов</div>
            <div class="item-sub">${docs.length ? 'Сроки ОСАГО, прав, техосмотра' : 'Добавьте ОСАГО, права или парковку'}</div>
          </div>
          <button type="button" class="link-btn" onclick="LifeAutoPro.openDocModal(null)">+ Добавить</button>
        </div>
        ${docs.map(d => {
          const expD = parseDateKey(d.expiresDate || todayStr());
          const daysLeft = Math.round((expD - todayD) / 86400000);
          const cls = daysLeft <= 7 ? 'over' : (daysLeft <= 30 ? 'warn' : 'ok');
          const lbl = daysLeft < 0 ? `просрочено ${Math.abs(daysLeft)} дн.` : (daysLeft === 0 ? 'сегодня!' : `${daysLeft} дн.`);
          return `
            <div class="ap-doc-row">
              <div class="item-main" style="cursor:pointer" onclick="LifeAutoPro.openDocModal(${d.id})">
                <div class="item-title" style="font-size:13.5px">${esc(d.title)} <span class="ap-doc-pill ${cls}">${lbl}</span></div>
                <div class="item-sub">до ${esc(prettyDate(d.expiresDate))}${d.cost > 0 ? ' • ' + fmtMoney(d.cost) : ''}${d.note ? ' • ' + esc(d.note) : ''}</div>
              </div>
              <button type="button" class="qdate-btn" style="color:var(--mint)" onclick="LifeAutoPro.renewDocYear(${d.id})">+1 год</button>
            </div>
          `;
        }).join('')}
      </div>
    `;
  },

  /* =========================================================
     6. СЕРВИСНАЯ КНИЖКА ДЛЯ ПРОДАЖИ АВТО (ТЕКСТ + CSV)
     ========================================================= */
  buildServiceBookText() {
    const car = this.getActiveCar();
    const pass = this.getCarPassport();
    const serviceLogs = this.getCarLogs()
      .filter(l => l.type === 'service')
      .slice()
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

    const lines = [
      `СЕРВИСНАЯ КНИЖКА: ${car.name}`,
      `Пробег: ${Number(car.odometer || 0).toLocaleString('ru-RU')} км • Топливо: ${car.fuelType || 'АИ-95'}`
    ];
    if (pass.vin) lines.push(`VIN: ${pass.vin}`);
    lines.push('--- История ТО и ремонтов ---');

    if (!serviceLogs.length) {
      lines.push('Записей о ТО и ремонтах пока нет.');
    } else {
      serviceLogs.forEach(l => {
        const odo = l.odometer ? `${Number(l.odometer).toLocaleString('ru-RU')} км` : 'без пробега';
        lines.push(`• ${l.date} (${odo}) — ${l.category}${l.note ? ': ' + l.note : ''}`);
      });
    }
    return lines.join('\n');
  },

  openServiceBookModal() {
    if (!this.requirePro('Сервисная книжка')) return;
    this.ensureModals();
    const txt = this.buildServiceBookText();
    const ta = document.getElementById('apsb-text');
    if (ta) ta.value = txt;
    document.getElementById('ap-sbook-modal').classList.add('open');
  },

  copyServiceBook() {
    const txt = this.buildServiceBookText();
    this.copyText(txt, 'Сервисная книжка скопирована');
  },

  downloadServiceBookCsv() {
    const car = this.getActiveCar();
    const serviceLogs = this.getCarLogs()
      .filter(l => l.type === 'service')
      .slice()
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

    const escCsv = v => {
      const s = String(v === undefined || v === null ? '' : v);
      return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };

    const lines = [['Дата', 'Пробег (км)', 'Работа / ТО', 'Сумма (₽)', 'Комментарий'].join(';')];
    serviceLogs.forEach(l => {
      lines.push([
        escCsv(l.date || ''),
        escCsv(l.odometer || ''),
        escCsv(l.category || ''),
        escCsv(l.amount || 0),
        escCsv(l.note || '')
      ].join(';'));
    });

    const csv = '\uFEFF' + lines.join('\r\n');
    const fileName = `service_book_${car.id}.csv`;
    try {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      showToast(`Файл ${fileName} скачан`);
    } catch (e) {
      this.copyServiceBook();
    }
  },

  /* =========================================================
     7. ПРОКАЧКА КАЛЬКУЛЯТОРА ПОЕЗДКИ + ОБЩИЙ РЕНДЕР БЛОКОВ PRO
     ========================================================= */
  renderTripProExtrasHtml() {
    if (!this.isProActive()) return '';
    return `
      <div class="ap-trip-pro-row">
        <div>
          <label class="field-lbl">Платные дороги / доп., ₽</label>
          <input id="trip-extra" type="number" inputmode="decimal" placeholder="0" oninput="calcTripCost()">
        </div>
        <div>
          <label class="field-lbl">Пассажиров (чел.)</label>
          <input id="trip-people" type="number" min="1" max="20" inputmode="numeric" value="1" oninput="calcTripCost()">
        </div>
      </div>
    `;
  },

  renderProSections(stats) {
    this.ensureState();
    if (!this.isProActive()) {
      return `
        <button type="button" class="ap-teaser" onclick="LifeAutoPro.requirePro('Авто PRO')">
          <div>
            <div class="item-title" style="font-size:14px">🚘 Авто PRO: TCO, графики, резина и документы <span class="ap-pro-pill">PRO</span></div>
            <div class="item-sub">Мульти-гараж, паспорт с VIN, артикулы, пробег шин и сервисная книжка</div>
          </div>
          <span class="set-menu-arr">🔒</span>
        </button>
      `;
    }
    return this.renderTcoAndChartsCard(stats) + this.renderTiresCard() + this.renderDocsCard();
  },

  /* =========================================================
     ДИНАМИЧЕСКИЕ МОДАЛКИ PRO
     ========================================================= */
  ensureModals() {
    if (document.getElementById('ap-car-modal')) return;
    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <!-- Новый автомобиль -->
      <div class="modal-bg" id="ap-car-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">🚗 Добавить автомобиль</div>
            <button type="button" class="del" onclick="document.getElementById('ap-car-modal').classList.remove('open')">×</button>
          </div>
          <div class="field">
            <label class="field-lbl" for="apc-name">Марка и модель</label>
            <input id="apc-name" type="text" placeholder="Напр. Kia Rio, Авто жены, Мотоцикл">
          </div>
          <div class="row">
            <div style="flex:1">
              <label class="field-lbl" for="apc-fuel">Топливо</label>
              <select id="apc-fuel">
                <option value="АИ-92">АИ-92</option>
                <option value="АИ-95" selected>АИ-95</option>
                <option value="АИ-100">АИ-100</option>
                <option value="Дизель">Дизель</option>
                <option value="Газ">Газ</option>
                <option value="Электро">Электро</option>
              </select>
            </div>
            <div style="flex:1">
              <label class="field-lbl" for="apc-odo">Пробег, км</label>
              <input id="apc-odo" type="number" inputmode="numeric" placeholder="0">
            </div>
          </div>
          <button type="button" class="btn-blue" onclick="LifeAutoPro.saveNewCarFromModal()">Добавить в гараж</button>
        </div>
      </div>

      <!-- Паспорт авто -->
      <div class="modal-bg" id="ap-passport-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div>
              <div class="sheet-title">🪪 Паспорт авто</div>
              <div class="sheet-date" id="app-car-name"></div>
            </div>
            <button type="button" class="del" onclick="document.getElementById('ap-passport-modal').classList.remove('open')">×</button>
          </div>
          <div id="app-quick-copy-wrap"></div>
          <div class="row">
            <div style="flex:1.4"><label class="field-lbl" for="app-vin">VIN-код</label><input id="app-vin" type="text" placeholder="XTA..."></div>
            <div style="flex:1"><label class="field-lbl" for="app-plate">Госномер</label><input id="app-plate" type="text" placeholder="А001АА77"></div>
          </div>
          <div class="row">
            <div style="flex:1"><label class="field-lbl" for="app-oil">Масло (объём / вязкость)</label><input id="app-oil" type="text" placeholder="5W-40, 3.8 л"></div>
            <div style="flex:1"><label class="field-lbl" for="app-tires">Размер шин</label><input id="app-tires" type="text" placeholder="205/55 R16"></div>
          </div>
          <div class="row">
            <div style="flex:1"><label class="field-lbl" for="app-wipers">Дворники</label><input id="app-wipers" type="text" placeholder="600 / 400 мм"></div>
            <div style="flex:1"><label class="field-lbl" for="app-bulbs">Лампы фар</label><input id="app-bulbs" type="text" placeholder="H7 / H1"></div>
          </div>
          <button type="button" class="btn-blue" onclick="LifeAutoPro.savePassportFromModal()">Сохранить паспорт</button>
        </div>
      </div>

      <!-- Шпаргалка артикулов -->
      <div class="modal-bg" id="ap-parts-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">🔩 Мои расходники и артикулы</div>
            <button type="button" class="del" onclick="document.getElementById('ap-parts-modal').classList.remove('open')">×</button>
          </div>
          <div class="row">
            <div style="flex:1.3"><label class="field-lbl" for="aprt-name">Запчасть</label><input id="aprt-name" type="text" placeholder="Фильтр масляный"></div>
            <div style="flex:1"><label class="field-lbl" for="aprt-code">Артикул</label><input id="aprt-code" type="text" placeholder="MANN W914/2"></div>
          </div>
          <div class="field">
            <label class="field-lbl" for="aprt-note">Заметка (необяз.)</label>
            <input id="aprt-note" type="text" placeholder="Отличный, беру снова / не скрипят">
          </div>
          <button type="button" class="btn-blue" style="margin-bottom:12px" onclick="LifeAutoPro.savePartFromModal()">+ Добавить артикул</button>
          <span class="field-lbl">Сохранённые (нажмите на код для копирования)</span>
          <div id="aprt-list" style="max-height:210px;overflow-y:auto"></div>
        </div>
      </div>

      <!-- Настройка комплекта шин -->
      <div class="modal-bg" id="ap-tire-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title" id="apt-title">Комплект шин</div>
            <button type="button" class="del" onclick="document.getElementById('ap-tire-modal').classList.remove('open')">×</button>
          </div>
          <div class="field"><label class="field-lbl" for="apt-name">Марка и модель</label><input id="apt-name" type="text" placeholder="Напр. Nokian Nordman 8"></div>
          <div class="row">
            <div style="flex:1"><label class="field-lbl" for="apt-size">Размер</label><input id="apt-size" type="text" placeholder="195/65 R15"></div>
            <div style="flex:1"><label class="field-lbl" for="apt-year">Год выпуска</label><input id="apt-year" type="number" inputmode="numeric" placeholder="2024"></div>
          </div>
          <div class="row">
            <div style="flex:1"><label class="field-lbl" for="apt-km">Накопленный пробег, км</label><input id="apt-km" type="number" inputmode="numeric"></div>
            <div style="flex:1"><label class="field-lbl" for="apt-max">Ресурс комплекта, км</label><input id="apt-max" type="number" inputmode="numeric" value="45000"></div>
          </div>
          <button type="button" class="btn-blue" onclick="LifeAutoPro.saveTireFromModal()">Сохранить комплект</button>
        </div>
      </div>

      <!-- Документ -->
      <div class="modal-bg" id="ap-doc-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title" id="apd-modal-title">Документ</div>
            <button type="button" class="del" onclick="document.getElementById('ap-doc-modal').classList.remove('open')">×</button>
          </div>
          <div class="quick-dates" style="margin-bottom:10px">
            ${AP_DOC_PRESETS.map(n => `<button type="button" class="qdate-btn" onclick="document.getElementById('apd-title').value='${n}'">${n}</button>`).join('')}
          </div>
          <div class="field"><label class="field-lbl" for="apd-title">Название</label><input id="apd-title" type="text" placeholder="Полис ОСАГО"></div>
          <div class="row">
            <div style="flex:1"><label class="field-lbl" for="apd-exp">Действует до</label><input id="apd-exp" type="date"></div>
            <div style="flex:1"><label class="field-lbl" for="apd-cost">Стоимость, ₽ (необяз.)</label><input id="apd-cost" type="number" inputmode="decimal" placeholder="7500"></div>
          </div>
          <div class="field"><label class="field-lbl" for="apd-note">Номер полиса / заметка</label><input id="apd-note" type="text" placeholder="ХХХ 0123456789"></div>
          <button type="button" class="btn-blue" onclick="LifeAutoPro.saveDocFromModal()">Сохранить документ</button>
          <button type="button" class="btn-danger" id="apd-del-btn" style="display:none;margin-top:8px" onclick="LifeAutoPro.deleteDocFromModal()">Удалить документ</button>
        </div>
      </div>

      <!-- Сервисная книжка -->
      <div class="modal-bg" id="ap-sbook-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">📘 Сервисная книжка</div>
            <button type="button" class="del" onclick="document.getElementById('ap-sbook-modal').classList.remove('open')">×</button>
          </div>
          <div class="item-sub" style="margin-bottom:8px">Только история ТО и ремонтов — без личных заправок, моек и штрафов. Удобно для объявления при продаже.</div>
          <div class="field"><textarea id="apsb-text" rows="8" readonly></textarea></div>
          <div class="row" style="margin-bottom:0">
            <button type="button" class="btn-blue" style="flex:1;margin-bottom:0" onclick="LifeAutoPro.copyServiceBook()">Скопировать текст</button>
            <button type="button" class="btn-ghost" style="flex:1;margin-bottom:0" onclick="LifeAutoPro.downloadServiceBookCsv()">Скачать CSV</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
  }
};
