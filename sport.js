let spModalTab = 'search'; // 'search' | 'top' | 'recent' | 'manual'
let spGroupFilter = 'all';
let spSearchResults = [];
let spTopList = [];
let spRecentList = [];
let spSelectedExercise = null;
let spIntensity = 'medium'; // 'light' | 'medium' | 'hard'
let spSearchCache = null;
let spSearchCacheSig = '';

// Секундомер (для планки и упражнений на время)
let spSwTimer = null;
let spSwSeconds = 0;
let spSwRunning = false;

// Таймер отдыха между подходами
let spRestTimer = null;
let spRestLeft = 0;

const SPORT_GROUPS = [
  { id: 'all',       label: 'Все' },
  { id: 'cardio',    label: 'Кардио' },
  { id: 'core',      label: 'Пресс и кор' },
  { id: 'chest',     label: 'Грудь' },
  { id: 'back',      label: 'Спина' },
  { id: 'legs',      label: 'Ноги' },
  { id: 'shoulders', label: 'Плечи' },
  { id: 'arms',      label: 'Руки' },
  { id: 'fullbody',  label: 'Всё тело' },
  { id: 'mobility',  label: 'Растяжка' }
];

const SPORT_GROUP_MAP = SPORT_GROUPS.reduce((acc, g) => { acc[g.id] = g.label; return acc; }, {});

const SPORT_ALIASES = {
  'велик': 'велосипед',
  'велике': 'велосипед',
  'вело': 'велосипед',
  'турник': 'подтягивания',
  'турнике': 'подтягивания',
  'брусья': 'брусьях',
  'брусьях': 'брусьях',
  'дорожка': 'беговая дорожка',
  'дорожке': 'беговая дорожка',
  'пресс': 'скручивания',
  'качалка': 'жим',
  'штанга': 'штангой',
  'гантели': 'гантелями',
  'берпи': 'бёрпи',
  'бурпи': 'бёрпи',
  'скакалка': 'скакалке',
  'груша': 'груше',
  'ролик': 'мфр'
};

// Формат: [Название, группа, режим('time'|'reps'|'weight'), MET, defVal (мин или повт), defSets, флаги(''|'d'|'s'|'ds')]
// d = можно указать дистанцию (км), s = можно добавить шаги в Замеры
const EXERCISE_DB = [
  // === ПРЕСС И КОР (ПЛАНКА, СКРУЧИВАНИЯ, ВАКУУМ) ===
  ['Планка классическая (на локтях)', 'core', 'time', 3.8, 1, 1, ''],
  ['Планка на прямых руках', 'core', 'time', 3.8, 1, 1, ''],
  ['Боковая планка', 'core', 'time', 3.8, 1, 1, ''],
  ['Динамическая планка (вверх-вниз)', 'core', 'time', 5.0, 1, 1, ''],
  ['Планка с подтягиванием колена (Скалолаз)', 'core', 'time', 7.5, 1, 1, ''],
  ['Скручивания на пресс (классические)', 'core', 'reps', 4.5, 20, 3, ''],
  ['Скручивания «Велосипед»', 'core', 'reps', 5.5, 20, 3, ''],
  ['Подъём ног лёжа на пресс', 'core', 'reps', 5.0, 15, 3, ''],
  ['Подъём ног в висе на турнике', 'core', 'reps', 6.5, 12, 3, ''],
  ['Подъём коленей в упоре / на брусьях', 'core', 'reps', 5.5, 15, 3, ''],
  ['Русский твист (повороты корпуса сидя)', 'core', 'reps', 5.2, 20, 3, ''],
  ['Складка «Книжка» на пресс', 'core', 'reps', 5.8, 15, 3, ''],
  ['Упражнение «Ножницы» лёжа', 'core', 'time', 4.5, 1, 1, ''],
  ['Упражнение «Мёртвый жук» (Dead Bug)', 'core', 'reps', 3.8, 16, 3, ''],
  ['Вакуум живота', 'core', 'time', 2.0, 3, 1, ''],
  ['Ролик для пресса (колесо)', 'core', 'reps', 6.5, 12, 3, ''],
  ['Молитва (скручивания в верхнем блоке)', 'core', 'weight', 5.0, 15, 3, ''],
  ['Удержание уголка (L-sit)', 'core', 'time', 4.5, 1, 1, ''],
  ['Лодочка (гиперэкстензия на полу)', 'core', 'reps', 4.0, 15, 3, ''],

  // === ДОМ / СВОЙ ВЕС / ВОРКАУТ ===
  ['Отжимания от пола классические', 'chest', 'reps', 8.0, 15, 3, ''],
  ['Отжимания широким хватом', 'chest', 'reps', 8.0, 15, 3, ''],
  ['Отжимания алмазные (узким хватом)', 'arms', 'reps', 8.2, 12, 3, ''],
  ['Отжимания с колен (облегчённые)', 'chest', 'reps', 5.5, 15, 3, ''],
  ['Отжимания с ногами на возвышенности', 'chest', 'reps', 8.5, 12, 3, ''],
  ['Отжимания от скамьи / дивана (обратные на трицепс)', 'arms', 'reps', 6.0, 15, 3, ''],
  ['Отжимания на брусьях', 'chest', 'reps', 8.5, 12, 3, ''],
  ['Отжимания на брусьях с доп. весом', 'chest', 'weight', 8.8, 10, 3, ''],
  ['Подтягивания на турнике (прямой хват)', 'back', 'reps', 8.0, 10, 3, ''],
  ['Подтягивания обратным хватом (на бицепс)', 'arms', 'reps', 8.0, 10, 3, ''],
  ['Подтягивания широким хватом', 'back', 'reps', 8.2, 8, 3, ''],
  ['Подтягивания с резиной / в гравитроне', 'back', 'reps', 6.0, 12, 3, ''],
  ['Подтягивания с доп. весом', 'back', 'weight', 8.8, 8, 3, ''],
  ['Австралийские подтягивания (горизонтальные)', 'back', 'reps', 6.0, 12, 3, ''],
  ['Выход силой на турнике', 'fullbody', 'reps', 9.0, 5, 3, ''],
  ['Вис на турнике (на хват и спину)', 'back', 'time', 2.8, 1, 1, ''],
  ['Приседания без веса (воздушные)', 'legs', 'reps', 5.5, 20, 3, ''],
  ['Приседания с выпрыгиванием', 'legs', 'reps', 8.5, 15, 3, ''],
  ['Приседания Плие / Сумо без веса', 'legs', 'reps', 5.5, 20, 3, ''],
  ['Приседания «Пистолетик» (на одной ноге)', 'legs', 'reps', 7.5, 8, 3, ''],
  ['Упражнение «Стульчик» у стены', 'legs', 'time', 4.2, 1, 1, ''],
  ['Выпады вперёд / назад без веса', 'legs', 'reps', 5.8, 16, 3, ''],
  ['Болгарские выпады (свой вес)', 'legs', 'reps', 6.5, 12, 3, ''],
  ['Ягодичный мостик на полу', 'legs', 'reps', 4.5, 20, 3, ''],
  ['Бёрпи (Burpees)', 'fullbody', 'reps', 9.5, 12, 3, ''],
  ['Бёрпи на время (круговая)', 'fullbody', 'time', 9.5, 5, 1, ''],
  ['Джампинг Джек (прыжки ноги врозь)', 'cardio', 'time', 8.0, 3, 1, 's'],
  ['Бег на месте с высоким подниманием коленей', 'cardio', 'time', 8.0, 3, 1, 's'],
  ['Утренняя зарядка / Суставная разминка', 'mobility', 'time', 3.0, 10, 1, ''],
  ['Домашняя круговая тренировка (HIIT)', 'fullbody', 'time', 8.5, 20, 1, ''],
  ['Табата (интенсивная интервальная)', 'fullbody', 'time', 9.5, 12, 1, ''],

  // === КАРДИО И ЦИКЛИЧЕСКИЕ ===
  ['Ходьба спокойная прогулочная', 'cardio', 'time', 3.5, 30, 1, 'ds'],
  ['Ходьба быстрая спортивная', 'cardio', 'time', 4.8, 30, 1, 'ds'],
  ['Ходьба в горку на беговой дорожке', 'cardio', 'time', 6.5, 25, 1, 'ds'],
  ['Скандинавская ходьба с палками', 'cardio', 'time', 5.2, 40, 1, 'ds'],
  ['Поход / Хайкинг по пересечённой местности', 'cardio', 'time', 6.0, 60, 1, 'ds'],
  ['Подъём по лестнице / Степпер', 'cardio', 'time', 8.0, 15, 1, 's'],
  ['Бег трусцой лёгкий (7–8 км/ч)', 'cardio', 'time', 7.5, 30, 1, 'ds'],
  ['Бег средний темп (9–10 км/ч)', 'cardio', 'time', 9.8, 30, 1, 'ds'],
  ['Бег быстрый темп (11–13 км/ч)', 'cardio', 'time', 11.8, 25, 1, 'ds'],
  ['Бег на беговой дорожке', 'cardio', 'time', 9.0, 25, 1, 'ds'],
  ['Интервальный бег / Спринты', 'cardio', 'time', 11.5, 20, 1, 'ds'],
  ['Прыжки на скакалке (средний темп)', 'cardio', 'time', 10.5, 10, 1, 's'],
  ['Прыжки на скакалке (интенсивные)', 'cardio', 'time', 12.0, 10, 1, 's'],
  ['Велотренажёр (средняя нагрузка)', 'cardio', 'time', 6.8, 30, 1, 'd'],
  ['Велотренажёр (высокая нагрузка / Сайклинг)', 'cardio', 'time', 9.5, 35, 1, 'd'],
  ['Велосипед на улице (прогулочный)', 'cardio', 'time', 6.0, 45, 1, 'd'],
  ['Велосипед на улице (спортивный / быстрый)', 'cardio', 'time', 9.0, 45, 1, 'd'],
  ['Эллиптический тренажёр (Эллипс / Орбитрек)', 'cardio', 'time', 6.5, 30, 1, 's'],
  ['Гребной тренажёр (Concept2)', 'cardio', 'time', 7.8, 20, 1, 'd'],
  ['Плавание в бассейне спокойное (брасс)', 'cardio', 'time', 6.0, 40, 1, 'd'],
  ['Плавание кролем интенсивное', 'cardio', 'time', 9.5, 35, 1, 'd'],
  ['Аквааэробика', 'cardio', 'time', 5.5, 45, 1, ''],
  ['Лыжи беговые (зимой)', 'cardio', 'time', 8.5, 45, 1, 'd'],
  ['Горные лыжи / Сноуборд', 'cardio', 'time', 6.0, 60, 1, ''],
  ['Катание на коньках / Роликах', 'cardio', 'time', 6.5, 45, 1, 'd'],

  // === ИГРОВЫЕ ВИДЫ И ЕДИНОБОРСТВА ===
  ['Футбол / Мини-футбол', 'cardio', 'time', 8.5, 60, 1, 's'],
  ['Баскетбол / Стритбол', 'cardio', 'time', 7.5, 50, 1, 's'],
  ['Волейбол', 'cardio', 'time', 4.5, 60, 1, ''],
  ['Большой теннис / Падел', 'cardio', 'time', 7.2, 60, 1, ''],
  ['Настольный теннис (Пинг-понг)', 'cardio', 'time', 4.0, 45, 1, ''],
  ['Бадминтон', 'cardio', 'time', 5.5, 45, 1, ''],
  ['Хоккей на льду', 'cardio', 'time', 8.5, 60, 1, ''],
  ['Бокс (работа на груше / лапах)', 'fullbody', 'time', 8.5, 30, 1, ''],
  ['Бокс / Кикбоксинг (полноценная тренировка)', 'fullbody', 'time', 9.2, 60, 1, ''],
  ['Бой с тенью', 'cardio', 'time', 6.5, 15, 1, ''],
  ['Борьба / Самбо / Дзюдо / BJJ / ММА', 'fullbody', 'time', 9.5, 60, 1, ''],
  ['Скалолазание / Боулдеринг', 'fullbody', 'time', 7.5, 60, 1, ''],
  ['Кроссфит (WOD тренировка)', 'fullbody', 'time', 9.8, 45, 1, ''],
  ['Танцы активные / Зумба', 'cardio', 'time', 6.5, 45, 1, 's'],

  // === ЗАЛ: ГРУДЬ ===
  ['Жим штанги лёжа (горизонтальный)', 'chest', 'weight', 6.0, 10, 4, ''],
  ['Жим штанги на наклонной скамье', 'chest', 'weight', 6.0, 10, 4, ''],
  ['Жим гантелей лёжа', 'chest', 'weight', 6.0, 10, 4, ''],
  ['Жим гантелей на наклонной скамье', 'chest', 'weight', 6.0, 10, 4, ''],
  ['Жим в тренажёре Хаммер / Смит на грудь', 'chest', 'weight', 5.5, 12, 3, ''],
  ['Сведение рук в тренажёре «Бабочка» (Пек-дек)', 'chest', 'weight', 4.8, 12, 3, ''],
  ['Разводка гантелей лёжа', 'chest', 'weight', 4.8, 12, 3, ''],
  ['Сведение рук в кроссовере (на грудь)', 'chest', 'weight', 5.0, 12, 3, ''],
  ['Пуловер с гантелью лёжа', 'chest', 'weight', 4.8, 12, 3, ''],

  // === ЗАЛ: СПИНА ===
  ['Становая тяга со штангой (классика / сумо)', 'back', 'weight', 7.0, 8, 4, ''],
  ['Тяга верхнего блока к груди (широкий / узкий хват)', 'back', 'weight', 5.5, 12, 4, ''],
  ['Тяга горизонтального блока к поясу (нижний блок)', 'back', 'weight', 5.5, 12, 4, ''],
  ['Тяга штанги в наклоне', 'back', 'weight', 6.2, 10, 4, ''],
  ['Тяга гантели одной рукой в наклоне', 'back', 'weight', 5.8, 12, 3, ''],
  ['Тяга Т-грифа / в рычажном тренажёре Хаммер', 'back', 'weight', 6.0, 10, 3, ''],
  ['Пуловер в верхнем блоке стоя (прямыми руками)', 'back', 'weight', 4.8, 15, 3, ''],
  ['Гиперэкстензия (спина / поясница)', 'back', 'reps', 4.5, 15, 3, ''],
  ['Гиперэкстензия с блином / весом', 'back', 'weight', 5.2, 12, 3, ''],
  ['Шраги с гантелями / штангой (трапеции)', 'back', 'weight', 4.5, 15, 3, ''],

  // === ЗАЛ: НОГИ И ЯГОДИЦЫ ===
  ['Приседания со штангой на плечах', 'legs', 'weight', 7.0, 10, 4, ''],
  ['Фронтальные приседания со штангой', 'legs', 'weight', 7.0, 8, 4, ''],
  ['Гоблет-приседания с гантелью / гирей', 'legs', 'weight', 6.2, 12, 3, ''],
  ['Жим ногами в тренажёре (платформа)', 'legs', 'weight', 6.2, 12, 4, ''],
  ['Гакк-приседания в тренажёре', 'legs', 'weight', 6.5, 12, 4, ''],
  ['Румынская тяга со штангой / гантелями', 'legs', 'weight', 6.5, 10, 4, ''],
  ['Ягодичный мост со штангой (Hip Thrust)', 'legs', 'weight', 6.2, 12, 4, ''],
  ['Болгарские выпады с гантелями', 'legs', 'weight', 6.8, 10, 3, ''],
  ['Выпады с гантелями / штангой', 'legs', 'weight', 6.5, 12, 3, ''],
  ['Разгибание ног сидя в тренажёре (квадрицепс)', 'legs', 'weight', 4.8, 15, 3, ''],
  ['Сгибание ног лёжа / сидя (бицепс бедра)', 'legs', 'weight', 4.8, 15, 3, ''],
  ['Отведение / Сведение ног в тренажёре', 'legs', 'weight', 4.2, 15, 3, ''],
  ['Подъём на носки стоя / сидя (икры)', 'legs', 'weight', 4.2, 18, 4, ''],
  ['Зашагивания на тумбу с гантелями', 'legs', 'weight', 6.5, 12, 3, ''],

  // === ЗАЛ: ПЛЕЧИ ===
  ['Армейский жим штанги стоя / сидя', 'shoulders', 'weight', 6.0, 10, 4, ''],
  ['Жим гантелей сидя на плечи', 'shoulders', 'weight', 5.8, 10, 4, ''],
  ['Жим Арнольда с гантелями', 'shoulders', 'weight', 5.8, 10, 3, ''],
  ['Махи гантелями в стороны (средняя дельта)', 'shoulders', 'weight', 4.8, 15, 4, ''],
  ['Махи в кроссовере в стороны (нижний блок)', 'shoulders', 'weight', 4.8, 15, 3, ''],
  ['Махи гантелями перед собой', 'shoulders', 'weight', 4.5, 12, 3, ''],
  ['Обратная «Бабочка» / Махи в наклоне (задняя дельта)', 'shoulders', 'weight', 4.6, 15, 3, ''],
  ['Тяга каната к лицу (Face Pull)', 'shoulders', 'weight', 4.6, 15, 3, ''],
  ['Протяжка штанги / гантелей к подбородку', 'shoulders', 'weight', 5.2, 12, 3, ''],

  // === ЗАЛ: РУКИ (БИЦЕПС, ТРИЦЕПС, ПРЕДПЛЕЧЬЯ) ===
  ['Подъём штанги / EZ-грифа на бицепс стоя', 'arms', 'weight', 4.8, 12, 3, ''],
  ['Подъём гантелей на бицепс (с супинацией)', 'arms', 'weight', 4.8, 12, 3, ''],
  ['«Молотки» с гантелями (бицепс и предплечья)', 'arms', 'weight', 4.8, 12, 3, ''],
  ['Сгибания на бицепс на скамье Скотта', 'arms', 'weight', 4.6, 12, 3, ''],
  ['Сгибания на бицепс в нижнем блоке', 'arms', 'weight', 4.6, 12, 3, ''],
  ['Разгибание рук на трицепс в верхнем блоке (канат / рукоять)', 'arms', 'weight', 4.8, 12, 3, ''],
  ['Французский жим лёжа (EZ-гриф / гантели)', 'arms', 'weight', 5.0, 12, 3, ''],
  ['Жим штанги узким хватом (на трицепс)', 'arms', 'weight', 5.8, 10, 3, ''],
  ['Разгибание руки с гантелью из-за головы', 'arms', 'weight', 4.5, 12, 3, ''],
  ['Сгибание кистей (предплечья / хват)', 'arms', 'weight', 3.5, 15, 3, ''],
  ['Эспандер кистевой', 'arms', 'reps', 2.5, 30, 3, ''],

  // === ГИРИ И ФУНКЦИОНАЛ ===
  ['Махи гирей двумя руками (Kettlebell Swing)', 'fullbody', 'weight', 8.5, 15, 4, ''],
  ['Рывок / Толчок гири', 'fullbody', 'weight', 9.0, 10, 3, ''],
  ['Турецкий подъём с гирей', 'fullbody', 'weight', 6.5, 6, 3, ''],
  ['Прогулка фермера (с гантелями / гирями)', 'fullbody', 'time', 6.5, 3, 1, ''],
  ['Канаты (Battle Ropes)', 'fullbody', 'time', 9.0, 5, 1, ''],
  ['Толкание / Тяга саней', 'fullbody', 'time', 8.5, 5, 1, ''],
  ['Запрыгивания на тумбу (Box Jumps)', 'legs', 'reps', 8.0, 12, 3, ''],
  ['Силовая тренировка в зале (общая запись по времени)', 'fullbody', 'time', 5.5, 60, 1, ''],

  // === РАСТЯЖКА, ЙОГА, ВОССТАНОВЛЕНИЕ ===
  ['Растяжка всего тела (Стретчинг)', 'mobility', 'time', 2.5, 15, 1, ''],
  ['Шпагат / Растяжка ног и тазобедренных', 'mobility', 'time', 2.5, 15, 1, ''],
  ['Растяжка спины и шеи (после компьютера)', 'mobility', 'time', 2.3, 10, 1, ''],
  ['Йога спокойная (Хатха / Инь)', 'mobility', 'time', 2.8, 30, 1, ''],
  ['Йога динамичная (Виньяса / Аштанга)', 'mobility', 'time', 4.5, 45, 1, ''],
  ['Пилатес', 'mobility', 'time', 3.5, 45, 1, ''],
  ['МФР — раскатка на массажном ролике', 'mobility', 'time', 2.2, 15, 1, ''],
  ['Дыхательная гимнастика / Медитация движения', 'mobility', 'time', 1.8, 10, 1, ''],
  ['ЛФК / Упражнения для осанки', 'mobility', 'time', 3.0, 20, 1, '']
];

function normSportText(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/['’`]/g, '')
    .replace(/[«»"():;!?/\\—–-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stemSportWord(w) {
  if (!w || w.length < 4 || !/[а-я]/.test(w)) return w;
  const stripped = w.replace(/(иями|ями|ами|ого|его|ому|ему|ыми|ими|иях|иям|ах|ях|ов|ев|ей|ой|ий|ый|ая|яя|ое|ее|ие|ые|ую|юю|ом|ем|им|ым|ию|ью|ия|ья|ии|ам|ям|а|я|у|ю|ы|и|е|о|ь)$/, '');
  return stripped.length >= 3 ? stripped : w;
}

function getUserWeightKg() {
  const lastWeightEntry = (state.metrics || []).find(m => String(m.name || '').toLowerCase() === 'вес');
  const w = lastWeightEntry ? parseFloat(lastWeightEntry.value) : parseFloat(state.settings && state.settings.weight);
  return (w && w >= 25 && w <= 300) ? w : 70;
}

function updateFloatingSportBtn() {
  const wrap = document.getElementById('fab-sport-wrap');
  if (!wrap) return;
  wrap.classList.toggle('visible', currentTab === 'spheres' && activeSphere === 'sport');
}

/* --- Расчёт калорий по MET, длительности, тоннажа и шагов --- */
function calcExerciseMetrics(ex, params) {
  const userWeight = getUserWeightKg();
  const mode = ex.mode || 'time';
  const metBase = Number(ex.met) || 5.0;
  const intMult = params.intensity === 'light' ? 0.85 : (params.intensity === 'hard' ? 1.2 : 1.0);

  let durationMin = 0;
  let sets = 0;
  let reps = 0;
  let weightKg = 0;
  let tonnage = 0;
  let distKm = Number(params.distKm) || 0;
  let effectiveMet = metBase * intMult;

  if (mode === 'time') {
    durationMin = Math.max(0, Number(params.minutes) || 0);
  } else if (mode === 'reps') {
    sets = Math.max(1, parseInt(params.sets, 10) || 1);
    reps = Math.max(1, parseInt(params.reps, 10) || 1);
    durationMin = Number(Math.max(0.8, (sets * reps * 3.5) / 60 + sets * 0.4).toFixed(1));
  } else {
    sets = Math.max(1, parseInt(params.sets, 10) || 1);
    reps = Math.max(1, parseInt(params.reps, 10) || 1);
    weightKg = Math.max(0, Number(params.weightKg) || 0);
    tonnage = Math.round(sets * reps * weightKg);
    durationMin = Number(Math.max(1.5, (sets * reps * 4.2) / 60 + sets * 0.7).toFixed(1));
    if (weightKg > 0) {
      effectiveMet = effectiveMet * (1 + Math.min(0.35, weightKg / (userWeight * 3)));
    }
  }

  const rawKcal = (effectiveMet * 3.5 * userWeight / 200) * durationMin;
  const kcal = durationMin > 0 ? Math.max(1, Math.round(rawKcal)) : 0;

  let estSteps = 0;
  if (ex.hasSteps && durationMin > 0) {
    const low = normSportText(ex.name);
    if (distKm > 0 && (low.includes('бег') || low.includes('ходьб') || low.includes('поход'))) {
      estSteps = Math.round(distKm * (low.includes('бег') ? 1150 : 1350));
    } else if (low.includes('бег')) {
      estSteps = Math.round(durationMin * 155);
    } else if (low.includes('скакалк') || low.includes('джампинг')) {
      estSteps = Math.round(durationMin * 120);
    } else {
      estSteps = Math.round(durationMin * 105);
    }
  }

  let paceLabel = '';
  if (distKm > 0 && durationMin > 0) {
    const paceDec = durationMin / distKm;
    const pMin = Math.floor(paceDec);
    const pSec = Math.round((paceDec - pMin) * 60);
    paceLabel = `${pMin}:${String(pSec === 60 ? 0 : pSec).padStart(2, '0')} мин/км`;
  }

  return { kcal, durationMin, sets, reps, weightKg, tonnage, distKm, estSteps, paceLabel, userWeight };
}

function getExerciseBestRecord(exName, mode) {
  const key = normSportText(exName);
  const logs = (state.workouts || []).filter(w => normSportText(w.name) === key);
  if (!logs.length) return 0;
  if (mode === 'weight') return Math.max(...logs.map(w => Number(w.weightKg || 0)));
  if (mode === 'reps') return Math.max(...logs.map(w => Number(w.reps || 0)));
  return Math.max(...logs.map(w => Number(w.durationMin || 0)));
}

/* --- Сводки для Главного экрана, Питания и Анализа --- */
function getDaySportSummary(dateKey) {
  const list = (state.workouts || []).filter(w => w.date === dateKey);
  const groups = new Set();
  const res = list.reduce((acc, w) => {
    acc.kcal += Number(w.kcal || 0);
    acc.minutes += Number(w.durationMin || 0);
    acc.tonnage += Number(w.tonnage || 0);
    acc.count += 1;
    if (w.group) groups.add(w.group);
    return acc;
  }, { kcal: 0, minutes: 0, tonnage: 0, count: 0 });
  res.kcal = Math.round(res.kcal);
  res.minutes = Number(res.minutes.toFixed(1));
  res.groups = Array.from(groups);
  return res;
}

function getWeekSportSummary() {
  const last7 = getLastNDays(7);
  const logs = (state.workouts || []).filter(w => last7.includes(w.date));
  const activeDaysSet = new Set(logs.map(w => w.date));
  const groupsMap = {};
  let totalKcal = 0;
  let totalMin = 0;
  let totalTonnage = 0;

  logs.forEach(w => {
    totalKcal += Number(w.kcal || 0);
    totalMin += Number(w.durationMin || 0);
    totalTonnage += Number(w.tonnage || 0);
    const g = w.group || 'fullbody';
    groupsMap[g] = (groupsMap[g] || 0) + 1;
  });

  return {
    activeDays: activeDaysSet.size,
    activeDaysSet,
    last7,
    count: logs.length,
    totalKcal: Math.round(totalKcal),
    totalMin: Math.round(totalMin),
    totalTonnage: Math.round(totalTonnage),
    groupsMap
  };
}

/* --- Каталог и поиск упражнений --- */
function getLocalExerciseCatalog() {
  const cLen = Array.isArray(state.customExercises) ? state.customExercises.length : 0;
  const sig = cLen + ':' + EXERCISE_DB.length;
  if (spSearchCache && spSearchCacheSig === sig) return spSearchCache;

  const custom = (state.customExercises || []).map(ce => {
    const raw = normSportText(ce.name);
    const words = raw.split(' ').filter(Boolean);
    const stems = words.map(stemSportWord);
    return {
      name: ce.name,
      group: ce.group || 'fullbody',
      mode: ce.mode || 'time',
      met: Number(ce.met) || 5.5,
      defVal: Number(ce.defVal) || 15,
      defSets: Number(ce.defSets) || 1,
      hasDist: !!ce.hasDist,
      hasSteps: !!ce.hasSteps,
      source: 'mine',
      _raw: raw,
      _blob: raw + ' ' + stems.join(' ') + ' ' + normSportText(SPORT_GROUP_MAP[ce.group] || '')
    };
  });

  const builtin = EXERCISE_DB.map(row => {
    const raw = normSportText(row[0]);
    const words = raw.split(' ').filter(Boolean);
    const stems = words.map(stemSportWord);
    const flags = row[6] || '';
    return {
      name: row[0],
      group: row[1],
      mode: row[2],
      met: row[3],
      defVal: row[4],
      defSets: row[5],
      hasDist: flags.includes('d'),
      hasSteps: flags.includes('s'),
      source: 'base',
      _raw: raw,
      _blob: raw + ' ' + stems.join(' ') + ' ' + normSportText(SPORT_GROUP_MAP[row[1]] || '')
    };
  });

  spSearchCache = custom.concat(builtin);
  spSearchCacheSig = sig;
  return spSearchCache;
}

function setSpGroupFilter(groupId) {
  spGroupFilter = groupId;
  renderSportGroupChips();
  runExerciseSearch();
}

function renderSportGroupChips() {
  const box = document.getElementById('spm-group-filter');
  if (!box) return;
  box.innerHTML = SPORT_GROUPS.map(g =>
    `<button type="button" class="chip ${spGroupFilter === g.id ? 'active' : ''}" onclick="setSpGroupFilter('${g.id}')">${esc(g.label)}</button>`
  ).join('');
}

function runExerciseSearch() {
  const inp = document.getElementById('spm-search-input');
  const rawQ = String(inp ? inp.value : '').trim();
  const q = normSportText(rawQ);
  const all = getLocalExerciseCatalog();

  const filteredByGroup = spGroupFilter === 'all' ? all : all.filter(x => x.group === spGroupFilter);

  if (!q) {
    spSearchResults = filteredByGroup.slice(0, 30);
  } else {
    const words = q.split(/\s+/).filter(Boolean);
    const starts = [];
    const others = [];

    for (let i = 0; i < filteredByGroup.length; i++) {
      const ex = filteredByGroup[i];
      let ok = true;
      let startsFirst = false;

      for (let j = 0; j < words.length; j++) {
        const w = words[j];
        const st = stemSportWord(w);
        const alias = SPORT_ALIASES[w] || SPORT_ALIASES[st] || '';
        const matched = ex._blob.includes(w) || ex._blob.includes(st) || (alias && ex._blob.includes(alias));
        if (!matched) { ok = false; break; }
        if (j === 0 && (ex._raw.startsWith(w) || ex._raw.startsWith(st))) startsFirst = true;
      }

      if (ok) {
        if (startsFirst) starts.push(ex);
        else others.push(ex);
      }
    }
    spSearchResults = starts.concat(others).slice(0, 35);
  }

  renderExerciseSearchResults();
}

function renderExerciseSearchResults() {
  const box = document.getElementById('spm-search-results');
  if (!box) return;

  if (!spSearchResults.length) {
    box.innerHTML = `<div class="empty" style="padding:14px 0">Не найдено. Нажмите «Своё» сверху, чтобы добавить своё упражнение.</div>`;
    return;
  }

  const userW = getUserWeightKg();
  box.innerHTML = spSearchResults.map((ex, idx) => {
    const modeLbl = ex.mode === 'weight' ? 'вес × повт.' : (ex.mode === 'reps' ? 'подходы × повт.' : 'на время');
    const kcalPer10 = Math.round((ex.met * 3.5 * userW / 200) * 10);
    return `
      <div class="food-res-row" onclick="selectExerciseFromList('search', ${idx})">
        <div class="item-main">
          <div class="item-title" style="font-size:14px">${esc(ex.name)} ${ex.source === 'mine' ? '<span class="food-src-pill mine">моё</span>' : ''}</div>
          <div class="item-sub">${esc(SPORT_GROUP_MAP[ex.group] || 'Спорт')} • ${modeLbl}</div>
        </div>
        <div style="text-align:right;flex-shrink:0">
          <div style="font-size:12px;font-weight:700;color:var(--mint)">~${kcalPer10} ккал</div>
          <div class="item-sub" style="margin-top:0">за 10 мин</div>
        </div>
      </div>
    `;
  }).join('');
}

/* --- Топ-10 и Недавние упражнения --- */
function workoutToExerciseObj(entry, catalogMap) {
  const found = catalogMap.get(normSportText(entry.name));
  return {
    name: found ? found.name : entry.name,
    group: entry.group || (found ? found.group : 'fullbody'),
    mode: entry.mode || (found ? found.mode : 'time'),
    met: found ? found.met : (Number(entry.met) || 5.5),
    defVal: entry.mode === 'time' ? (Number(entry.durationMin) || 10) : (Number(entry.reps) || 12),
    defSets: Number(entry.sets) || 3,
    defWeight: Number(entry.weightKg) || 0,
    defDist: Number(entry.distKm) || 0,
    hasDist: found ? found.hasDist : !!(entry.distKm > 0),
    hasSteps: found ? found.hasSteps : false,
    lastDate: entry.date,
    lastKcal: Math.round(entry.kcal || 0),
    lastDesc: formatWorkoutSubline(entry)
  };
}

function buildExerciseLookupMap() {
  const map = new Map();
  const all = getLocalExerciseCatalog();
  for (let i = 0; i < all.length; i++) {
    const k = normSportText(all[i].name);
    if (!map.has(k)) map.set(k, all[i]);
  }
  return map;
}

function renderTopExercisesTab() {
  const box = document.getElementById('spm-top-list');
  if (!box) return;
  const hist = Array.isArray(state.workouts) ? state.workouts : [];
  const catMap = buildExerciseLookupMap();
  const stats = new Map();

  hist.forEach((w, idx) => {
    const key = normSportText(w.name);
    if (!key) return;
    if (!stats.has(key)) {
      stats.set(key, { count: 1, firstIdx: idx, item: workoutToExerciseObj(w, catMap) });
    } else {
      stats.get(key).count += 1;
    }
  });

  spTopList = Array.from(stats.values())
    .sort((a, b) => (b.count - a.count) || (a.firstIdx - b.firstIdx))
    .slice(0, 10)
    .map(s => Object.assign({}, s.item, { uses: s.count }));

  if (!spTopList.length) {
    box.innerHTML = `<div class="empty">Пока пусто. После первых записей здесь соберётся ваш Топ-10 упражнений для повтора в 1 нажатие.</div>`;
    return;
  }

  box.innerHTML = spTopList.map((ex, idx) => `
    <div class="food-res-row" onclick="selectExerciseFromList('top', ${idx})">
      <div class="item-main">
        <div class="item-title" style="font-size:14px">
          <span style="color:var(--mint);font-weight:800;margin-right:4px">${idx + 1}.</span>${esc(ex.name)}
          <span class="food-src-pill mine">${ex.uses}×</span>
        </div>
        <div class="item-sub">${esc(ex.lastDesc)}</div>
      </div>
      <button type="button" class="mx-add" style="flex-shrink:0;background:var(--mint-glow);color:var(--mint);border-color:transparent" onclick="event.stopPropagation(); quickRepeatExercise('top', ${idx})" title="Повторить">+</button>
    </div>
  `).join('');
}

function renderRecentExercisesTab() {
  const box = document.getElementById('spm-recent-list');
  if (!box) return;
  const hist = Array.isArray(state.workouts) ? state.workouts : [];
  const catMap = buildExerciseLookupMap();
  const seen = new Set();
  const list = [];

  for (let i = 0; i < hist.length; i++) {
    const w = hist[i];
    const key = normSportText(w.name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    list.push(workoutToExerciseObj(w, catMap));
    if (list.length >= 25) break;
  }

  spRecentList = list;
  if (!spRecentList.length) {
    box.innerHTML = `<div class="empty">Здесь появятся ваши последние упражнения для быстрого повтора.</div>`;
    return;
  }

  const today = todayStr();
  box.innerHTML = spRecentList.map((ex, idx) => `
    <div class="food-res-row" onclick="selectExerciseFromList('recent', ${idx})">
      <div class="item-main">
        <div class="item-title" style="font-size:14px">${esc(ex.name)}</div>
        <div class="item-sub">${esc(ex.lastDesc)} • ${esc(ex.lastDate === today ? 'сегодня' : prettyDate(ex.lastDate))}</div>
      </div>
      <button type="button" class="mx-add" style="flex-shrink:0;background:var(--mint-glow);color:var(--mint);border-color:transparent" onclick="event.stopPropagation(); quickRepeatExercise('recent', ${idx})" title="Повторить">+</button>
    </div>
  `).join('');
}

function getExerciseFromList(listType, idx) {
  if (listType === 'top') return spTopList[idx] || null;
  if (listType === 'recent') return spRecentList[idx] || null;
  return spSearchResults[idx] || null;
}

function quickRepeatExercise(listType, idx) {
  const ex = getExerciseFromList(listType, idx);
  if (!ex) return;
  const date = document.getElementById('spm-date').value || selectedDate || todayStr();
  const calc = calcExerciseMetrics(ex, {
    minutes: ex.mode === 'time' ? ex.defVal : 0,
    sets: ex.defSets || 3,
    reps: ex.defVal || 12,
    weightKg: ex.defWeight || 0,
    distKm: ex.defDist || 0,
    intensity: 'medium'
  });

  if (!Array.isArray(state.workouts)) state.workouts = [];
  state.workouts.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    date,
    name: ex.name,
    group: ex.group,
    mode: ex.mode,
    met: ex.met,
    durationMin: calc.durationMin,
    sets: calc.sets,
    reps: calc.reps,
    weightKg: calc.weightKg,
    tonnage: calc.tonnage,
    distKm: calc.distKm,
    kcal: calc.kcal,
    intensity: 'medium',
    isPr: false,
    note: ''
  });

  closeSportModal();
  haptic('success');
  saveAndRender();
  showToast(`+${ex.name} (−${calc.kcal} ккал)`);
}

/* --- Секундомер и Таймер отдыха --- */
function formatClockSec(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return String(m).padStart(2, '0') + ':' + String(rem).padStart(2, '0');
}

function updateStopwatchUI() {
  const disp = document.getElementById('sp-sw-display');
  const btn = document.getElementById('sp-sw-toggle');
  if (disp) disp.textContent = formatClockSec(spSwSeconds);
  if (btn) btn.textContent = spSwRunning ? 'Пауза' : (spSwSeconds > 0 ? 'Продолжить' : 'Старт');
}

function toggleSportStopwatch() {
  if (spSwRunning) {
    spSwRunning = false;
    if (spSwTimer) { clearInterval(spSwTimer); spSwTimer = null; }
  } else {
    spSwRunning = true;
    spSwTimer = setInterval(() => {
      spSwSeconds += 1;
      updateStopwatchUI();
    }, 1000);
  }
  haptic('light');
  updateStopwatchUI();
}

function resetSportStopwatch() {
  spSwRunning = false;
  if (spSwTimer) { clearInterval(spSwTimer); spSwTimer = null; }
  spSwSeconds = 0;
  updateStopwatchUI();
}

function applyStopwatchToInput() {
  if (spSwSeconds <= 0) {
    showToast('Сначала запустите секундомер');
    return;
  }
  if (spSwRunning) toggleSportStopwatch();
  const mins = Math.max(0.1, Number((spSwSeconds / 60).toFixed(2)));
  const inp = document.getElementById('spe-minutes');
  if (inp) inp.value = mins;
  updateSportEntryPreview();
  showToast(`Подставлено: ${formatClockSec(spSwSeconds)}`);
}

function startRestTimer(seconds) {
  if (spRestTimer) { clearInterval(spRestTimer); spRestTimer = null; }
  spRestLeft = parseInt(seconds, 10) || 60;
  renderRestTimerUI();
  haptic('light');
  spRestTimer = setInterval(() => {
    spRestLeft -= 1;
    if (spRestLeft <= 0) {
      clearInterval(spRestTimer);
      spRestTimer = null;
      spRestLeft = 0;
      haptic('success');
      showToast('⏱ Отдых окончен — к следующему подходу!');
    }
    renderRestTimerUI();
  }, 1000);
}

function stopRestTimer() {
  if (spRestTimer) { clearInterval(spRestTimer); spRestTimer = null; }
  spRestLeft = 0;
  renderRestTimerUI();
}

function renderRestTimerUI() {
  const el = document.getElementById('sp-rest-display');
  const stopBtn = document.getElementById('sp-rest-stop');
  if (el) {
    el.textContent = spRestLeft > 0 ? ('Отдых: ' + formatClockSec(spRestLeft)) : 'Таймер отдыха';
    el.style.color = spRestLeft > 0 ? 'var(--amber)' : 'var(--muted)';
  }
  if (stopBtn) stopBtn.style.display = spRestLeft > 0 ? 'inline-block' : 'none';
}

/* --- Выбор упражнения и экран параметров --- */
function selectExerciseFromList(listType, idx) {
  const ex = getExerciseFromList(listType, idx);
  if (!ex) return;
  spSelectedExercise = ex;
  spIntensity = 'medium';
  resetSportStopwatch();

  ['search', 'top', 'recent', 'manual'].forEach(t => {
    const p = document.getElementById('spm-tab-' + t);
    if (p) p.style.display = 'none';
  });
  document.getElementById('spm-entry-stage').style.display = 'block';

  document.getElementById('spe-name').textContent = ex.name;
  const best = getExerciseBestRecord(ex.name, ex.mode);
  let bestTxt = '';
  if (best > 0) {
    if (ex.mode === 'weight') bestTxt = ` • Ваш рекорд: ${best} кг`;
    else if (ex.mode === 'reps') bestTxt = ` • Ваш рекорд: ${best} повт.`;
    else bestTxt = ` • Лучшее время: ${best} мин`;
  }
  document.getElementById('spe-meta').textContent = `${SPORT_GROUP_MAP[ex.group] || 'Спорт'} • MET ${ex.met}${bestTxt}`;

  const timeWrap = document.getElementById('spe-time-wrap');
  const repsWrap = document.getElementById('spe-reps-wrap');
  const weightWrap = document.getElementById('spe-weight-wrap');
  const distWrap = document.getElementById('spe-dist-wrap');

  timeWrap.style.display = ex.mode === 'time' ? 'block' : 'none';
  repsWrap.style.display = (ex.mode === 'reps' || ex.mode === 'weight') ? 'block' : 'none';
  weightWrap.style.display = ex.mode === 'weight' ? 'block' : 'none';
  distWrap.style.display = ex.hasDist ? 'block' : 'none';

  if (ex.mode === 'time') {
    document.getElementById('spe-minutes').value = ex.defVal || 10;
    document.getElementById('spe-dist').value = ex.defDist || '';
    const isShort = (ex.defVal || 10) <= 5;
    const presets = isShort
      ? [
          { lbl: '30 сек', v: 0.5 },
          { lbl: '1 мин', v: 1 },
          { lbl: '1.5 мин', v: 1.5 },
          { lbl: '2 мин', v: 2 },
          { lbl: '3 мин', v: 3 },
          { lbl: '5 мин', v: 5 }
        ]
      : [
          { lbl: '10 мин', v: 10 },
          { lbl: '20 мин', v: 20 },
          { lbl: '30 мин', v: 30 },
          { lbl: '45 мин', v: 45 },
          { lbl: '60 мин', v: 60 }
        ];
    document.getElementById('spe-quick-mins').innerHTML = presets.map(p =>
      `<button type="button" class="qdate-btn" onclick="setSpeMinutes(${p.v})">${p.lbl}</button>`
    ).join('');
  } else {
    document.getElementById('spe-sets').value = ex.defSets || 3;
    document.getElementById('spe-reps').value = ex.defVal || 12;
    const prevWeight = ex.defWeight || best || '';
    document.getElementById('spe-weight').value = ex.mode === 'weight' ? prevWeight : '';
  }

  document.getElementById('spe-note').value = '';
  setSpIntensity('medium');

  const stepsWrap = document.getElementById('spe-steps-sync-wrap');
  const stepsChk = document.getElementById('spe-steps-sync');
  if (stepsWrap && stepsChk) {
    stepsWrap.style.display = ex.hasSteps ? 'flex' : 'none';
    stepsChk.checked = !!ex.hasSteps;
  }

  updateSportEntryPreview();
}

function setSpeMinutes(val) {
  document.getElementById('spe-minutes').value = val;
  updateSportEntryPreview();
}

function setSpIntensity(level) {
  spIntensity = level;
  ['light', 'medium', 'hard'].forEach(l => {
    const b = document.getElementById('spi-' + l);
    if (b) b.classList.toggle('active', l === level);
  });
  updateSportEntryPreview();
}

function backToExerciseSearch() {
  spSelectedExercise = null;
  resetSportStopwatch();
  document.getElementById('spm-entry-stage').style.display = 'none';
  setSportModalTab(spModalTab);
}

function updateSportEntryPreview() {
  if (!spSelectedExercise) return;
  const calc = calcExerciseMetrics(spSelectedExercise, {
    minutes: document.getElementById('spe-minutes').value,
    sets: document.getElementById('spe-sets').value,
    reps: document.getElementById('spe-reps').value,
    weightKg: document.getElementById('spe-weight').value,
    distKm: document.getElementById('spe-dist').value,
    intensity: spIntensity
  });

  const best = getExerciseBestRecord(spSelectedExercise.name, spSelectedExercise.mode);
  let isNewPr = false;
  if (best > 0) {
    if (spSelectedExercise.mode === 'weight' && calc.weightKg > best) isNewPr = true;
    else if (spSelectedExercise.mode === 'reps' && calc.reps > best) isNewPr = true;
    else if (spSelectedExercise.mode === 'time' && (spSelectedExercise.defVal <= 5) && calc.durationMin > best) isNewPr = true;
  }

  const prEl = document.getElementById('spe-pr-badge');
  if (prEl) prEl.style.display = isNewPr ? 'inline-block' : 'none';

  const thirdLbl = spSelectedExercise.mode === 'weight'
    ? 'Тоннаж'
    : (calc.paceLabel ? 'Темп' : 'Вес тела');
  const thirdVal = spSelectedExercise.mode === 'weight'
    ? (calc.tonnage + ' кг')
    : (calc.paceLabel || (calc.userWeight + ' кг'));

  document.getElementById('spe-preview').innerHTML = `
    <div class="fin-kpis" style="padding-top:0;border-top:none">
      <div class="fk-box"><span>Потрачено</span><b style="color:var(--mint)">−${calc.kcal} ккал</b></div>
      <div class="fk-box"><span>Время</span><b>${calc.durationMin} мин</b></div>
      <div class="fk-box"><span>${esc(thirdLbl)}</span><b>${esc(thirdVal)}</b></div>
    </div>
  `;

  const stepsHint = document.getElementById('spe-steps-hint');
  if (stepsHint && spSelectedExercise.hasSteps) {
    stepsHint.textContent = `Около +${calc.estSteps.toLocaleString('ru-RU')} шагов уйдёт в «Замеры»`;
  }
}

function confirmAddSelectedExercise() {
  if (!spSelectedExercise) return;
  const date = document.getElementById('spm-date').value || selectedDate || todayStr();
  const note = document.getElementById('spe-note').value.trim();

  const calc = calcExerciseMetrics(spSelectedExercise, {
    minutes: document.getElementById('spe-minutes').value,
    sets: document.getElementById('spe-sets').value,
    reps: document.getElementById('spe-reps').value,
    weightKg: document.getElementById('spe-weight').value,
    distKm: document.getElementById('spe-dist').value,
    intensity: spIntensity
  });

  if (calc.durationMin <= 0) {
    showToast('Укажите время или количество подходов');
    return;
  }

  const best = getExerciseBestRecord(spSelectedExercise.name, spSelectedExercise.mode);
  let isPr = false;
  if (best > 0) {
    if (spSelectedExercise.mode === 'weight' && calc.weightKg > best) isPr = true;
    else if (spSelectedExercise.mode === 'reps' && calc.reps > best) isPr = true;
    else if (spSelectedExercise.mode === 'time' && (spSelectedExercise.defVal <= 5) && calc.durationMin > best) isPr = true;
  }

  if (!Array.isArray(state.workouts)) state.workouts = [];
  state.workouts.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    date,
    name: spSelectedExercise.name,
    group: spSelectedExercise.group,
    mode: spSelectedExercise.mode,
    met: spSelectedExercise.met,
    durationMin: calc.durationMin,
    sets: calc.sets,
    reps: calc.reps,
    weightKg: calc.weightKg,
    tonnage: calc.tonnage,
    distKm: calc.distKm,
    kcal: calc.kcal,
    intensity: spIntensity,
    isPr,
    note
  });

  const stepsChk = document.getElementById('spe-steps-sync');
  if (spSelectedExercise.hasSteps && stepsChk && stepsChk.checked && calc.estSteps > 0) {
    if (!Array.isArray(state.metrics)) state.metrics = [];
    state.metrics.unshift({
      id: Date.now() + Math.floor(Math.random() * 1000) + 11,
      date,
      name: 'Шаги',
      value: calc.estSteps,
      rawValue: calc.estSteps,
      unit: 'шаг',
      mode: 'daily_sum',
      note: spSelectedExercise.name,
      source: 'sport'
    });
  }

  closeSportModal();
  haptic('success');
  saveAndRender();
  showToast(isPr ? `🏆 Новый рекорд! ${spSelectedExercise.name} (−${calc.kcal} ккал)` : `Записано: −${calc.kcal} ккал`);
}

/* --- Ручной ввод своего упражнения --- */
function saveManualSport() {
  const name = document.getElementById('spmm-name').value.trim();
  const group = document.getElementById('spmm-group').value || 'fullbody';
  const minutes = parseFloat(document.getElementById('spmm-minutes').value) || 0;
  let kcal = parseFloat(document.getElementById('spmm-kcal').value);
  const note = document.getElementById('spmm-note').value.trim();
  const date = document.getElementById('spm-date').value || selectedDate || todayStr();
  const saveToDb = !!(document.getElementById('spmm-save-db') && document.getElementById('spmm-save-db').checked);

  if (!name || (minutes <= 0 && (isNaN(kcal) || kcal <= 0))) {
    showToast('Укажите название и длительность или калории');
    return;
  }

  const userW = getUserWeightKg();
  const dur = minutes > 0 ? minutes : 15;
  if (isNaN(kcal) || kcal <= 0) {
    kcal = Math.round((5.5 * 3.5 * userW / 200) * dur);
  } else {
    kcal = Math.round(kcal);
  }
  const derivedMet = Number(Math.max(1.5, Math.min(16, (kcal * 200) / (3.5 * userW * dur))).toFixed(1));

  if (!Array.isArray(state.workouts)) state.workouts = [];
  state.workouts.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    date,
    name,
    group,
    mode: 'time',
    met: derivedMet,
    durationMin: dur,
    sets: 0,
    reps: 0,
    weightKg: 0,
    tonnage: 0,
    distKm: 0,
    kcal,
    intensity: 'medium',
    isPr: false,
    note
  });

  if (saveToDb) {
    if (!Array.isArray(state.customExercises)) state.customExercises = [];
    state.customExercises = state.customExercises.filter(x => normSportText(x.name) !== normSportText(name));
    state.customExercises.unshift({
      name,
      group,
      mode: 'time',
      met: derivedMet,
      defVal: dur,
      defSets: 1,
      hasDist: false,
      hasSteps: false
    });
    spSearchCache = null;
  }

  closeSportModal();
  haptic('success');
  saveAndRender();
  showToast(`Добавлено: ${name} (−${kcal} ккал)`);
}

/* --- Шаблоны тренировок (повтор целой тренировки в 1 тап) --- */
function saveDayAsSportTemplate() {
  const dayLogs = (state.workouts || []).filter(w => w.date === selectedDate);
  if (!dayLogs.length) {
    showToast('Сначала добавьте хотя бы одно упражнение за этот день');
    return;
  }
  const title = prompt('Название шаблона тренировки (напр. Утренняя зарядка, День груди):', 'Моя тренировка');
  if (!title || !title.trim()) return;

  if (!Array.isArray(state.sportTemplates)) state.sportTemplates = [];
  state.sportTemplates.unshift({
    id: Date.now(),
    title: title.trim(),
    items: dayLogs.slice().reverse().map(w => ({
      name: w.name,
      group: w.group,
      mode: w.mode,
      met: w.met,
      durationMin: w.durationMin,
      sets: w.sets,
      reps: w.reps,
      weightKg: w.weightKg,
      distKm: w.distKm,
      intensity: w.intensity || 'medium'
    }))
  });

  haptic('success');
  saveAndRender();
  showToast(`Шаблон «${title.trim()}» сохранён`);
}

function applySportTemplate(tplId) {
  const tpl = (state.sportTemplates || []).find(t => t.id === tplId);
  if (!tpl || !Array.isArray(tpl.items)) return;

  if (!Array.isArray(state.workouts)) state.workouts = [];
  let totalKcal = 0;
  const now = Date.now();

  tpl.items.forEach((it, idx) => {
    const calc = calcExerciseMetrics(
      { name: it.name, mode: it.mode, met: it.met, hasSteps: false },
      {
        minutes: it.durationMin,
        sets: it.sets,
        reps: it.reps,
        weightKg: it.weightKg,
        distKm: it.distKm,
        intensity: it.intensity || 'medium'
      }
    );
    totalKcal += calc.kcal;
    state.workouts.unshift({
      id: now + idx + 1,
      date: selectedDate,
      name: it.name,
      group: it.group,
      mode: it.mode,
      met: it.met,
      durationMin: calc.durationMin,
      sets: calc.sets,
      reps: calc.reps,
      weightKg: calc.weightKg,
      tonnage: calc.tonnage,
      distKm: calc.distKm,
      kcal: calc.kcal,
      intensity: it.intensity || 'medium',
      isPr: false,
      note: 'из шаблона: ' + tpl.title
    });
  });

  haptic('success');
  saveAndRender();
  showToast(`Тренировка «${tpl.title}» добавлена (−${totalKcal} ккал)`);
}

function deleteSportTemplate(tplId) {
  state.sportTemplates = (state.sportTemplates || []).filter(t => t.id !== tplId);
  haptic('light');
  saveAndRender();
  showToast('Шаблон удалён');
}

/* --- Связка с Водой после тренировки --- */
function quickAddSportWater(ml) {
  const val = Number(ml) || 500;
  if (!Array.isArray(state.metrics)) state.metrics = [];
  state.metrics.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    date: selectedDate || todayStr(),
    name: 'Жидкости',
    value: val,
    rawValue: val,
    drinkType: 'Вода',
    unit: 'мл',
    mode: 'daily_sum',
    note: 'Вода после тренировки',
    source: 'sport'
  });
  haptic('success');
  saveAndRender();
  showToast(`+${val} мл воды добавлено в «Жидкости»`);
}

/* --- Открытие/закрытие шторки и цели --- */
function setSportModalTab(tab) {
  spModalTab = tab;
  spSelectedExercise = null;
  resetSportStopwatch();
  ['search', 'top', 'recent', 'manual'].forEach(t => {
    const btn = document.getElementById('spt-' + t);
    const panel = document.getElementById('spm-tab-' + t);
    if (btn) btn.classList.toggle('active', t === tab);
    if (panel) panel.style.display = (t === tab) ? 'block' : 'none';
  });
  const entry = document.getElementById('spm-entry-stage');
  if (entry) entry.style.display = 'none';

  if (tab === 'search') {
    renderSportGroupChips();
    runExerciseSearch();
  } else if (tab === 'top') {
    renderTopExercisesTab();
  } else if (tab === 'recent') {
    renderRecentExercisesTab();
  }
}

function openSportModal(opts) {
  const o = opts || {};
  spSelectedExercise = null;
  spGroupFilter = 'all';
  resetSportStopwatch();

  document.getElementById('spm-date').value = o.date || selectedDate || todayStr();
  document.getElementById('spm-search-input').value = '';
  document.getElementById('spmm-name').value = '';
  document.getElementById('spmm-minutes').value = '20';
  document.getElementById('spmm-kcal').value = '';
  document.getElementById('spmm-note').value = '';

  renderRestTimerUI();
  setSportModalTab(o.tab || 'search');
  document.getElementById('sport-modal').classList.add('open');
}

function closeSportModal() {
  spSelectedExercise = null;
  resetSportStopwatch();
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  document.getElementById('sport-modal').classList.remove('open');
}

function openSportGoalModal() {
  document.getElementById('spg-weekly').value = String((state.settings && state.settings.sportWeeklyGoal) || 3);
  document.getElementById('sport-goal-modal').classList.add('open');
}

function saveSportGoal() {
  const val = parseInt(document.getElementById('spg-weekly').value, 10);
  state.settings.sportWeeklyGoal = (val >= 1 && val <= 7) ? val : 3;
  document.getElementById('sport-goal-modal').classList.remove('open');
  haptic('success');
  saveAndRender();
  showToast(`Цель: ${state.settings.sportWeeklyGoal} тренир. в неделю`);
}

function formatWorkoutSubline(w) {
  const parts = [];
  if (w.mode === 'weight') {
    parts.push(`${w.sets}×${w.reps} • ${w.weightKg} кг`);
    if (w.tonnage > 0) parts.push(`тоннаж ${w.tonnage} кг`);
  } else if (w.mode === 'reps') {
    parts.push(`${w.sets}×${w.reps} повт.`);
  } else {
    parts.push(`${w.durationMin} мин`);
    if (w.distKm > 0) parts.push(`${w.distKm} км`);
  }
  parts.push(`−${Math.round(w.kcal || 0)} ккал`);
  return parts.join(' • ');
}

/* --- Главный рендер сферы Спорт --- */
function renderSportSphere() {
  const hasPro = typeof LifeSportPro !== 'undefined';
  const day = getDaySportSummary(selectedDate);
  const week = getWeekSportSummary();
  const weeklyGoal = (state.settings && state.settings.sportWeeklyGoal) || 3;
  const weekPct = Math.min(100, Math.round((week.activeDays / weeklyGoal) * 100));

  const heroEl = document.getElementById('sport-hero-card');
  if (heroEl) {
    heroEl.innerHTML = `
      <div class="fin-hero-top">
        <div>
          <div class="item-sub">${esc(prettyDate(selectedDate))} • Расчёт по весу ${getUserWeightKg()} кг</div>
          <div class="fin-flow-val" style="color:var(--mint)">
            −${day.kcal} <span style="font-size:15px;font-weight:600;color:var(--muted)">ккал сожжено</span>
          </div>
          <div class="item-sub" style="margin-top:2px">
            Активность: ${day.minutes} мин • За неделю: ${week.activeDays} / ${weeklyGoal} дн.
          </div>
        </div>
        <button class="qdate-btn" onclick="openSportGoalModal()">Цель ⚙️</button>
      </div>

      <div class="bar-track" style="margin-bottom:12px">
        <div class="bar-fill" style="width:${weekPct}%;background:var(--mint)"></div>
      </div>

      <div class="sp-week-dots">
        ${week.last7.map(k => {
          const d = parseDateKey(k);
          const active = week.activeDaysSet.has(k);
          const isSel = k === selectedDate;
          return `<div class="sp-wday ${active ? 'ok' : ''} ${isSel ? 'sel' : ''}" onclick="selectDate('${k}')">
            <span>${WEEKDAYS[d.getDay()]}</span>
            <b>${active ? '✓' : d.getDate()}</b>
          </div>`;
        }).join('')}
      </div>

      <div class="fin-kpis" style="margin-top:12px">
        <div class="fk-box"><span>За 7 дней</span><b style="color:var(--mint)">−${week.totalKcal} ккал</b></div>
        <div class="fk-box"><span>Время (7 дн.)</span><b>${week.totalMin} мин</b></div>
        <div class="fk-box"><span>Тоннаж дня</span><b>${day.tonnage > 0 ? (day.tonnage.toLocaleString('ru-RU') + ' кг') : '—'}</b></div>
      </div>
    `;
  }

  const proWrap = document.getElementById('sport-pro-sections-wrap');
  if (proWrap) {
    proWrap.innerHTML = hasPro ? LifeSportPro.renderProSections() : '';
  }

  // Связки со Сном и Водой
  const recEl = document.getElementById('sport-recovery-wrap');
  if (recEl) {
    const cards = [];
    const dSleep = (state.sleep || []).find(s => s.date === selectedDate);
    const norm = getHealthySleepNorm(state.settings && state.settings.age);
    if (dSleep && dSleep.hours < norm.min) {
      cards.push(`
        <div class="card" style="border-left:3px solid var(--amber)">
          <div class="item-title" style="font-size:14px">🌙 Недосып (${dSleep.hours} ч при норме ${esc(norm.label)})</div>
          <div class="item-sub" style="line-height:1.4">ЦНС восстанавливается хуже — сегодня лучше снизить рабочие веса на 15–20% или выбрать лёгкое кардио / растяжку.</div>
        </div>
      `);
    }
    if (day.count > 0) {
      const extraWater = day.minutes >= 40 ? 500 : 300;
      cards.push(`
        <div class="card">
          <div class="home-sec-head" style="margin-bottom:0">
            <div style="padding-right:8px">
              <div class="item-title" style="font-size:14px">💧 Восполнить воду после нагрузки</div>
              <div class="item-sub">Рекомендуем допить ~${extraWater} мл в «Жидкости»</div>
            </div>
            <button class="qdate-btn" style="flex-shrink:0;color:var(--mint);border-color:var(--mint)" onclick="quickAddSportWater(${extraWater})">+${extraWater} мл</button>
          </div>
        </div>
      `);
    }
    recEl.innerHTML = cards.join('');
  }

  // Баланс групп мышц за 7 дней + быстрый таймер отдыха
  const musEl = document.getElementById('sport-muscles-card');
  if (musEl) {
    const groupsArr = SPORT_GROUPS.filter(g => g.id !== 'all');
    musEl.innerHTML = `
      <div class="home-sec-head" style="margin-bottom:8px">
        <div>
          <div class="item-title" style="font-size:15px">Нагрузка за 7 дней</div>
          <div class="item-sub">Какие группы работали на этой неделе</div>
        </div>
        <div style="text-align:right">
          <span id="sp-rest-display" style="font-size:12px;font-weight:700;color:${spRestLeft > 0 ? 'var(--amber)' : 'var(--muted)'}">${spRestLeft > 0 ? ('Отдых: ' + formatClockSec(spRestLeft)) : 'Таймер отдыха'}</span>
          <button id="sp-rest-stop" type="button" class="link-btn" style="display:${spRestLeft > 0 ? 'inline-block' : 'none'};margin-left:6px;font-size:11px;color:var(--danger)" onclick="stopRestTimer()">Стоп</button>
        </div>
      </div>
      <div class="quick-dates" style="margin-top:0;margin-bottom:12px">
        <button type="button" class="qdate-btn" onclick="startRestTimer(45)">⏱ 45с</button>
        <button type="button" class="qdate-btn" onclick="startRestTimer(60)">⏱ 60с</button>
        <button type="button" class="qdate-btn" onclick="startRestTimer(90)">⏱ 90с</button>
        <button type="button" class="qdate-btn" onclick="startRestTimer(120)">⏱ 2м</button>
      </div>
      <div class="sp-muscle-pills">
        ${groupsArr.map(g => {
          const cnt = week.groupsMap[g.id] || 0;
          return `<span class="sp-mpill ${cnt > 0 ? 'hit' : ''}">${esc(g.label)}${cnt > 0 ? ' · ' + cnt : ''}</span>`;
        }).join('')}
      </div>
    `;
  }

  // Шаблоны тренировок
  const tplEl = document.getElementById('sport-templates-wrap');
  if (tplEl) {
    const tpls = Array.isArray(state.sportTemplates) ? state.sportTemplates : [];
    if (tpls.length || day.count > 0) {
      tplEl.innerHTML = `
        <div class="card">
          <div class="home-sec-head" style="margin-bottom:${tpls.length ? '8px' : '0'}">
            <div>
              <div class="item-title" style="font-size:15px">Мои шаблоны</div>
              <div class="item-sub">Быстрый запуск любимой тренировки</div>
            </div>
            ${day.count > 0 ? `<button class="link-btn" onclick="saveDayAsSportTemplate()">+ Сохранить день</button>` : ''}
          </div>
          ${tpls.length ? tpls.map(t => `
            <div class="item">
              <div class="item-main">
                <div class="item-title" style="font-size:14px">${esc(t.title)}</div>
                <div class="item-sub">${(t.items || []).length} упр.: ${esc((t.items || []).slice(0, 3).map(x => x.name.split(' (')[0]).join(', '))}${(t.items || []).length > 3 ? '...' : ''}</div>
              </div>
              <div style="display:flex;align-items:center;gap:6px">
                <button class="qdate-btn" style="color:var(--mint);border-color:var(--mint)" onclick="applySportTemplate(${t.id})">Старт</button>
                <button class="del" onclick="deleteSportTemplate(${t.id})">×</button>
              </div>
            </div>
          `).join('') : ''}
        </div>
      `;
    } else {
      tplEl.innerHTML = '';
    }
  }

  // Список упражнений за выбранный день
  const listEl = document.getElementById('sport-list');
  if (listEl) {
    const dayItems = (state.workouts || []).filter(w => w.date === selectedDate);
    listEl.innerHTML = `
      <div class="home-sec-head" style="margin-bottom:6px">
        <div class="item-title" style="font-size:15px">Журнал за день</div>
        <span class="item-sub">${dayItems.length} упр.</span>
      </div>
      ${dayItems.length ? dayItems.map(w => `
        <div class="item">
          <div class="item-main">
            <div class="item-title" style="font-size:14px">
              ${esc(w.name)} ${w.isPr ? '<span class="food-src-pill" style="background:var(--amber-glow);color:var(--amber)">🏆 Рекорд</span>' : ''}
            </div>
            <div class="item-sub">
              <span class="badge" style="color:var(--mint)">${esc(SPORT_GROUP_MAP[w.group] || 'Спорт')}</span>
              ${esc(formatWorkoutSubline(w))}${w.note ? ' • ' + esc(w.note) : ''}
            </div>
          </div>
          <button class="del" onclick="delItem('workouts', ${w.id})">×</button>
        </div>
      `).join('') : `<div class="empty">За ${esc(prettyDate(selectedDate))} тренировок пока нет. Нажмите «+ Записать тренировку» внизу.</div>`}
    `;
  }
}
