const APP_VERSION = '0.9';
const DEV_USERNAME = 'danyagalitsky';
const STORAGE_KEY = 'life_tracker_data_v1';

const MONTHS_GEN = [
  'января','февраля','марта','апреля','мая','июня',
  'июля','августа','сентября','октября','ноября','декабря'
];
const MONTHS_NOM = [
  'Январь','Февраль','Март','Апрель','Май','Июнь',
  'Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'
];
const WEEKDAYS = ['ВС','ПН','ВТ','СР','ЧТ','ПТ','СБ'];

const THEME_PRESETS = [
  {
    id: 'dark',
    name: 'Полночь',
    mode: 'dark',
    desc: 'Базовая тёмная тема с мятным акцентом',
    colors: ['#0c0e14', '#161822', '#74d99f', '#3b82f6']
  },
  {
    id: 'light',
    name: 'Дневной свет',
    mode: 'light',
    desc: 'Чистая светлая тема для яркого экрана',
    colors: ['#f2f4f8', '#ffffff', '#1d9a5b', '#2563eb']
  },
  {
    id: 'amoled',
    name: 'OLED Чёрный',
    mode: 'dark',
    desc: 'Глубокий чёрный для экономии батареи',
    colors: ['#000000', '#111318', '#38bdf8', '#a78bfa']
  },
  {
    id: 'emerald',
    name: 'Изумруд и лес',
    mode: 'dark',
    desc: 'Тёплый тёмный с глубоким зелёным тоном',
    colors: ['#09120e', '#111f19', '#34d399', '#f59e0b']
  },
  {
    id: 'latte',
    name: 'Тёплый песок',
    mode: 'light',
    desc: 'Мягкий кремовый фон без резкого белого',
    colors: ['#f6f2ea', '#fffdf9', '#c26d1f', '#0f766e']
  }
];

const TASK_TAGS = [
  { id: 'important', label: 'Важное',   color: '#ef4444', bg: 'rgba(239, 68, 68, 0.16)' },
  { id: 'urgent',    label: 'Срочно',   color: '#f97316', bg: 'rgba(249, 115, 22, 0.16)' },
  { id: 'work',      label: 'Работа',   color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.16)' },
  { id: 'car',       label: 'Авто',     color: '#a855f7', bg: 'rgba(168, 85, 247, 0.16)' },
  { id: 'health',    label: 'Здоровье', color: '#22c55e', bg: 'rgba(34, 197, 94, 0.16)' },
  { id: 'finance',   label: 'Финансы',  color: '#eab308', bg: 'rgba(234, 179, 8, 0.16)' },
  { id: 'home',      label: 'Дом',      color: '#06b6d4', bg: 'rgba(6, 182, 212, 0.16)' },
  { id: 'personal',  label: 'Личное',   color: '#ec4899', bg: 'rgba(236, 72, 153, 0.16)' }
];

const FIN_EXPENSE_CATS = [
  { name: 'Продукты',              bucket: 'needs', color: '#f3a953' },
  { name: 'Кафе и рестораны',      bucket: 'wants', color: '#fb7185' },
  { name: 'Доставка еды',          bucket: 'wants', color: '#f97316' },
  { name: 'Кофе и перекусы',       bucket: 'wants', color: '#eab308' },
  { name: 'Жильё и ЖКХ',           bucket: 'needs', color: '#3b82f6' },
  { name: 'Связь и интернет',      bucket: 'needs', color: '#0ea5e9' },
  { name: 'Подписки и сервисы',    bucket: 'wants', color: '#06b6d4' },
  { name: 'Авто: Бензин',          bucket: 'needs', color: '#a855f7' },
  { name: 'Авто: ТО/Запчасти',     bucket: 'needs', color: '#c084fc' },
  { name: 'Авто: Мойка и парковка',bucket: 'wants', color: '#9333ea' },
  { name: 'Такси и транспорт',     bucket: 'needs', color: '#6366f1' },
  { name: 'Здоровье и аптека',     bucket: 'needs', color: '#22c55e' },
  { name: 'Спорт и фитнес',        bucket: 'wants', color: '#10b981' },
  { name: 'Одежда и обувь',        bucket: 'wants', color: '#ec4899' },
  { name: 'Маркетплейсы и техника',bucket: 'wants', color: '#f43f5e' },
  { name: 'Дом и быт',             bucket: 'needs', color: '#14b8a6' },
  { name: 'Развлечения и отдых',   bucket: 'wants', color: '#8b5cf6' },
  { name: 'Подарки и близкие',     bucket: 'wants', color: '#d946ef' },
  { name: 'Прочее',                bucket: 'wants', color: '#94a3b8' }
];

const FIN_INCOME_CATS = [
  'Зарплата',
  'Аванс / Премия',
  'Подработка / Фриланс',
  'Кэшбэк / Проценты',
  'Подарок / Возврат'
];

const DEFAULT_WALLETS = [
  { id: 'card',    name: 'Карта',      icon: '💳' },
  { id: 'cash',    name: 'Наличные',   icon: '💵' },
  { id: 'savings', name: 'Накопления', icon: '🏦' }
];

const MODULES_CATALOG = [
  { id: 'finance',    title: 'Финансы',      subtitle: 'Доходы, расходы, долги и бюджет',     color: 'amber',  ready: true, planned: [] },
  { id: 'auto',       title: 'Авто',         subtitle: 'Гараж, расход л/100 км, ТО и 1 км',    color: 'purple', ready: true, planned: [] },
  { id: 'sleep',      title: 'Сон',          subtitle: 'Режим, качество и норма по возрасту',  color: 'blue',   ready: true, planned: [] },
  { id: 'metrics',    title: 'Замеры',       subtitle: 'Вес, жидкости, ИМТ и свои метрики',    color: 'mint',   ready: true, planned: [] },
  { id: 'nutrition',  title: 'Питание',      subtitle: 'Калории, БЖУ, база еды и приёмы пищи', color: 'amber',  ready: true, planned: [] },
  { id: 'sport',      title: 'Спорт',        subtitle: 'Тренировки, ккал, рекорды и таймер',   color: 'mint',   ready: true, planned: [] },
  { id: 'mood',       title: 'Состояние',    subtitle: 'Настроение, энергия, стресс и факторы',color: 'blue',   ready: true, planned: [] },
  { id: 'antihabits', title: 'Антипривычки', subtitle: 'Чистые дни, экономия и триггеры',      color: 'purple', ready: true, planned: [] },
  { id: 'cycle',      title: 'Цикл',         subtitle: 'Календарь месячных, прогноз и симптомы', color: 'pink', ready: true, femaleOnly: true, planned: [] },
  { id: 'intimacy',   title: 'Секс',         subtitle: 'Трекер близости, защита и статистика', color: 'purple', ready: true, adultOnly: true, planned: [] }
];

const DEFAULT_MODULES = {
  finance: true, auto: true, sleep: true, metrics: true,
  nutrition: true, sport: true, mood: true, antihabits: true,
  cycle: true, intimacy: true
};

const DEFAULT_SETTINGS = {
  theme: 'dark',
  snow: true,
  name: '',
  gender: '',
  age: '',
  height: '',
  weight: '',
  hideNumbers: false,
  adultMode: false,
  pinEnabled: false,
  pinCode: '',
  bioEnabled: false,
  budgetRule: { needs: 50, wants: 30, savings: 20 },
  nutritionGoalType: 'maintain',
  nutritionActivity: 1.375,
  nutritionCustomKcal: '',
  nutritionIncludeBurned: false,
  sportWeeklyGoal: 3,
  enabledModules: Object.assign({}, DEFAULT_MODULES)
};

const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
}

let state = {
  tasks: [],
  notes: [],
  habits: [],
  finances: [],
  finGoals: [],
  finRecurring: [],
  finDebts: [],
  customExpenseCats: [],
  salaryBreakdowns: {},
  autoProfile: { name: 'Мой автомобиль', fuelType: 'АИ-95', odometer: 0 },
  autoLogs: [],
  autoReminders: [],
  autoRemindersInit: false,
  sleep: [],
  metrics: [],
  metricConfigs: {},
  nutrition: [],
  customFoods: [],
  workouts: [],
  customExercises: [],
  sportTemplates: [],
  moods: [],
  customMoodTags: [],
  antihabits: [],
  cycle: [],
  intimacy: [],
  settings: Object.assign({}, DEFAULT_SETTINGS)
};

let currentTab = 'today';
let activeSphere = null;
let activeSettingsSub = null;
let selectedDate = todayStr();
let finFilter = 'all';
let bodySub = 'sleep';
let analysisPeriod = 7;
let toastTimer = null;

const DB = {
  hasDeviceStorage() {
    return !!(tg && tg.DeviceStorage && typeof tg.DeviceStorage.getItem === 'function');
  },
  load(cb) {
    const fromLocal = () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        cb(raw ? JSON.parse(raw) : null);
      } catch (e) { cb(null); }
    };
    if (!this.hasDeviceStorage()) return fromLocal();
    try {
      tg.DeviceStorage.getItem(STORAGE_KEY, (err, val) => {
        if (err || !val) return fromLocal();
        try { cb(JSON.parse(val)); } catch (e) { fromLocal(); }
      });
    } catch (e) { fromLocal(); }
  },
  save(data) {
    const str = JSON.stringify(data);
    try { localStorage.setItem(STORAGE_KEY, str); } catch (e) {}
    if (this.hasDeviceStorage()) {
      try { tg.DeviceStorage.setItem(STORAGE_KEY, str, () => {}); } catch (e) {}
    }
  }
};

function isModuleAvailable(mod) {
  if (!mod) return false;
  if (mod.femaleOnly && state.settings.gender !== 'female') return false;
  if (mod.adultOnly && !state.settings.adultMode) return false;
  return true;
}

function isModuleEnabled(id) {
  const mod = MODULES_CATALOG.find(m => m.id === id);
  if (mod && !isModuleAvailable(mod)) return false;
  const mods = (state.settings && state.settings.enabledModules) || DEFAULT_MODULES;
  return mods[id] !== false;
}

function getAllExpenseCats() {
  const custom = Array.isArray(state.customExpenseCats) ? state.customExpenseCats : [];
  const list = FIN_EXPENSE_CATS.slice();
  const seen = new Set(list.map(c => c.name.toLowerCase()));
  custom.forEach(c => {
    const name = String(c && c.name ? c.name : c || '').trim();
    if (name && !seen.has(name.toLowerCase())) {
      seen.add(name.toLowerCase());
      list.push({
        name,
        bucket: (c && c.bucket === 'needs') ? 'needs' : 'wants',
        color: (c && c.color) || '#64748b'
      });
    }
  });
  return list;
}

function getTagById(id) {
  return TASK_TAGS.find(t => t.id === id) || null;
}

function getTaskQuadrant(t) {
  const tags = Array.isArray(t.tags) ? t.tags : [];
  if (tags.includes('important') && tags.includes('urgent')) return 1;
  if (tags.includes('important')) return 2;
  if (tags.includes('urgent')) return 3;
  return 4;
}

function migrateTask(t) {
  if (!t || typeof t !== 'object') return t;
  if (!Array.isArray(t.tags)) {
    const tags = [];
    if (t.quadrant === 1) tags.push('important', 'urgent');
    else if (t.quadrant === 2) tags.push('important');
    else if (t.quadrant === 3) tags.push('urgent');
    if (t.tag) {
      const low = String(t.tag).toLowerCase();
      const found = TASK_TAGS.find(x => x.label.toLowerCase() === low || x.id === low);
      if (found && !tags.includes(found.id)) tags.push(found.id);
    }
    t.tags = tags;
  }
  if (!t.timeMode) t.timeMode = 'all_day';
  if (typeof t.timeValue !== 'string') t.timeValue = '';
  if (typeof t.completedAt !== 'string') t.completedAt = '';
  return t;
}

function migrateFinance(f) {
  if (!f || typeof f !== 'object') return f;
  if (!f.type) f.type = 'expense';
  if (!f.walletId) f.walletId = 'card';
  if (f.type === 'transfer' && !f.toWalletId) f.toWalletId = 'savings';
  f.isCar = (f.type === 'expense' && String(f.category || '').startsWith('Авто'));
  return f;
}

function migrateLegacyAutoLogs() {
  if (!Array.isArray(state.autoLogs)) state.autoLogs = [];
  if (state.autoLogs.length > 0) return;
  const legacyCar = (state.finances || []).filter(f => f.type === 'expense' && f.isCar);
  legacyCar.forEach(f => {
    const isFuel = f.category === 'Авто: Бензин';
    state.autoLogs.push({
      id: f.id + 50000,
      type: isFuel ? 'fuel' : 'service',
      amount: f.amount,
      date: f.date,
      odometer: 0,
      liters: 0,
      pricePerLiter: 0,
      fullTank: false,
      category: isFuel ? 'Заправка АИ-95' : 'Плановое ТО / Диагностика',
      walletId: f.walletId || 'card',
      note: f.note || '',
      linkedFinanceId: f.id
    });
  });
}

function getHealthySleepNorm(ageVal) {
  const age = parseInt(ageVal, 10);
  if (!age || age < 1) return { min: 7, max: 9, label: '7–9 ч', group: 'взрослые' };
  if (age <= 5) return { min: 10, max: 13, label: '10–13 ч', group: '3–5 лет' };
  if (age <= 12) return { min: 9, max: 12, label: '9–12 ч', group: '6–12 лет' };
  if (age <= 17) return { min: 8, max: 10, label: '8–10 ч', group: '13–17 лет' };
  if (age <= 64) return { min: 7, max: 9, label: '7–9 ч', group: '18–64 года' };
  return { min: 7, max: 8, label: '7–8 ч', group: '65+ лет' };
}

function formatDateKey(d) {
  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
}

function todayStr() { return formatDateKey(new Date()); }

function nowTimeStr() {
  const d = new Date();
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

function parseDateKey(key) {
  const p = String(key || todayStr()).split('-').map(Number);
  return new Date(p[0], (p[1] || 1) - 1, p[2] || 1);
}

function shiftDateKey(key, deltaDays) {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + deltaDays);
  return formatDateKey(d);
}

function prettyDate(key) {
  const d = parseDateKey(key);
  return d.getDate() + ' ' + MONTHS_GEN[d.getMonth()] + ' ' + d.getFullYear();
}

function getLastNDays(n) {
  const arr = [];
  const base = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - i);
    arr.push(formatDateKey(d));
  }
  return arr;
}

function esc(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function fmtMoney(n) {
  if (state.settings.hideNumbers) return '•••• ₽';
  const num = Number(n || 0);
  const sign = num < 0 ? '−' : '';
  return sign + Math.abs(num).toLocaleString('ru-RU', { maximumFractionDigits: 0 }) + ' ₽';
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  if (toastTimer) clearTimeout(toastTimer);
  el.textContent = '✓ ' + String(msg || 'Данные сохранены').replace(/^✓\s*/, '');
  el.classList.add('show');
  toastTimer = setTimeout(() => { el.classList.remove('show'); toastTimer = null; }, 2200);
}

function haptic(type) {
  try {
    if (tg && tg.HapticFeedback) {
      if (type === 'success') tg.HapticFeedback.notificationOccurred('success');
      else tg.HapticFeedback.impactOccurred('light');
    }
  } catch (e) {}
}

function delItem(list, id) {
  state[list] = (state[list] || []).filter(x => x.id !== id);
  if (list === 'finances') {
    state.autoLogs = (state.autoLogs || []).filter(l => l.linkedFinanceId !== id);
  }
  haptic('light');
  saveAndRender();
  showToast('Запись удалена');
}

function saveAndRender() {
  DB.save(state);
  if (typeof render === 'function') render();
}

function openDevChat() {
  const url = 'https://t.me/' + DEV_USERNAME;
  if (tg && tg.platform && tg.platform !== 'unknown' && typeof tg.openTelegramLink === 'function') {
    tg.openTelegramLink(url);
  } else {
    window.open(url, '_blank');
  }
}
