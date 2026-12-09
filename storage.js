const APP_VERSION = '0.1';
const DEV_USERNAME = 'danyagalitsky';
const STORAGE_KEY = 'life_tracker_data_v1';

const MONTHS_GEN = [
  'января','февраля','марта','апреля','мая','июня',
  'июля','августа','сентября','октября','ноября','декабря'
];
const MONTHS_SHORT = [
  'янв','фев','мар','апр','май','июн',
  'июл','авг','сен','окт','ноя','дек'
];
const WEEKDAYS = ['ВС','ПН','ВТ','СР','ЧТ','ПТ','СБ'];

const TASK_PRIORITIES = {
  1: { id: 1, name: 'Важное', hint: 'Всегда наверху списка', color: 'danger' },
  2: { id: 2, name: 'Срочно', hint: 'Ближайший дедлайн', color: 'amber' },
  3: { id: 3, name: 'Обычная', hint: 'Плановая задача', color: 'blue' },
  4: { id: 4, name: 'Потом', hint: 'Когда будет время', color: 'muted' }
};

const TASK_LABELS = [
  { id: 'auto', name: 'Авто', icon: '🚗', color: 'purple' },
  { id: 'work', name: 'Работа', icon: '💼', color: 'blue' },
  { id: 'home', name: 'Быт', icon: '🏠', color: 'amber' },
  { id: 'sport', name: 'Спорт', icon: '🏋️', color: 'mint' },
  { id: 'health', name: 'Здоровье', icon: '💊', color: 'danger' },
  { id: 'finance', name: 'Финансы', icon: '💰', color: 'amber' },
  { id: 'study', name: 'Учёба', icon: '📚', color: 'blue' },
  { id: 'idea', name: 'Идеи', icon: '💡', color: 'purple' }
];

const DEFAULT_SETTINGS = {
  theme: 'dark',
  name: '',
  gender: '',
  age: '',
  height: '',
  weight: '',
  hideNumbers: false
};

const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
}

let state = {
  tasks: [],
  habits: [],
  finances: [],
  sleep: [],
  metrics: [],
  settings: Object.assign({}, DEFAULT_SETTINGS)
};

let stateDirty = false;
let selectedDate = todayStr();
let finFilter = 'all';
let bodySub = 'sleep';
let toastTimer = null;

function normalizeState(raw) {
  const base = raw && typeof raw === 'object' ? raw : {};
  const out = {
    tasks: Array.isArray(base.tasks) ? base.tasks : [],
    habits: Array.isArray(base.habits) ? base.habits : [],
    finances: Array.isArray(base.finances) ? base.finances : [],
    sleep: Array.isArray(base.sleep) ? base.sleep : [],
    metrics: Array.isArray(base.metrics) ? base.metrics : [],
    settings: Object.assign({}, DEFAULT_SETTINGS, base.settings || {})
  };
  out.tasks.forEach(t => {
    if (!Array.isArray(t.tags)) {
      t.tags = t.tag ? [String(t.tag)] : [];
    }
    if (!Array.isArray(t.subtasks)) t.subtasks = [];
    if (!t.quadrant || t.quadrant < 1 || t.quadrant > 4) t.quadrant = 3;
    if (!t.date) t.date = todayStr();
  });
  return out;
}

const DB = {
  hasDeviceStorage() {
    return !!(tg && tg.DeviceStorage && typeof tg.DeviceStorage.getItem === 'function');
  },
  loadLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  },
  load(cb) {
    const localData = this.loadLocal();
    if (!this.hasDeviceStorage()) {
      cb(localData);
      return;
    }
    try {
      tg.DeviceStorage.getItem(STORAGE_KEY, (err, val) => {
        if (err || !val) {
          cb(localData);
          return;
        }
        try {
          cb(JSON.parse(val));
        } catch (e) {
          cb(localData);
        }
      });
    } catch (e) {
      cb(localData);
    }
  },
  save(data) {
    const str = JSON.stringify(data);
    try { localStorage.setItem(STORAGE_KEY, str); } catch (e) {}
    if (this.hasDeviceStorage()) {
      try { tg.DeviceStorage.setItem(STORAGE_KEY, str, () => {}); } catch (e) {}
    }
  }
};

function getHealthySleepNorm(ageVal) {
  const age = parseInt(ageVal, 10);
  if (!age || age < 1) return { min: 7, max: 9, label: '7–9 ч', group: 'взрослые' };
  if (age <= 5) return { min: 10, max: 13, label: '10–13 ч', group: '3–5 лет' };
  if (age <= 12) return { min: 9, max: 12, label: '9–12 ч', group: '6–12 лет' };
  if (age <= 17) return { min: 8, max: 10, label: '8–10 ч', group: '13–17 лет' };
  if (age <= 64) return { min: 7, max: 9, label: '7–9 ч', group: '18–64 года' };
  return { min: 7, max: 8, label: '7–8 ч', group: '65+ лет' };
}

function getLabelObj(id) {
  const found = TASK_LABELS.find(l => l.id === id);
  if (found) return found;
  return { id, name: id, icon: '#', color: 'muted' };
}

function formatDateKey(d) {
  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
}

function todayStr() {
  return formatDateKey(new Date());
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

function shortDate(key) {
  const today = todayStr();
  if (key === today) return 'Сегодня';
  if (key === shiftDateKey(today, 1)) return 'Завтра';
  if (key === shiftDateKey(today, -1)) return 'Вчера';
  const d = parseDateKey(key);
  return d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()];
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
  return Number(n || 0).toLocaleString('ru-RU', { maximumFractionDigits: 0 }) + ' ₽';
}

function blurActiveInput() {
  try {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
  } catch (e) {}
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  if (toastTimer) clearTimeout(toastTimer);
  el.textContent = msg;
  el.classList.add('show');
  toastTimer = setTimeout(() => {
    el.classList.remove('show');
  }, 2200);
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
  if (!Array.isArray(state[list])) return;
  state[list] = state[list].filter(x => x.id !== id);
  haptic('light');
  saveAndRender();
}

function saveAndRender() {
  stateDirty = true;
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