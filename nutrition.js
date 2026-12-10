window.FOOD_DB = window.FOOD_DB || [];
window.registerFoods = function (items) {
  if (!Array.isArray(items)) return;
  for (let i = 0; i < items.length; i++) {
    window.FOOD_DB.push(items[i]);
  }
};

const FOOD_DB_VERSION = '1';
const FOOD_FILES = [
  'drinks',
  'dishes',
  'meat_fish',
  'dairy',
  'grains_bread',
  'fastfood',
  'veggies_fruits',
  'sweets_snacks',
  'sauces_extras',
  'frozen_semi'
];

let foodDbLoaded = false;
let foodDbLoading = false;
let foodDbCallbacks = [];

let nutModalTab = 'search'; // 'search' | 'manual'
let nutSelectedMeal = 'breakfast';
let nutSearchResults = [];
let nutSelectedFood = null;
let nutOnlineLoading = false;
let nutManualMode = 'portion'; // 'portion' | 'per100'
let nutAutoOnlineTimer = null;
let nutLastOnlineQuery = '';

const NUT_MEALS = [
  { id: 'breakfast', title: 'Завтрак', icon: '🍳' },
  { id: 'lunch',     title: 'Обед',    icon: '🍲' },
  { id: 'dinner',    title: 'Ужин',    icon: '🥗' },
  { id: 'snack',     title: 'Перекус', icon: '⚡' }
];

function normFoodText(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/,/g, '.')
    .replace(/[«»"'()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function flushFoodDbCallbacks() {
  const list = foodDbCallbacks.slice();
  foodDbCallbacks = [];
  list.forEach(fn => { try { fn(); } catch (e) {} });
}

function updateFoodDbStatus() {
  const el = document.getElementById('nm-db-status');
  if (!el) return;
  const total = (window.FOOD_DB ? window.FOOD_DB.length : 0) + (Array.isArray(state.customFoods) ? state.customFoods.length : 0);
  if (foodDbLoading) {
    el.textContent = `Загружаем локальную базу... (${total} шт.)`;
  } else if (total > 0) {
    el.textContent = `В локальной базе: ${total.toLocaleString('ru-RU')} продуктов`;
  } else {
    el.textContent = 'Локальные файлы базы foods/*.js ещё не загружены';
  }
}

function ensureFoodDbLoaded(cb) {
  if (foodDbLoaded) {
    updateFoodDbStatus();
    if (typeof cb === 'function') cb();
    return;
  }
  if (foodDbLoading) {
    if (typeof cb === 'function') foodDbCallbacks.push(cb);
    return;
  }

  foodDbLoading = true;
  if (typeof cb === 'function') foodDbCallbacks.push(cb);
  updateFoodDbStatus();

  let pending = FOOD_FILES.length;
  if (!pending) {
    foodDbLoading = false;
    foodDbLoaded = true;
    updateFoodDbStatus();
    flushFoodDbCallbacks();
    return;
  }

  FOOD_FILES.forEach(name => {
    const s = document.createElement('script');
    s.src = 'foods/' + name + '.js?v=' + FOOD_DB_VERSION;
    s.async = true;
    const onDone = () => {
      pending--;
      updateFoodDbStatus();
      const modal = document.getElementById('nutrition-modal');
      if (modal && modal.classList.contains('open') && nutModalTab === 'search' && !nutSelectedFood) {
        runFoodSearch(true);
      }
      if (pending <= 0) {
        foodDbLoading = false;
        foodDbLoaded = true;
        updateFoodDbStatus();
        flushFoodDbCallbacks();
      }
    };
    s.onload = onDone;
    s.onerror = onDone;
    document.head.appendChild(s);
  });
}

function updateFloatingNutritionBtn() {
  const wrap = document.getElementById('fab-nutrition-wrap');
  if (!wrap) return;
  wrap.classList.toggle('visible', currentTab === 'spheres' && activeSphere === 'nutrition');
}

/* --- Расчёт нормы КБЖУ по Миффлину-Сан Жеору --- */
function calcNutritionTargets() {
  const s = state.settings || {};
  const w = parseFloat(s.weight) || 70;
  const h = parseFloat(s.height) || 175;
  const age = parseInt(s.age, 10) || 25;
  const isFemale = s.gender === 'female';
  const activity = parseFloat(s.nutritionActivity) || 1.375;
  const goalType = s.nutritionGoalType || 'maintain';

  let kcal = parseInt(s.nutritionCustomKcal, 10);
  if (!kcal || kcal < 800 || kcal > 8000) {
    const bmr = 10 * w + 6.25 * h - 5 * age + (isFemale ? -161 : 5);
    const tdee = bmr * activity;
    const mult = goalType === 'lose' ? 0.85 : (goalType === 'gain' ? 1.15 : 1.0);
    kcal = Math.round((tdee * mult) / 10) * 10;
  }

  const pRatio = goalType === 'lose' ? 0.30 : (goalType === 'gain' ? 0.25 : 0.25);
  const fRatio = 0.27;
  const cRatio = 1 - pRatio - fRatio;

  return {
    kcal,
    p: Math.round((kcal * pRatio) / 4),
    f: Math.round((kcal * fRatio) / 9),
    c: Math.round((kcal * cRatio) / 4),
    goalType,
    isCustom: !!(parseInt(s.nutritionCustomKcal, 10) >= 800)
  };
}

function getDayNutritionSummary(dateKey) {
  const list = (state.nutrition || []).filter(n => n.date === dateKey);
  return list.reduce((acc, item) => {
    acc.kcal += Number(item.kcal || 0);
    acc.p += Number(item.p || 0);
    acc.f += Number(item.f || 0);
    acc.c += Number(item.c || 0);
    acc.count += 1;
    return acc;
  }, { kcal: 0, p: 0, f: 0, c: 0, count: 0 });
}

/* --- Локальный и глобальный поиск продуктов --- */
function getLocalFoodCatalog() {
  const custom = (state.customFoods || []).map(cf => ({
    name: cf.name,
    kcal: Number(cf.kcal || 0),
    p: Number(cf.p || 0),
    f: Number(cf.f || 0),
    c: Number(cf.c || 0),
    defPortion: Number(cf.defPortion || 100),
    unit: cf.unit || 'г',
    portionLabel: cf.portionLabel || 'порция',
    isLiquid: !!cf.isLiquid,
    source: 'mine'
  }));
  const rawDb = Array.isArray(window.FOOD_DB) ? window.FOOD_DB : [];
  const builtin = rawDb.map(row => ({
    name: row[0],
    kcal: row[1],
    p: row[2],
    f: row[3],
    c: row[4],
    defPortion: row[5],
    unit: row[6],
    portionLabel: row[7],
    isLiquid: !!row[8],
    source: 'base'
  }));
  return custom.concat(builtin);
}

function runFoodSearch(skipAutoOnline) {
  if (nutAutoOnlineTimer) {
    clearTimeout(nutAutoOnlineTimer);
    nutAutoOnlineTimer = null;
  }

  const inp = document.getElementById('nm-search-input');
  const rawQ = String(inp ? inp.value : '').trim();
  const q = normFoodText(rawQ);
  const all = getLocalFoodCatalog();

  if (!q) {
    nutSearchResults = all.slice(0, 20);
  } else {
    const words = q.split(/\s+/).filter(Boolean);
    const exactStarts = [];
    const others = [];
    for (let i = 0; i < all.length; i++) {
      const item = all[i];
      const hay = normFoodText(item.name);
      if (words.every(w => hay.includes(w))) {
        if (hay.startsWith(words[0])) exactStarts.push(item);
        else others.push(item);
      }
    }
    nutSearchResults = exactStarts.concat(others).slice(0, 30);
  }

  renderFoodSearchResults(rawQ);

  // Если база загружена, но локально вообще 0 совпадений — тихо подгружаем из РФ-базы Open Food Facts
  if (!skipAutoOnline && foodDbLoaded && nutSearchResults.length === 0 && rawQ.length >= 3 && rawQ !== nutLastOnlineQuery) {
    nutAutoOnlineTimer = setTimeout(() => {
      searchGlobalFoodDB(true);
    }, 650);
  }
}

async function searchGlobalFoodDB(isAuto) {
  const inp = document.getElementById('nm-search-input');
  const q = String(inp ? inp.value : '').trim();
  if (q.length < 2) {
    if (!isAuto) showToast('Введите хотя бы 2 символа для поиска');
    return;
  }

  nutLastOnlineQuery = q;
  nutOnlineLoading = true;
  renderFoodSearchResults(q);

  try {
    const url = 'https://ru.openfoodfacts.org/cgi/search.pl?search_terms=' +
      encodeURIComponent(q) +
      '&search_simple=1&action=process&json=1&page_size=15&fields=product_name,product_name_ru,brands,nutriments,serving_quantity';
    const resp = await fetch(url);
    const data = await resp.json();

    // Проверяем, не поменял ли пользователь текст, пока шёл запрос
    const curVal = String(inp ? inp.value : '').trim();
    if (curVal !== q) {
      nutOnlineLoading = false;
      return;
    }

    const prods = Array.isArray(data.products) ? data.products : [];
    const mapped = prods.map(pr => {
      const nut = pr.nutriments || {};
      const kcal = Math.round(Number(nut['energy-kcal_100g'] || nut['energy-kcal'] || 0));
      const p = Number(Number(nut.proteins_100g || 0).toFixed(1));
      const f = Number(Number(nut.fat_100g || 0).toFixed(1));
      const c = Number(Number(nut.carbohydrates_100g || 0).toFixed(1));
      const rawName = (pr.product_name_ru || pr.product_name || '').trim();
      if (!rawName || (kcal === 0 && p === 0 && f === 0 && c === 0)) return null;
      const brand = (pr.brands || '').split(',')[0].trim();
      const fullName = brand && !rawName.toLowerCase().includes(brand.toLowerCase())
        ? `${rawName} (${brand})`
        : rawName;
      const sq = parseFloat(pr.serving_quantity);
      const low = normFoodText(fullName);
      const isLiq = ['энергет', 'напиток', 'сок', 'кола', 'чай', 'кофе', 'молоко', 'кефир', 'вода', 'лимонад', 'volt', 'burn', 'red bull', 'морс', 'квас'].some(k => low.includes(k));
      return {
        name: fullName,
        kcal, p, f, c,
        defPortion: (sq > 10 && sq <= 2000) ? Math.round(sq) : (isLiq ? 500 : 100),
        unit: isLiq ? 'мл' : 'г',
        portionLabel: (sq > 10 && sq <= 2000) ? `порция ${Math.round(sq)} ${isLiq ? 'мл' : 'г'}` : (isLiq ? '0.5 л' : '100 г'),
        isLiquid: isLiq,
        source: 'online'
      };
    }).filter(Boolean);

    nutOnlineLoading = false;
    if (!mapped.length) {
      if (!isAuto) showToast('В интернет-базе ничего не найдено');
      renderFoodSearchResults(q);
      return;
    }

    const existingNames = new Set(nutSearchResults.map(x => normFoodText(x.name)));
    mapped.forEach(item => {
      const key = normFoodText(item.name);
      if (!existingNames.has(key)) {
        existingNames.add(key);
        nutSearchResults.push(item);
      }
    });
    renderFoodSearchResults(q);
  } catch (e) {
    nutOnlineLoading = false;
    if (!isAuto) showToast('Нет связи с интернет-базой');
    renderFoodSearchResults(q);
  }
}

function renderFoodSearchResults(queryStr) {
  const box = document.getElementById('nm-search-results');
  if (!box) return;

  const listHtml = nutSearchResults.length ? nutSearchResults.map((item, idx) => {
    const tag = item.source === 'mine'
      ? '<span class="food-src-pill mine">моё</span>'
      : (item.source === 'online' ? '<span class="food-src-pill online">интернет</span>' : '');
    const portionKcal = Math.round((item.kcal * item.defPortion) / 100);
    return `
      <div class="food-res-row" onclick="selectFoodFromSearch(${idx})">
        <div class="item-main">
          <div class="item-title" style="font-size:14px">${esc(item.name)} ${tag}</div>
          <div class="item-sub">${item.kcal} ккал / 100 ${esc(item.unit)} • Б ${item.p} • Ж ${item.f} • У ${item.c}</div>
        </div>
        <div style="text-align:right;flex-shrink:0">
          <div style="font-size:13px;font-weight:700;color:var(--mint)">${portionKcal} ккал</div>
          <div class="item-sub" style="margin-top:0">${esc(item.portionLabel)}</div>
        </div>
      </div>
    `;
  }).join('') : `<div class="empty" style="padding:12px 0">${foodDbLoading ? 'Загружаем базу продуктов...' : 'В локальной базе не найдено'}</div>`;

  const onlineBtn = queryStr && queryStr.length >= 2
    ? `<button type="button" class="btn-ghost" style="margin-top:8px" onclick="searchGlobalFoodDB(false)">
        ${nutOnlineLoading ? 'Ищем в базе интернета...' : '🌍 Искать «' + esc(queryStr) + '» в интернет-базе (РФ)'}
       </button>`
    : '';

  box.innerHTML = listHtml + onlineBtn;
}

function selectFoodFromSearch(idx) {
  const item = nutSearchResults[idx];
  if (!item) return;
  nutSelectedFood = item;

  document.getElementById('nm-search-stage').style.display = 'none';
  document.getElementById('nm-portion-stage').style.display = 'block';

  document.getElementById('nmp-name').textContent = item.name;
  document.getElementById('nmp-base-info').textContent = `На 100 ${item.unit}: ${item.kcal} ккал • Б ${item.p} • Ж ${item.f} • У ${item.c}`;
  document.getElementById('nmp-unit-lbl').textContent = `Количество (${item.unit})`;
  document.getElementById('nmp-amount').value = item.defPortion || 100;

  const def = item.defPortion || 100;
  const presets = [
    { label: `100 ${item.unit}`, val: 100 },
    { label: `${item.portionLabel} (${def})`, val: def },
    { label: `0.5× (${Math.round(def * 0.5)})`, val: Math.round(def * 0.5) },
    { label: `2× (${Math.round(def * 2)})`, val: Math.round(def * 2) }
  ];
  const uniquePresets = [];
  const seenVals = new Set();
  presets.forEach(p => {
    if (p.val > 0 && !seenVals.has(p.val)) {
      seenVals.add(p.val);
      uniquePresets.push(p);
    }
  });

  document.getElementById('nmp-quick-amounts').innerHTML = uniquePresets.map(p =>
    `<button type="button" class="qdate-btn" onclick="setNmpAmount(${p.val})">${esc(p.label)}</button>`
  ).join('');

  const liqWrap = document.getElementById('nmp-liquid-sync-wrap');
  const liqChk = document.getElementById('nmp-liquid-sync');
  if (liqWrap && liqChk) {
    liqWrap.style.display = item.isLiquid ? 'flex' : 'none';
    liqChk.checked = !!item.isLiquid;
  }

  updateNmpPreview();
}

function setNmpAmount(val) {
  document.getElementById('nmp-amount').value = val;
  updateNmpPreview();
}

function backToFoodSearch() {
  nutSelectedFood = null;
  document.getElementById('nm-portion-stage').style.display = 'none';
  document.getElementById('nm-search-stage').style.display = 'block';
}

function updateNmpPreview() {
  if (!nutSelectedFood) return;
  const amt = parseFloat(document.getElementById('nmp-amount').value) || 0;
  const mult = amt / 100;
  const kcal = Math.round(nutSelectedFood.kcal * mult);
  const p = Number((nutSelectedFood.p * mult).toFixed(1));
  const f = Number((nutSelectedFood.f * mult).toFixed(1));
  const c = Number((nutSelectedFood.c * mult).toFixed(1));

  document.getElementById('nmp-preview').innerHTML = `
    <div class="fin-kpis" style="padding-top:0;border-top:none;grid-template-columns:repeat(4,1fr)">
      <div class="fk-box"><span>Ккал</span><b style="color:var(--mint)">${kcal}</b></div>
      <div class="fk-box"><span>Белки</span><b>${p} г</b></div>
      <div class="fk-box"><span>Жиры</span><b>${f} г</b></div>
      <div class="fk-box"><span>Углеводы</span><b>${c} г</b></div>
    </div>
  `;
}

function confirmAddSelectedFood() {
  if (!nutSelectedFood) return;
  const amt = parseFloat(document.getElementById('nmp-amount').value);
  if (!amt || amt <= 0) {
    showToast('Укажите количество');
    return;
  }
  const date = document.getElementById('nm-date').value || selectedDate || todayStr();
  const mult = amt / 100;
  const kcal = Math.round(nutSelectedFood.kcal * mult);
  const p = Number((nutSelectedFood.p * mult).toFixed(1));
  const f = Number((nutSelectedFood.f * mult).toFixed(1));
  const c = Number((nutSelectedFood.c * mult).toFixed(1));

  if (!Array.isArray(state.nutrition)) state.nutrition = [];
  state.nutrition.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    date,
    meal: nutSelectedMeal,
    name: nutSelectedFood.name,
    amount: amt,
    unit: nutSelectedFood.unit,
    kcal, p, f, c
  });

  if (nutSelectedFood.source === 'online') {
    if (!Array.isArray(state.customFoods)) state.customFoods = [];
    const exists = state.customFoods.some(x => normFoodText(x.name) === normFoodText(nutSelectedFood.name));
    if (!exists) {
      state.customFoods.unshift({
        name: nutSelectedFood.name,
        kcal: nutSelectedFood.kcal,
        p: nutSelectedFood.p,
        f: nutSelectedFood.f,
        c: nutSelectedFood.c,
        defPortion: amt,
        unit: nutSelectedFood.unit,
        portionLabel: `${amt} ${nutSelectedFood.unit}`,
        isLiquid: nutSelectedFood.isLiquid
      });
    }
  }

  const syncLiq = document.getElementById('nmp-liquid-sync');
  if (nutSelectedFood.isLiquid && syncLiq && syncLiq.checked) {
    if (!Array.isArray(state.metrics)) state.metrics = [];
    state.metrics.unshift({
      id: Date.now() + Math.floor(Math.random() * 1000) + 7,
      date,
      name: 'Жидкости',
      value: Math.round(amt),
      rawValue: Math.round(amt),
      drinkType: nutSelectedFood.name,
      unit: 'мл',
      mode: 'daily_sum',
      note: nutSelectedFood.name,
      source: 'nutrition'
    });
  }

  closeNutritionModal();
  haptic('success');
  saveAndRender();
  showToast(`Добавлено: ${nutSelectedFood.name} (+${kcal} ккал)`);
}

/* --- Ручной ввод КБЖУ --- */
function setNutModalTab(tab) {
  nutModalTab = tab;
  document.getElementById('nmt-search').classList.toggle('active', tab === 'search');
  document.getElementById('nmt-manual').classList.toggle('active', tab === 'manual');
  document.getElementById('nm-tab-search').style.display = tab === 'search' ? 'block' : 'none';
  document.getElementById('nm-tab-manual').style.display = tab === 'manual' ? 'block' : 'none';
}

function setNutMeal(mealId) {
  nutSelectedMeal = mealId;
  NUT_MEALS.forEach(m => {
    const b = document.getElementById('nm-meal-' + m.id);
    if (b) b.classList.toggle('active', m.id === mealId);
  });
}

function setNutManualMode(mode) {
  nutManualMode = mode;
  document.getElementById('nmm-portion').classList.toggle('active', mode === 'portion');
  document.getElementById('nmm-per100').classList.toggle('active', mode === 'per100');
  const lbl = document.getElementById('nmm-kcal-hint');
  if (lbl) lbl.textContent = mode === 'per100' ? 'Укажите КБЖУ на 100 г/мл — пересчитаем по весу' : 'Укажите итоговые КБЖУ за всю съеденную порцию';
}

function saveManualNutrition() {
  const name = document.getElementById('nmm-name').value.trim();
  const rawKcal = parseFloat(document.getElementById('nmm-kcal').value);
  const rawP = parseFloat(document.getElementById('nmm-p').value) || 0;
  const rawF = parseFloat(document.getElementById('nmm-f').value) || 0;
  const rawC = parseFloat(document.getElementById('nmm-c').value) || 0;
  const amt = parseFloat(document.getElementById('nmm-amount').value) || 100;
  const unit = document.getElementById('nmm-unit').value || 'г';
  const date = document.getElementById('nm-date').value || selectedDate || todayStr();
  const saveToDb = !!(document.getElementById('nmm-save-db') && document.getElementById('nmm-save-db').checked);

  if (!name || isNaN(rawKcal)) {
    showToast('Укажите название и калории');
    return;
  }

  let kcal, p, f, c, kcal100, p100, f100, c100;
  if (nutManualMode === 'per100') {
    const mult = amt / 100;
    kcal = Math.round(rawKcal * mult);
    p = Number((rawP * mult).toFixed(1));
    f = Number((rawF * mult).toFixed(1));
    c = Number((rawC * mult).toFixed(1));
    kcal100 = Math.round(rawKcal); p100 = rawP; f100 = rawF; c100 = rawC;
  } else {
    kcal = Math.round(rawKcal);
    p = Number(rawP.toFixed(1));
    f = Number(rawF.toFixed(1));
    c = Number(rawC.toFixed(1));
    const factor = amt > 0 ? (100 / amt) : 1;
    kcal100 = Math.round(rawKcal * factor);
    p100 = Number((rawP * factor).toFixed(1));
    f100 = Number((rawF * factor).toFixed(1));
    c100 = Number((rawC * factor).toFixed(1));
  }

  if (!Array.isArray(state.nutrition)) state.nutrition = [];
  state.nutrition.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    date,
    meal: nutSelectedMeal,
    name,
    amount: amt,
    unit,
    kcal, p, f, c
  });

  if (saveToDb) {
    if (!Array.isArray(state.customFoods)) state.customFoods = [];
    state.customFoods = state.customFoods.filter(x => normFoodText(x.name) !== normFoodText(name));
    state.customFoods.unshift({
      name,
      kcal: kcal100,
      p: p100,
      f: f100,
      c: c100,
      defPortion: amt,
      unit,
      portionLabel: `${amt} ${unit}`,
      isLiquid: unit === 'мл'
    });
  }

  closeNutritionModal();
  haptic('success');
  saveAndRender();
  showToast(`Добавлено: ${name} (+${kcal} ккал)`);
}

function openNutritionModal(opts) {
  ensureFoodDbLoaded();
  const o = opts || {};
  nutSelectedFood = null;
  nutLastOnlineQuery = '';
  const h = new Date().getHours();
  const autoMeal = h < 11 ? 'breakfast' : (h < 16 ? 'lunch' : (h < 21 ? 'dinner' : 'snack'));
  setNutMeal(o.meal || autoMeal);

  document.getElementById('nm-date').value = o.date || selectedDate || todayStr();
  document.getElementById('nm-search-input').value = '';
  document.getElementById('nm-search-stage').style.display = 'block';
  document.getElementById('nm-portion-stage').style.display = 'none';

  document.getElementById('nmm-name').value = '';
  document.getElementById('nmm-kcal').value = '';
  document.getElementById('nmm-p').value = '';
  document.getElementById('nmm-f').value = '';
  document.getElementById('nmm-c').value = '';
  document.getElementById('nmm-amount').value = '100';

  setNutModalTab(o.tab || 'search');
  setNutManualMode('portion');
  updateFoodDbStatus();
  runFoodSearch(true);

  document.getElementById('nutrition-modal').classList.add('open');
}

function closeNutritionModal() {
  nutSelectedFood = null;
  if (nutAutoOnlineTimer) {
    clearTimeout(nutAutoOnlineTimer);
    nutAutoOnlineTimer = null;
  }
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  document.getElementById('nutrition-modal').classList.remove('open');
}

/* --- Шторка цели калорий --- */
function openNutritionGoalModal() {
  const s = state.settings || {};
  document.getElementById('ng-goal-type').value = s.nutritionGoalType || 'maintain';
  document.getElementById('ng-activity').value = String(s.nutritionActivity || 1.375);
  document.getElementById('ng-custom-kcal').value = s.nutritionCustomKcal || '';
  document.getElementById('nutrition-goal-modal').classList.add('open');
}

function saveNutritionGoal() {
  state.settings.nutritionGoalType = document.getElementById('ng-goal-type').value;
  state.settings.nutritionActivity = parseFloat(document.getElementById('ng-activity').value) || 1.375;
  const custom = parseInt(document.getElementById('ng-custom-kcal').value, 10);
  state.settings.nutritionCustomKcal = (custom >= 800 && custom <= 8000) ? custom : '';
  document.getElementById('nutrition-goal-modal').classList.remove('open');
  haptic('success');
  saveAndRender();
  showToast('Норма калорий обновлена');
}

/* --- Главный рендер сферы Питание --- */
function renderNutritionSphere() {
  if (currentTab === 'spheres' && activeSphere === 'nutrition') {
    ensureFoodDbLoaded();
  }
  const targets = calcNutritionTargets();
  const sum = getDayNutritionSummary(selectedDate);
  const left = targets.kcal - Math.round(sum.kcal);
  const kcalPct = targets.kcal > 0 ? Math.min(100, Math.round((sum.kcal / targets.kcal) * 100)) : 0;
  const over = left < 0;

  const pPct = targets.p > 0 ? Math.min(100, Math.round((sum.p / targets.p) * 100)) : 0;
  const fPct = targets.f > 0 ? Math.min(100, Math.round((sum.f / targets.f) * 100)) : 0;
  const cPct = targets.c > 0 ? Math.min(100, Math.round((sum.c / targets.c) * 100)) : 0;

  const goalNames = { lose: 'Похудение', maintain: 'Поддержание', gain: 'Набор массы' };

  const heroEl = document.getElementById('nut-hero-card');
  if (heroEl) {
    heroEl.innerHTML = `
      <div class="fin-hero-top">
        <div>
          <div class="item-sub">${esc(prettyDate(selectedDate))} • ${targets.isCustom ? 'Своя цель' : esc(goalNames[targets.goalType] || 'Поддержание')}</div>
          <div class="fin-flow-val ${over ? 'neg' : ''}" style="color:${over ? 'var(--danger)' : 'var(--amber)'}">
            ${Math.round(sum.kcal)} <span style="font-size:15px;font-weight:600;color:var(--muted)">/ ${targets.kcal} ккал</span>
          </div>
          <div class="item-sub" style="margin-top:2px">
            ${over ? `Перебор на ${Math.abs(left)} ккал` : `Осталось ${left} ккал`}
          </div>
        </div>
        <button class="qdate-btn" onclick="openNutritionGoalModal()">Цель ⚙️</button>
      </div>

      <div class="bar-track" style="margin-bottom:14px">
        <div class="bar-fill" style="width:${kcalPct}%;background:${over ? 'var(--danger)' : 'var(--amber)'}"></div>
      </div>

      <div class="nut-macros-grid">
        <div class="nut-macro-box">
          <div class="bud-top"><span>Белки</span><b>${Math.round(sum.p)} / ${targets.p} г</b></div>
          <div class="mini-track" style="margin-bottom:0"><div class="mini-fill" style="width:${pPct}%;background:var(--mint)"></div></div>
        </div>
        <div class="nut-macro-box">
          <div class="bud-top"><span>Жиры</span><b>${Math.round(sum.f)} / ${targets.f} г</b></div>
          <div class="mini-track" style="margin-bottom:0"><div class="mini-fill" style="width:${fPct}%;background:var(--amber)"></div></div>
        </div>
        <div class="nut-macro-box">
          <div class="bud-top"><span>Углеводы</span><b>${Math.round(sum.c)} / ${targets.c} г</b></div>
          <div class="mini-track" style="margin-bottom:0"><div class="mini-fill" style="width:${cPct}%;background:var(--blue)"></div></div>
        </div>
      </div>
    `;
  }

  const mealsEl = document.getElementById('nut-meals-wrap');
  if (mealsEl) {
    const dayItems = (state.nutrition || []).filter(n => n.date === selectedDate);
    mealsEl.innerHTML = NUT_MEALS.map(meal => {
      const items = dayItems.filter(n => n.meal === meal.id);
      const mealKcal = Math.round(items.reduce((a, x) => a + Number(x.kcal || 0), 0));
      return `
        <div class="card">
          <div class="home-sec-head" style="margin-bottom:${items.length ? '8px' : '0'}">
            <div>
              <div class="item-title" style="font-size:15px">${meal.icon} ${esc(meal.title)} <span class="item-sub" style="margin-left:4px">${mealKcal} ккал</span></div>
            </div>
            <button class="mx-add" onclick="openNutritionModal({ meal: '${meal.id}', date: selectedDate })">+</button>
          </div>
          ${items.length ? items.map(it => `
            <div class="item">
              <div class="item-main">
                <div class="item-title" style="font-size:14px">${esc(it.name)}</div>
                <div class="item-sub">${it.amount} ${esc(it.unit)} • <b>${Math.round(it.kcal)} ккал</b> • Б ${it.p} / Ж ${it.f} / У ${it.c}</div>
              </div>
              <button class="del" onclick="delItem('nutrition', ${it.id})">×</button>
            </div>
          `).join('') : ''}
        </div>
      `;
    }).join('');
  }
}