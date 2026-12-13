window.FOOD_DB = window.FOOD_DB || [];
window.registerFoods = function (items) {
  if (!Array.isArray(items)) return;
  for (let i = 0; i < items.length; i++) {
    window.FOOD_DB.push(items[i]);
  }
  foodSearchIndexCache = null;
};

const FOOD_DB_VERSION = '3';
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
let foodSearchIndexCache = null;
let foodSearchIndexSig = '';

let nutModalTab = 'search'; // 'search' | 'top' | 'recent' | 'manual'
let nutSelectedMeal = 'breakfast';
let nutSearchResults = [];
let nutTopList = [];
let nutRecentList = [];
let nutSelectedFood = null;
let nutEditingId = null;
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

const BRAND_ALIASES = {
  'сникерс': 'snickers', 'марс': 'mars', 'твикс': 'twix', 'баунти': 'bounty',
  'милки': 'milky', 'натс': 'nuts', 'пикник': 'picnic', 'киткат': 'kitkat',
  'гудмикс': 'goodmix', 'несквик': 'nesquik', 'лион': 'lion', 'киндер': 'kinder',
  'буэно': 'bueno', 'рафаэлло': 'raffaello', 'рафаэло': 'raffaello',
  'ферреро': 'ferrero', 'фереро': 'ferrero', 'тофифи': 'toffifee', 'тоффифи': 'toffifee',
  'ммдемс': 'm&m', 'эмэмдемс': 'm&m', 'скитлс': 'skittles', 'скиттлс': 'skittles',
  'ментос': 'mentos', 'тиктак': 'tic tac', 'чупа': 'chupa', 'чупс': 'chups',
  'холс': 'halls', 'холлс': 'halls', 'орео': 'oreo', 'альпен': 'alpen',
  'голд': 'gold', 'милка': 'milka', 'риттер': 'ritter', 'ритер': 'ritter',
  'спорт': 'sport', 'линдт': 'lindt', 'линд': 'lindt', 'дав': 'dove',
  'нутелла': 'nutella', 'нутела': 'nutella', 'чокопай': 'choco pie',
  'лейс': 'lay', 'лэйс': 'lay', 'принглс': 'pringles', 'читос': 'cheetos',
  'доритос': 'doritos', 'тук': 'tuc', 'вольт': 'volt', 'волт': 'volt',
  'лит': 'lit', 'адреналин': 'adrenaline', 'раш': 'rush', 'берн': 'burn',
  'ред': 'red', 'редбул': 'red bull', 'редбулл': 'red bull', 'булл': 'bull',
  'бул': 'bull', 'флеш': 'flash', 'флэш': 'flash', 'торнадо': 'tornado',
  'горилла': 'gorilla', 'горила': 'gorilla', 'монстр': 'monster', 'монстер': 'monster',
  'драйв': 'drive', 'еон': 'e-on', 'ион': 'e-on', 'имба': 'imba',
  'нескафе': 'nescafe', 'монарх': 'monarch', 'якобс': 'jacobs', 'бушидо': 'bushido',
  'карт': 'carte', 'нуар': 'noire', 'чибо': 'tchibo', 'жардин': 'jardin',
  'эгоист': 'egoiste', 'амбассадор': 'ambassador', 'амбасадор': 'ambassador',
  'маккофе': 'maccoffee', 'маккофи': 'maccoffee', 'паулиг': 'paulig', 'поулиг': 'paulig',
  'лавацца': 'lavazza', 'лаваца': 'lavazza', 'давидофф': 'davidoff', 'давидоф': 'davidoff',
  'лор': 'l or', 'липтон': 'lipton', 'фьюз': 'fuse', 'нести': 'neste',
  'кола': 'cola', 'кока': 'coca', 'пепси': 'pepsi', 'спрайт': 'sprite',
  'фанта': 'fanta', 'севенап': '7up', 'миринда': 'mirinda', 'пеппер': 'pepper',
  'пепер': 'pepper', 'эвервесс': 'evervess', 'эвервес': 'evervess', 'швепс': 'schweppes',
  'швеппс': 'schweppes', 'рич': 'rich', 'фреш': 'fresh', 'фрэш': 'fresh',
  'бомбар': 'bombbar', 'бомббар': 'bombbar', 'чикалаб': 'chikalab', 'снак': 'snaq',
  'снэк': 'snaq', 'протеинрекс': 'proteinrex', 'фитнесшок': 'fitnesshock',
  'бутибар': 'bootybar', 'эпика': 'epica', 'теос': 'teos', 'данон': 'danone',
  'эрманн': 'ehrmann', 'эрман': 'ehrmann', 'альметте': 'almette', 'альмете': 'almette',
  'хохланд': 'hochland', 'виола': 'viola', 'виолетте': 'violette', 'президент': 'president',
  'филадельфия': 'philadelphia', 'барила': 'barilla', 'барилла': 'barilla',
  'хайнц': 'heinz', 'хейнц': 'heinz', 'астория': 'astoria', 'тамаки': 'tamaki',
  'сенсой': 'sen soy', 'кфс': 'kfc', 'кфси': 'kfc', 'ростикс': 'rostic',
  'сабвей': 'subway', 'сабвэй': 'subway', 'бульдак': 'buldak', 'булдак': 'buldak',
  'бигбон': 'big bon', 'бибиго': 'bibigo', 'корнер': 'korner', 'немолоко': 'nemoloko',
  'экспонента': 'exponenta', 'зеро': 'zero', 'энерджи': 'energy', 'оригинал': 'original',
  'ориджинал': 'original', 'классик': 'classic', 'барбекю': 'bbq', 'чикен': 'chicken',
  'биг': 'big', 'чиз': 'cheese', 'харибо': 'haribo', 'мерси': 'merci',
  'максибон': 'maxibon', 'корнетто': 'cornetto', 'мовенпик': 'movenpick',
  'бэбифокс': 'babyfox', 'бебифокс': 'babyfox'
};

const RU_TO_EN_MAP = {
  'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ж': 'zh',
  'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n',
  'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f',
  'х': 'h', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'shch', 'ъ': '',
  'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya'
};

const RU_IRREGULAR_STEMS = [
  [/^яич/, 'яйц'], [/^яиц/, 'яйц'], [/^картошк/, 'картоф'], [/^картофел/, 'картоф'],
  [/^огуреч/, 'огур'], [/^огурц/, 'огур'], [/^огур/, 'огур'], [/^яблоч/, 'яблок'],
  [/^курочк/, 'кур'], [/^куриц/, 'кур'], [/^курин/, 'кур'], [/^говяж/, 'говяд'],
  [/^говядин/, 'говяд'], [/^творож/, 'творог'], [/^сосисоч/, 'сосис'],
  [/^сосиск/, 'сосис'], [/^котлетк/, 'котлет']
];

const RU_ENDINGS_RE = /(иями|ями|ами|ого|его|ому|ему|ыми|ими|иях|иям|ах|ях|ов|ев|ей|ой|ий|ый|ая|яя|ое|ее|ие|ые|ую|юю|ом|ем|им|ым|ию|ью|ия|ья|ии|ам|ям|а|я|у|ю|ы|и|е|о|ь)$/;

function normFoodText(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/['’`]/g, '')
    .replace(/,/g, '.')
    .replace(/[«»"():;!?/\\—–-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function translitRuToEn(word) {
  let out = '';
  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    out += (RU_TO_EN_MAP[ch] !== undefined) ? RU_TO_EN_MAP[ch] : ch;
  }
  return out;
}

function stemRuWord(w) {
  if (!w || w.length < 4 || !/[а-я]/.test(w)) return w;
  let res = w;
  for (let i = 0; i < RU_IRREGULAR_STEMS.length; i++) {
    if (RU_IRREGULAR_STEMS[i][0].test(res)) return RU_IRREGULAR_STEMS[i][1];
  }
  const stripped = res.replace(RU_ENDINGS_RE, '');
  if (stripped.length >= 3) res = stripped;
  return res;
}

function buildFoodSearchBlob(name) {
  const raw = normFoodText(name);
  const words = raw.split(' ').filter(Boolean);
  const extras = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const st = stemRuWord(w);
    if (st !== w) extras.push(st);
  }
  return { raw, words, blob: extras.length ? (raw + ' ' + extras.join(' ')) : raw };
}

function getQueryVariants(qw) {
  const out = [];
  const add = v => { if (v && !out.includes(v)) out.push(v); };
  add(qw);
  if (BRAND_ALIASES[qw]) add(BRAND_ALIASES[qw]);
  const st = stemRuWord(qw);
  add(st);
  if (BRAND_ALIASES[st]) add(BRAND_ALIASES[st]);
  if (/[а-я]/.test(qw) && qw.length >= 3) {
    add(translitRuToEn(qw));
    if (st.length >= 3) add(translitRuToEn(st));
  }
  return out;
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
      foodSearchIndexCache = null;
      updateFoodDbStatus();
      const modal = document.getElementById('nutrition-modal');
      if (modal && modal.classList.contains('open') && !nutSelectedFood) {
        if (nutModalTab === 'search') runFoodSearch(true);
        else if (nutModalTab === 'top') renderTopFoodsTab();
        else if (nutModalTab === 'recent') renderRecentFoodsTab();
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

function calcNutritionTargets() {
  const s = state.settings || {};
  const lastWeightEntry = (state.metrics || []).find(m => String(m.name || '').toLowerCase() === 'вес');
  const w = (lastWeightEntry ? parseFloat(lastWeightEntry.value) : parseFloat(s.weight)) || 70;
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

function getLocalFoodCatalog() {
  const customLen = Array.isArray(state.customFoods) ? state.customFoods.length : 0;
  const dbLen = Array.isArray(window.FOOD_DB) ? window.FOOD_DB.length : 0;
  const sig = customLen + ':' + dbLen;

  if (foodSearchIndexCache && foodSearchIndexSig === sig) {
    return foodSearchIndexCache;
  }

  const custom = (state.customFoods || []).map(cf => {
    const idx = buildFoodSearchBlob(cf.name);
    return {
      name: cf.name,
      kcal: Number(cf.kcal || 0),
      p: Number(cf.p || 0),
      f: Number(cf.f || 0),
      c: Number(cf.c || 0),
      defPortion: Number(cf.defPortion || 100),
      unit: cf.unit || 'г',
      portionLabel: cf.portionLabel || 'порция',
      isLiquid: !!cf.isLiquid,
      source: 'mine',
      _raw: idx.raw,
      _words: idx.words,
      _blob: idx.blob
    };
  });

  const rawDb = Array.isArray(window.FOOD_DB) ? window.FOOD_DB : [];
  const builtin = rawDb.map(row => {
    const idx = buildFoodSearchBlob(row[0]);
    return {
      name: row[0],
      kcal: row[1],
      p: row[2],
      f: row[3],
      c: row[4],
      defPortion: row[5],
      unit: row[6],
      portionLabel: row[7],
      isLiquid: !!row[8],
      source: 'base',
      _raw: idx.raw,
      _words: idx.words,
      _blob: idx.blob
    };
  });

  foodSearchIndexCache = custom.concat(builtin);
  foodSearchIndexSig = sig;
  return foodSearchIndexCache;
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
    const wordVariantGroups = words.map(w => ({
      orig: w,
      isShort: w.length === 1,
      variants: getQueryVariants(w)
    }));

    const exactStarts = [];
    const others = [];

    for (let i = 0; i < all.length; i++) {
      const item = all[i];
      let matchedAll = true;
      let startsFirst = false;

      for (let g = 0; g < wordVariantGroups.length; g++) {
        const grp = wordVariantGroups[g];
        let matchedGroup = false;

        if (grp.isShort) {
          if (item._words.includes(grp.orig)) matchedGroup = true;
        } else {
          for (let v = 0; v < grp.variants.length; v++) {
            const cand = grp.variants[v];
            if (item._blob.includes(cand)) {
              matchedGroup = true;
              if (g === 0 && item._raw.startsWith(cand)) startsFirst = true;
              break;
            }
          }
        }

        if (!matchedGroup) {
          matchedAll = false;
          break;
        }
      }

      if (matchedAll) {
        if (startsFirst) exactStarts.push(item);
        else others.push(item);
      }
    }

    nutSearchResults = exactStarts.concat(others).slice(0, 30);
  }

  renderFoodSearchResults(rawQ);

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
      <div class="food-res-row" onclick="selectFoodFromList('search', ${idx})">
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

/* --- Топ-10 любимых и Недавние (всегда с выбором порции) --- */
function historyEntryToFoodItem(entry, catalogMap) {
  const key = normFoodText(entry.name);
  const found = catalogMap.get(key);
  const amt = Number(entry.amount) || 100;
  const unit = entry.unit || (found ? found.unit : 'г');
  if (found) {
    return {
      name: found.name,
      kcal: found.kcal,
      p: found.p,
      f: found.f,
      c: found.c,
      defPortion: amt,
      unit,
      portionLabel: `${amt} ${unit}`,
      isLiquid: found.isLiquid || unit === 'мл',
      source: found.source,
      lastDate: entry.date,
      lastKcal: Math.round(entry.kcal || 0)
    };
  }
  const factor = amt > 0 ? (100 / amt) : 1;
  return {
    name: entry.name,
    kcal: Math.round(Number(entry.kcal || 0) * factor),
    p: Number((Number(entry.p || 0) * factor).toFixed(1)),
    f: Number((Number(entry.f || 0) * factor).toFixed(1)),
    c: Number((Number(entry.c || 0) * factor).toFixed(1)),
    defPortion: amt,
    unit,
    portionLabel: `${amt} ${unit}`,
    isLiquid: unit === 'мл',
    source: 'mine',
    lastDate: entry.date,
    lastKcal: Math.round(entry.kcal || 0)
  };
}

function buildCatalogLookupMap() {
  const map = new Map();
  const all = getLocalFoodCatalog();
  for (let i = 0; i < all.length; i++) {
    const k = normFoodText(all[i].name);
    if (!map.has(k)) map.set(k, all[i]);
  }
  return map;
}

function renderTopFoodsTab() {
  const box = document.getElementById('nm-top-list');
  if (!box) return;
  const hist = Array.isArray(state.nutrition) ? state.nutrition : [];
  const catMap = buildCatalogLookupMap();
  const stats = new Map();

  hist.forEach((entry, idx) => {
    const key = normFoodText(entry.name);
    if (!key) return;
    if (!stats.has(key)) {
      stats.set(key, { count: 1, firstIdx: idx, item: historyEntryToFoodItem(entry, catMap) });
    } else {
      stats.get(key).count += 1;
    }
  });

  const sorted = Array.from(stats.values())
    .sort((a, b) => (b.count - a.count) || (a.firstIdx - b.firstIdx))
    .slice(0, 10);

  nutTopList = sorted.map(s => Object.assign({}, s.item, { uses: s.count }));

  if (!nutTopList.length) {
    box.innerHTML = `<div class="empty">Пока пусто. Как только добавите еду через поиск или вручную, здесь появится ваш личный Топ-10 любимых продуктов.</div>`;
    return;
  }

  box.innerHTML = nutTopList.map((item, idx) => {
    const portionKcal = Math.round((item.kcal * item.defPortion) / 100);
    return `
      <div class="food-res-row" onclick="selectFoodFromList('top', ${idx})">
        <div class="item-main">
          <div class="item-title" style="font-size:14px">
            <span style="color:var(--amber);font-weight:800;margin-right:4px">${idx + 1}.</span>${esc(item.name)}
            <span class="food-src-pill mine">${item.uses}×</span>
          </div>
          <div class="item-sub">${item.kcal} ккал / 100 ${esc(item.unit)} • прошлый раз: ${esc(item.portionLabel)}</div>
        </div>
        <div style="text-align:right;flex-shrink:0">
          <div style="font-size:13px;font-weight:700;color:var(--mint)">${portionKcal} ккал</div>
          <div class="item-sub" style="margin-top:0">выбрать ›</div>
        </div>
      </div>
    `;
  }).join('');
}

function renderRecentFoodsTab() {
  const box = document.getElementById('nm-recent-list');
  if (!box) return;
  const hist = Array.isArray(state.nutrition) ? state.nutrition : [];
  const catMap = buildCatalogLookupMap();
  const seen = new Set();
  const list = [];

  for (let i = 0; i < hist.length; i++) {
    const entry = hist[i];
    const key = normFoodText(entry.name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    list.push(historyEntryToFoodItem(entry, catMap));
    if (list.length >= 25) break;
  }

  nutRecentList = list;

  if (!nutRecentList.length) {
    box.innerHTML = `<div class="empty">Вы ещё не добавляли еду. Недавние блюда и напитки появятся здесь для быстрого выбора.</div>`;
    return;
  }

  const today = todayStr();
  box.innerHTML = nutRecentList.map((item, idx) => {
    const portionKcal = Math.round((item.kcal * item.defPortion) / 100);
    const dateLbl = item.lastDate === today ? 'сегодня' : prettyDate(item.lastDate);
    return `
      <div class="food-res-row" onclick="selectFoodFromList('recent', ${idx})">
        <div class="item-main">
          <div class="item-title" style="font-size:14px">${esc(item.name)}</div>
          <div class="item-sub">${esc(dateLbl)} • прошлый раз: ${esc(item.portionLabel)}</div>
        </div>
        <div style="text-align:right;flex-shrink:0">
          <div style="font-size:13px;font-weight:700;color:var(--mint)">${portionKcal} ккал</div>
          <div class="item-sub" style="margin-top:0">выбрать ›</div>
        </div>
      </div>
    `;
  }).join('');
}

function getFoodItemFromList(listType, idx) {
  if (listType === 'top') return nutTopList[idx] || null;
  if (listType === 'recent') return nutRecentList[idx] || null;
  return nutSearchResults[idx] || null;
}

function showPortionStage(item, isEdit) {
  nutSelectedFood = item;
  const tabsWrap = document.getElementById('nm-tabs-seg');
  if (tabsWrap) tabsWrap.style.display = isEdit ? 'none' : 'grid';

  ['search', 'top', 'recent', 'manual'].forEach(t => {
    const p = document.getElementById('nm-tab-' + t);
    if (p) p.style.display = 'none';
  });
  document.getElementById('nm-portion-stage').style.display = 'block';

  const backBtn = document.getElementById('nmp-back-btn');
  if (backBtn) backBtn.style.display = isEdit ? 'none' : 'inline-block';

  const titleEl = document.getElementById('nm-modal-title');
  if (titleEl) titleEl.textContent = isEdit ? 'Изменить запись' : 'Добавить еду';

  const submitBtn = document.getElementById('nmp-submit-btn');
  if (submitBtn) submitBtn.textContent = isEdit ? 'Сохранить изменения' : 'Добавить в приём пищи';

  const delBtn = document.getElementById('nmp-delete-btn');
  if (delBtn) delBtn.style.display = isEdit ? 'block' : 'none';

  document.getElementById('nmp-name').textContent = item.name;
  document.getElementById('nmp-base-info').textContent = `На 100 ${item.unit}: ${item.kcal} ккал • Б ${item.p} • Ж ${item.f} • У ${item.c}`;
  document.getElementById('nmp-unit-lbl').textContent = `Количество (${item.unit})`;
  document.getElementById('nmp-amount').value = item.defPortion || 100;

  const def = item.defPortion || 100;
  const presets = [
    { label: `50 ${item.unit}`, val: 50 },
    { label: `100 ${item.unit}`, val: 100 },
    { label: `${def} ${item.unit}`, val: def },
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
    liqWrap.style.display = (!isEdit && item.isLiquid) ? 'flex' : 'none';
    liqChk.checked = !!item.isLiquid;
  }

  updateNmpPreview();
}

function selectFoodFromList(listType, idx) {
  const item = getFoodItemFromList(listType, idx);
  if (!item) return;
  nutEditingId = null;
  showPortionStage(item, false);
}

function openEditNutritionItem(id) {
  ensureFoodDbLoaded();
  const entry = (state.nutrition || []).find(x => x.id === id);
  if (!entry) return;
  nutEditingId = id;
  setNutMeal(entry.meal || 'breakfast');
  document.getElementById('nm-date').value = entry.date || selectedDate || todayStr();

  const catMap = buildCatalogLookupMap();
  const item = historyEntryToFoodItem(entry, catMap);
  showPortionStage(item, true);
  document.getElementById('nutrition-modal').classList.add('open');
}

function deleteEditingNutritionItem() {
  if (!nutEditingId) return;
  const id = nutEditingId;
  closeNutritionModal();
  delItem('nutrition', id);
}

function setNmpAmount(val) {
  document.getElementById('nmp-amount').value = val;
  updateNmpPreview();
}

function backToFoodSearch() {
  nutSelectedFood = null;
  nutEditingId = null;
  document.getElementById('nm-portion-stage').style.display = 'none';
  setNutModalTab(nutModalTab);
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

  if (nutEditingId) {
    const idx = state.nutrition.findIndex(x => x.id === nutEditingId);
    if (idx >= 0) {
      state.nutrition[idx] = Object.assign({}, state.nutrition[idx], {
        date,
        meal: nutSelectedMeal,
        amount: amt,
        unit: nutSelectedFood.unit,
        kcal, p, f, c
      });
    }
    closeNutritionModal();
    haptic('success');
    saveAndRender();
    showToast(`Обновлено: ${amt} ${nutSelectedFood.unit} (${kcal} ккал)`);
    return;
  }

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
      foodSearchIndexCache = null;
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

function setNutModalTab(tab) {
  nutModalTab = tab;
  nutSelectedFood = null;
  nutEditingId = null;
  const tabsWrap = document.getElementById('nm-tabs-seg');
  if (tabsWrap) tabsWrap.style.display = isEdit ? 'none' : 'grid';
  const titleEl = document.getElementById('nm-modal-title');
  if (titleEl) titleEl.textContent = 'Добавить еду';

  const tabs = ['search', 'top', 'recent', 'manual'];
  tabs.forEach(t => {
    const btn = document.getElementById('nmt-' + t);
    const panel = document.getElementById('nm-tab-' + t);
    if (btn) btn.classList.toggle('active', t === tab);
    if (panel) panel.style.display = (t === tab) ? 'block' : 'none';
  });
  const portionStage = document.getElementById('nm-portion-stage');
  if (portionStage) portionStage.style.display = 'none';

  if (tab === 'search') {
    updateFoodDbStatus();
    runFoodSearch(true);
  } else if (tab === 'top') {
    renderTopFoodsTab();
  } else if (tab === 'recent') {
    renderRecentFoodsTab();
  }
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
    foodSearchIndexCache = null;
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
  nutEditingId = null;
  nutLastOnlineQuery = '';
  const h = new Date().getHours();
  const autoMeal = h < 11 ? 'breakfast' : (h < 16 ? 'lunch' : (h < 21 ? 'dinner' : 'snack'));
  setNutMeal(o.meal || autoMeal);

  document.getElementById('nm-date').value = o.date || selectedDate || todayStr();
  document.getElementById('nm-search-input').value = '';

  document.getElementById('nmm-name').value = '';
  document.getElementById('nmm-kcal').value = '';
  document.getElementById('nmm-p').value = '';
  document.getElementById('nmm-f').value = '';
  document.getElementById('nmm-c').value = '';
  document.getElementById('nmm-amount').value = '100';

  setNutManualMode('portion');
  setNutModalTab(o.tab || 'search');

  document.getElementById('nutrition-modal').classList.add('open');
}

function closeNutritionModal() {
  nutSelectedFood = null;
  nutEditingId = null;
  if (nutAutoOnlineTimer) {
    clearTimeout(nutAutoOnlineTimer);
    nutAutoOnlineTimer = null;
  }
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  document.getElementById('nutrition-modal').classList.remove('open');
}

function openNutritionGoalModal() {
  const s = state.settings || {};
  document.getElementById('ng-goal-type').value = s.nutritionGoalType || 'maintain';
  document.getElementById('ng-activity').value = String(s.nutritionActivity || 1.375);
  document.getElementById('ng-custom-kcal').value = s.nutritionCustomKcal || '';
  const incBurned = document.getElementById('ng-include-burned');
  if (incBurned) incBurned.checked = !!s.nutritionIncludeBurned;
  document.getElementById('nutrition-goal-modal').classList.add('open');
}

function saveNutritionGoal() {
  state.settings.nutritionGoalType = document.getElementById('ng-goal-type').value;
  state.settings.nutritionActivity = parseFloat(document.getElementById('ng-activity').value) || 1.375;
  const custom = parseInt(document.getElementById('ng-custom-kcal').value, 10);
  state.settings.nutritionCustomKcal = (custom >= 800 && custom <= 8000) ? custom : '';
  const incBurned = document.getElementById('ng-include-burned');
  if (incBurned) state.settings.nutritionIncludeBurned = !!incBurned.checked;
  document.getElementById('nutrition-goal-modal').classList.remove('open');
  haptic('success');
  saveAndRender();
  showToast('Норма калорий обновлена');
}

function renderNutritionSphere() {
  if (currentTab === 'spheres' && activeSphere === 'nutrition') {
    ensureFoodDbLoaded();
  }
  const hasPro = typeof LifeNutritionPro !== 'undefined';
  const targets = calcNutritionTargets();
  const sum = getDayNutritionSummary(selectedDate);
  const sportDay = typeof getDaySportSummary === 'function' ? getDaySportSummary(selectedDate) : { kcal: 0, minutes: 0, count: 0 };
  const includeBurned = !!(state.settings && state.settings.nutritionIncludeBurned);

  const effectiveGoal = targets.kcal + (includeBurned ? sportDay.kcal : 0);
  const left = effectiveGoal - Math.round(sum.kcal);
  const kcalPct = effectiveGoal > 0 ? Math.min(100, Math.round((sum.kcal / effectiveGoal) * 100)) : 0;
  const over = left < 0;

  const pPct = targets.p > 0 ? Math.min(100, Math.round((sum.p / targets.p) * 100)) : 0;
  const fPct = targets.f > 0 ? Math.min(100, Math.round((sum.f / targets.f) * 100)) : 0;
  const cPct = targets.c > 0 ? Math.min(100, Math.round((sum.c / targets.c) * 100)) : 0;

  const goalNames = { lose: 'Похудение', maintain: 'Поддержание', gain: 'Набор массы' };

  const sportBanner = sportDay.kcal > 0
    ? `<div class="nut-sport-bar" onclick="openSphere('sport')">
        <span>🔥 Тренировки: <b>−${sportDay.kcal} ккал</b> (${sportDay.minutes} мин)</span>
        <span style="color:var(--mint)">${includeBurned ? 'учтено в норме ›' : ('чистыми: ' + (Math.round(sum.kcal) - sportDay.kcal) + ' ›')}</span>
       </div>`
    : '';

  const heroEl = document.getElementById('nut-hero-card');
  if (heroEl) {
    heroEl.innerHTML = `
      <div class="fin-hero-top">
        <div>
          <div class="item-sub">${esc(prettyDate(selectedDate))} • ${targets.isCustom ? 'Своя цель' : esc(goalNames[targets.goalType] || 'Поддержание')}</div>
          <div class="fin-flow-val ${over ? 'neg' : ''}" style="color:${over ? 'var(--danger)' : 'var(--amber)'}">
            ${Math.round(sum.kcal)} <span style="font-size:15px;font-weight:600;color:var(--muted)">/ ${effectiveGoal} ккал</span>
          </div>
          <div class="item-sub" style="margin-top:2px">
            ${over ? `Перебор на ${Math.abs(left)} ккал` : `Осталось ${left} ккал`}
          </div>
        </div>
        <button class="qdate-btn" onclick="openNutritionGoalModal()">Цель ⚙️</button>
      </div>

      <div class="bar-track" style="margin-bottom:${sportDay.kcal > 0 ? '10px' : '14px'}">
        <div class="bar-fill" style="width:${kcalPct}%;background:${over ? 'var(--danger)' : 'var(--amber)'}"></div>
      </div>

      ${sportBanner}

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

  const proWrap = document.getElementById('nutrition-pro-sections-wrap');
  if (proWrap) {
    proWrap.innerHTML = hasPro ? LifeNutritionPro.renderProSections(targets, sum, effectiveGoal) : '';
  }

  const mealsEl = document.getElementById('nut-meals-wrap');
  if (mealsEl) {
    const dayItems = (state.nutrition || []).filter(n => n.date === selectedDate);
    mealsEl.innerHTML = NUT_MEALS.map(meal => {
      const items = dayItems.filter(n => n.meal === meal.id);
      const mealKcal = Math.round(items.reduce((a, x) => a + Number(x.kcal || 0), 0));
      const showCopyYest = hasPro && LifeNutritionPro.hasYesterdayMeal(meal.id);
      return `
        <div class="card">
          <div class="home-sec-head" style="margin-bottom:${items.length ? '8px' : '0'}">
            <div>
              <div class="item-title" style="font-size:15px">${meal.icon} ${esc(meal.title)} <span class="item-sub" style="margin-left:4px">${mealKcal} ккал</span></div>
            </div>
            <div style="display:flex;align-items:center;gap:6px">
              ${showCopyYest ? `<button type="button" class="np-meal-copy-btn" onclick="LifeNutritionPro.copyYesterdayMeal('${meal.id}')">↺ Вчера</button>` : ''}
              <button class="mx-add" onclick="openNutritionModal({ meal: '${meal.id}', date: selectedDate })">+</button>
            </div>
          </div>
          ${items.length ? items.map(it => `
            <div class="item" style="cursor:pointer" onclick="openEditNutritionItem(${it.id})">
              <div class="item-main">
                <div class="item-title" style="font-size:14px">${esc(it.name)}</div>
                <div class="item-sub">${it.amount} ${esc(it.unit)} • <b>${Math.round(it.kcal)} ккал</b> • Б ${it.p} / Ж ${it.f} / У ${it.c}</div>
              </div>
              <button class="del" onclick="event.stopPropagation(); delItem('nutrition', ${it.id})">×</button>
            </div>
          `).join('') : ''}
        </div>
      `;
    }).join('');
  }
}
