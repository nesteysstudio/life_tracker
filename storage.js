const APP_VERSION = '0.1';
const DEV_USERNAME = 'danyagalitsky';
const STORAGE_KEY = 'life_tracker_data_v1';

const MONTHS_GEN = [
  'января','февраля','марта','апреля','мая','июня',
  'июля','августа','сентября','октября','ноября','декабря'
];
const WEEKDAYS = ['ВС','ПН','ВТ','СР','ЧТ','ПТ','СБ'];

const DEFAULT_SETTINGS = {
  theme: 'dark',
  name: '',
  sleepGoal: 8,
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

let selectedDate = todayStr();
let finFilter = 'all';
let bodySub = 'sleep';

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

function formatDateKey(d) {
  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
}

function todayStr() {
  return formatDateKey(new Date());
}

function parseDateKey(key) {
  const p = key.split('-').map(Number);
  return new Date(p[0], p[1] - 1, p[2]);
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
  return Number(n || 0).toLocaleString('ru-RU', { maximumFractionDigits: 0 }) + ' ₽';
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 1800);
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
  state[list] = state[list].filter(x => x.id !== id);
  saveAndRender();
}

function saveAndRender() {
  DB.save(state);
  render();
}

function openDevChat() {
  const url = 'https://t.me/' + DEV_USERNAME;
  if (tg && tg.platform && tg.platform !== 'unknown' && typeof tg.openTelegramLink === 'function') {
    tg.openTelegramLink(url);
  } else {
    window.open(url, '_blank');
  }
}