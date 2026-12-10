let nutModalTab = 'search'; // 'search' | 'manual'
let nutSelectedMeal = 'breakfast';
let nutSearchResults = [];
let nutSelectedFood = null;
let nutOnlineLoading = false;
let nutManualMode = 'portion'; // 'portion' | 'per100'

const NUT_MEALS = [
  { id: 'breakfast', title: 'Завтрак', icon: '🍳' },
  { id: 'lunch',     title: 'Обед',    icon: '🍲' },
  { id: 'dinner',    title: 'Ужин',    icon: '🥗' },
  { id: 'snack',     title: 'Перекус', icon: '⚡' }
];

// Формат: [Название, Ккал/100, Б/100, Ж/100, У/100, порция, ед, подпись порции, напиток(1/0)]
const FOOD_DB = [
  // Энергетики и напитки
  ['Volt Energy Original', 45, 0, 0, 11, 500, 'мл', 'банка 0.5 л', 1],
  ['Volt Energy Манго-Лайм', 45, 0, 0, 11, 500, 'мл', 'банка 0.5 л', 1],
  ['Volt Energy Голубика-Гранат', 46, 0, 0, 11.2, 500, 'мл', 'банка 0.5 л', 1],
  ['Volt Energy Апельсин-Маракуйя', 45, 0, 0, 11, 500, 'мл', 'банка 0.5 л', 1],
  ['Volt Energy Без сахара', 2, 0, 0, 0, 500, 'мл', 'банка 0.5 л', 1],
  ['Adrenaline Rush Original', 51, 0, 0, 12.2, 449, 'мл', 'банка 0.45 л', 1],
  ['Adrenaline Rush Zero (Без сахара)', 3, 0, 0, 0, 449, 'мл', 'банка 0.45 л', 1],
  ['Burn Original', 52, 0, 0, 12.6, 449, 'мл', 'банка 0.45 л', 1],
  ['Burn Тропический микс', 48, 0, 0, 11.5, 449, 'мл', 'банка 0.45 л', 1],
  ['Red Bull Original', 45, 0, 0, 11, 250, 'мл', 'банка 0.25 л', 1],
  ['Red Bull Sugarfree', 3, 0, 0, 0, 250, 'мл', 'банка 0.25 л', 1],
  ['Lit Energy Original', 45, 0, 0, 11, 450, 'мл', 'банка 0.45 л', 1],
  ['Lit Energy Манго-Кокос', 46, 0, 0, 11.2, 450, 'мл', 'банка 0.45 л', 1],
  ['Lit Energy Без сахара', 2, 0, 0, 0, 450, 'мл', 'банка 0.45 л', 1],
  ['Flash Up Energy', 48, 0, 0, 11.6, 450, 'мл', 'банка 0.45 л', 1],
  ['Gorilla Energy', 48, 0, 0, 11.8, 450, 'мл', 'банка 0.45 л', 1],
  ['Tornado Energy Storm', 45, 0, 0, 11, 450, 'мл', 'банка 0.45 л', 1],
  ['Добрый Кола', 42, 0, 0, 10.6, 500, 'мл', 'бутылка 0.5 л', 1],
  ['Добрый Кола Без сахара', 0.3, 0, 0, 0, 500, 'мл', 'бутылка 0.5 л', 1],
  ['Добрый Апельсин / Лимон-Лайм', 40, 0, 0, 10, 500, 'мл', 'бутылка 0.5 л', 1],
  ['Lipton Зелёный чай', 28, 0, 0, 6.9, 500, 'мл', 'бутылка 0.5 л', 1],
  ['Сок апельсиновый', 45, 0.7, 0.2, 10.4, 250, 'мл', 'стакан', 1],
  ['Сок яблочный', 46, 0.4, 0.1, 11, 250, 'мл', 'стакан', 1],
  ['Кофе Американо (без сахара)', 2, 0.1, 0, 0.1, 250, 'мл', 'стакан', 1],
  ['Кофе Капучино (на молоке)', 45, 2.2, 2.2, 3.8, 300, 'мл', 'стакан 300 мл', 1],
  ['Кофе Латте (на молоке)', 52, 2.4, 2.5, 4.8, 350, 'мл', 'стакан 350 мл', 1],
  ['Кофе Раф классический', 115, 2.2, 7.5, 9.8, 300, 'мл', 'стакан 300 мл', 1],
  ['Чай чёрный / зелёный (без сахара)', 0, 0, 0, 0, 250, 'мл', 'кружка', 1],

  // Мясо, птица, рыба, яйца
  ['Куриная грудка варёная / запечённая', 150, 30, 3, 0, 150, 'г', 'порция 150 г', 0],
  ['Куриная грудка сырая', 113, 23.6, 1.9, 0.4, 150, 'г', 'порция 150 г', 0],
  ['Куриное бедро без кожи (запечённое)', 185, 24, 9.5, 0, 150, 'г', 'порция 150 г', 0],
  ['Филе индейки запечённое', 145, 28, 3.2, 0, 150, 'г', 'порция 150 г', 0],
  ['Говядина тушёная / варёная', 210, 26, 11, 0, 150, 'г', 'порция 150 г', 0],
  ['Свинина запечённая (вырезка)', 220, 25, 13, 0, 150, 'г', 'порция 150 г', 0],
  ['Котлета куриная домашняя', 195, 18, 10, 8, 100, 'г', '1 шт', 0],
  ['Котлета говяжья / свиная', 250, 16, 18, 7, 100, 'г', '1 шт', 0],
  ['Сосиски молочные', 260, 11, 23, 2, 100, 'г', '2 шт', 0],
  ['Колбаса варёная (Докторская)', 257, 12.8, 22.2, 1.5, 50, 'г', '2 ломтика', 0],
  ['Лосось / Сёмга запечённый', 208, 22, 13, 0, 150, 'г', 'стейк', 0],
  ['Сёмга / Форель слабосолёная', 200, 21, 12.5, 0, 50, 'г', 'порция 50 г', 0],
  ['Тунец в собственном соку', 96, 21, 1, 0, 130, 'г', '1 банка', 0],
  ['Минтай / Треска запечённые', 95, 19, 1.5, 0, 150, 'г', 'порция 150 г', 0],
  ['Креветки варёные', 99, 21, 1.5, 0, 100, 'г', 'порция 100 г', 0],
  ['Яйцо куриное варёное', 155, 12.6, 10.6, 1.1, 60, 'г', '1 яйцо', 0],
  ['Яичница глазунья (на масле)', 195, 12.5, 15.5, 1.1, 120, 'г', '2 яйца', 0],
  ['Омлет с молоком', 160, 10.5, 12, 2.5, 180, 'г', 'порция', 0],

  // Молочка
  ['Творог 0% обезжиренный', 71, 16.5, 0.2, 1.3, 180, 'г', '1 пачка', 0],
  ['Творог 5%', 121, 16, 5, 3, 180, 'г', '1 пачка', 0],
  ['Творог 9%', 159, 16, 9, 3, 180, 'г', '1 пачка', 0],
  ['Молоко 2.5%', 54, 2.9, 2.5, 4.7, 250, 'мл', 'стакан', 1],
  ['Молоко 3.2%', 60, 3, 3.2, 4.7, 250, 'мл', 'стакан', 1],
  ['Кефир 2.5%', 53, 2.9, 2.5, 4, 250, 'мл', 'стакан', 1],
  ['Греческий йогурт Teos 2%', 67, 8, 2, 4.2, 140, 'г', '1 баночка', 0],
  ['Сметана 15%', 160, 2.6, 15, 3.6, 30, 'г', '1 ст. ложка', 0],
  ['Сыр твёрдый (Российский / Гауда)', 360, 24, 29, 0, 30, 'г', '2 ломтика', 0],
  ['Сыр творожный (Almette / Hochland)', 260, 6, 25, 3, 30, 'г', 'на бутерброд', 0],
  ['Масло сливочное 82.5%', 748, 0.6, 82.5, 0.8, 10, 'г', '1 порция', 0],

  // Крупы, гарниры, хлеб
  ['Гречка отварная', 110, 4.2, 1.1, 21.3, 200, 'г', 'тарелка', 0],
  ['Рис белый отварной', 130, 2.7, 0.3, 28, 200, 'г', 'тарелка', 0],
  ['Овсяная каша на воде', 88, 3, 1.7, 15, 250, 'г', 'тарелка', 0],
  ['Овсяная каша на молоке', 115, 4, 3.8, 16, 250, 'г', 'тарелка', 0],
  ['Макароны из твёрдых сортов (варёные)', 140, 5, 0.8, 28, 200, 'г', 'порция', 0],
  ['Картофель отварной', 82, 2, 0.4, 17, 200, 'г', 'порция', 0],
  ['Картофельное пюре (с молоком и маслом)', 106, 2.2, 3.6, 16, 200, 'г', 'порция', 0],
  ['Картофель жареный', 192, 2.8, 9.5, 23.4, 200, 'г', 'порция', 0],
  ['Хлеб белый / Батон', 265, 7.5, 2.9, 51, 30, 'г', '1 ломтик', 0],
  ['Хлеб чёрный / Бородинский', 210, 6.8, 1.3, 41, 35, 'г', '1 ломтик', 0],
  ['Лаваш тонкий армянский', 240, 8, 1, 49, 100, 'г', '1 лист', 0],

  // Готовые блюда
  ['Борщ с мясом', 58, 3.8, 2.5, 5.2, 350, 'г', 'тарелка', 0],
  ['Куриный суп с лапшой', 52, 4.1, 1.8, 4.8, 350, 'г', 'тарелка', 0],
  ['Солянка мясная', 85, 5.2, 5.5, 3.5, 350, 'г', 'тарелка', 0],
  ['Пельмени варёные', 248, 11.5, 11, 26, 250, 'г', 'порция (~15 шт)', 0],
  ['Плов с курицей / говядиной', 175, 8.5, 6.8, 20, 250, 'г', 'тарелка', 0],
  ['Сырники из творога', 220, 14, 9.5, 19, 150, 'г', '3 шт', 0],
  ['Блины домашние', 233, 6.1, 12.3, 26, 120, 'г', '3 блина', 0],
  ['Салат Цезарь с курицей', 175, 11, 11.5, 7, 220, 'г', 'порция', 0],
  ['Салат Оливье (с майонезом)', 198, 5.5, 16.2, 7.4, 200, 'г', 'порция', 0],
  ['Салат Греческий', 110, 3.5, 8.5, 4.5, 200, 'г', 'порция', 0],
  ['Роллы Филадельфия', 190, 9.5, 7.5, 21, 240, 'г', 'порция 8 шт', 0],

  // Фастфуд (СНГ)
  ['Шаурма классическая с курицей', 215, 11.5, 10.5, 18.5, 350, 'г', '1 стандартная', 0],
  ['Вкусно и точка: Биг Хит', 236, 12, 12, 20, 222, 'г', '1 бургер', 0],
  ['Вкусно и точка: Гранд', 260, 14.5, 13.5, 20, 200, 'г', '1 бургер', 0],
  ['Вкусно и точка: Чизбургер', 252, 13.5, 10.5, 26, 119, 'г', '1 бургер', 0],
  ['Вкусно и точка: Чикенбургер', 240, 11, 10, 26, 140, 'г', '1 бургер', 0],
  ['Вкусно и точка: Картофель фри средний', 310, 3.8, 15, 39, 105, 'г', 'средняя', 0],
  ['Вкусно и точка: Наггетсы 6 шт', 255, 15, 14, 17, 100, 'г', '6 шт', 0],
  ['Rostic’s / KFC: Шефбургер', 235, 13, 10, 23, 210, 'г', '1 бургер', 0],
  ['Rostic’s / KFC: Боксмастер', 225, 12, 10.5, 21, 280, 'г', '1 шт', 0],
  ['Rostic’s / KFC: Стрипсы острые / ориг', 240, 19, 11, 16, 120, 'г', '3 шт', 0],
  ['Rostic’s / KFC: Острые крылышки', 295, 18, 20, 11, 150, 'г', '5 шт', 0],
  ['Додо Пицца: Пепперони', 275, 11.5, 12.5, 29, 100, 'г', '1 кусок', 0],
  ['Додо Пицца: Маргарита', 230, 10, 8.5, 28, 100, 'г', '1 кусок', 0],
  ['Додо Пицца: Додстер', 235, 12.5, 10.5, 22.5, 200, 'г', '1 шт', 0],

  // Овощи, фрукты, орехи
  ['Банан', 89, 1.1, 0.3, 22.8, 120, 'г', '1 средний', 0],
  ['Яблоко', 52, 0.3, 0.2, 13.8, 150, 'г', '1 среднее', 0],
  ['Апельсин / Мандарин', 47, 0.9, 0.2, 11.8, 150, 'г', '1 шт', 0],
  ['Авокадо', 160, 2, 14.7, 8.5, 100, 'г', 'половина', 0],
  ['Огурцы свежие', 15, 0.8, 0.1, 2.8, 100, 'г', '1 шт', 0],
  ['Помидоры свежие', 20, 1.1, 0.2, 3.8, 120, 'г', '1 шт', 0],
  ['Капуста / Салат листовой', 25, 1.5, 0.2, 4.5, 100, 'г', 'порция', 0],
  ['Орехи грецкие / Миндаль', 630, 18, 56, 12, 30, 'г', 'горсть 30 г', 0],
  ['Арахис жареный', 585, 26, 49, 13, 30, 'г', 'горсть 30 г', 0],
  ['Арахисовая паста (без сахара)', 590, 25, 50, 14, 20, 'г', '1 ст. ложка', 0],

  // Сладости, снеки, спортпит
  ['Протеин сывороточный (порошок)', 390, 76, 6, 8, 30, 'г', '1 скуп (30 г)', 0],
  ['Протеиновый батончик Bombbar', 305, 33, 12, 6, 60, 'г', '1 батончик', 0],
  ['Snickers стандартный', 495, 8.2, 24.5, 60, 50.5, 'г', '1 батончик', 0],
  ['Snickers Super', 495, 8.2, 24.5, 60, 80, 'г', 'большой', 0],
  ['Twix', 495, 4.5, 24, 65, 55, 'г', '2 палочки', 0],
  ['Mars', 455, 4.2, 17, 70, 50, 'г', '1 батончик', 0],
  ['Шоколад молочный (Alpen Gold / Milka)', 530, 6, 30, 59, 25, 'г', 'четверть плитки', 0],
  ['Шоколад тёмный 70%', 540, 8, 36, 45, 25, 'г', '2-3 дольки', 0],
  ['Чипсы Lay’s (разные вкусы)', 520, 6, 31, 53, 85, 'г', 'средняя пачка', 0],
  ['Сухарики / Кириешки', 380, 10, 12, 58, 40, 'г', '1 пачка', 0],
  ['Мороженое пломбир (стаканчик)', 230, 3.8, 15, 20, 80, 'г', '1 стаканчик', 0],
  ['Сахар белый', 398, 0, 0, 99.8, 5, 'г', '1 ч. ложка', 0],
  ['Мёд натуральный', 328, 0.8, 0, 81.5, 15, 'г', '1 ст. ложка', 0],
  ['Масло подсолнечное / оливковое', 899, 0, 99.9, 0, 10, 'г', '1 ст. ложка', 0]
];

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
  const goalType = s.nutritionGoalType || 'maintain'; // 'lose' | 'maintain' | 'gain'

  let kcal = parseInt(s.nutritionCustomKcal, 10);
  if (!kcal || kcal < 800 || kcal > 8000) {
    const bmr = 10 * w + 6.25 * h - 5 * age + (isFemale ? -161 : 5);
    const tdee = bmr * activity;
    const mult = goalType === 'lose' ? 0.85 : (goalType === 'gain' ? 1.15 : 1.0);
    kcal = Math.round((tdee * mult) / 10) * 10;
  }

  // Сбалансированное БЖУ (Белки ~25-30%, Жиры ~25-30%, Углеводы — остаток)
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
  const builtin = FOOD_DB.map(row => ({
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

function runFoodSearch() {
  const inp = document.getElementById('nm-search-input');
  const q = String(inp ? inp.value : '').trim().toLowerCase();
  const all = getLocalFoodCatalog();

  if (!q) {
    nutSearchResults = all.slice(0, 18);
  } else {
    const words = q.split(/\s+/).filter(Boolean);
    nutSearchResults = all.filter(item => {
      const hay = item.name.toLowerCase();
      return words.every(w => hay.includes(w));
    }).slice(0, 25);
  }

  renderFoodSearchResults(q);
}

async function searchGlobalFoodDB() {
  const inp = document.getElementById('nm-search-input');
  const q = String(inp ? inp.value : '').trim();
  if (q.length < 2) {
    showToast('Введите хотя бы 2 символа для поиска');
    return;
  }
  nutOnlineLoading = true;
  renderFoodSearchResults(q.toLowerCase());

  try {
    const url = 'https://world.openfoodfacts.org/cgi/search.pl?search_terms=' +
      encodeURIComponent(q) +
      '&search_simple=1&action=process&json=1&page_size=14&fields=product_name,product_name_ru,brands,nutriments,serving_quantity';
    const resp = await fetch(url);
    const data = await resp.json();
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
      const low = fullName.toLowerCase();
      const isLiq = ['энергет', 'напиток', 'сок', 'кола', 'чай', 'кофе', 'молоко', 'кефир', 'вода', 'лимонад', 'volt', 'burn', 'red bull'].some(k => low.includes(k));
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
      showToast('В глобальной базе ничего не найдено');
      renderFoodSearchResults(q.toLowerCase());
      return;
    }

    // Объединяем локальные и найденные онлайн без дублей
    const existingNames = new Set(nutSearchResults.map(x => x.name.toLowerCase()));
    mapped.forEach(item => {
      if (!existingNames.has(item.name.toLowerCase())) {
        nutSearchResults.push(item);
      }
    });
    renderFoodSearchResults(q.toLowerCase());
  } catch (e) {
    nutOnlineLoading = false;
    showToast('Нет связи с глобальной базой');
    renderFoodSearchResults(q.toLowerCase());
  }
}

function renderFoodSearchResults(queryStr) {
  const box = document.getElementById('nm-search-results');
  if (!box) return;

  const listHtml = nutSearchResults.length ? nutSearchResults.map((item, idx) => {
    const tag = item.source === 'mine'
      ? '<span class="food-src-pill mine">моё</span>'
      : (item.source === 'online' ? '<span class="food-src-pill online">онлайн</span>' : '');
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
  }).join('') : `<div class="empty" style="padding:12px 0">В локальной базе не найдено</div>`;

  const onlineBtn = queryStr && queryStr.length >= 2
    ? `<button type="button" class="btn-ghost" style="margin-top:8px" onclick="searchGlobalFoodDB()">
        ${nutOnlineLoading ? 'Ищем в глобальной базе...' : '🌍 Искать «' + esc(queryStr) + '» в глобальной базе (3+ млн)'}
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

  // Быстрые кнопки порций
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

  // Если товар найден онлайн — автоматически сохраняем в личную базу для мгновенного поиска в будущем
  if (nutSelectedFood.source === 'online') {
    if (!Array.isArray(state.customFoods)) state.customFoods = [];
    const exists = state.customFoods.some(x => x.name.toLowerCase() === nutSelectedFood.name.toLowerCase());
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

  // Синхронизация с «Жидкости» в Замерах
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
    state.customFoods = state.customFoods.filter(x => x.name.toLowerCase() !== name.toLowerCase());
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
  const o = opts || {};
  nutSelectedFood = null;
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
  runFoodSearch();

  document.getElementById('nutrition-modal').classList.add('open');
}

function closeNutritionModal() {
  nutSelectedFood = null;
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