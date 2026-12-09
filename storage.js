const APP_VERSION = '0.1';
const DEV_USERNAME = 'danyagalitsky';
const STORAGE_KEY = 'life_tracker_data_v1';

const MONTHS_GEN = [
  'января','февраля','марта','апреля','мая','июня',
  'июля','августа','сентября','октября','ноября','декабря'
];
const WEEKDAYS = ['ВС','ПН','ВТ','СР','ЧТ','ПТ','СБ'];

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
  { name: 'Питание',            bucket: 'needs', color: '#f3a953' },
  { name: 'Жильё и связь',      bucket: 'needs', color: '#3b82f6' },
  { name: 'Авто: Бензин',       bucket: 'needs', color: '#a855f7' },
  { name: 'Авто: ТО/Запчасти',  bucket: 'needs', color: '#c084fc' },
  { name: 'Здоровье и аптека',  bucket: 'needs', color: '#22c55e' },
  { name: 'Кафе и доставка',    bucket: 'wants', color: '#fb7185' },
  { name: 'Одежда и покупки',   bucket: 'wants', color: '#ec4899' },
  { name: 'Отдых и подписки',   bucket: 'wants', color: '#06b6d4' },
  { name: 'Быт и прочее',       bucket: 'wants', color: '#94a3b8' }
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
  { id: 'finance',    title: 'Финансы',      subtitle: 'Доходы, расходы и бюджет от дохода', color: 'amber',  ready: true,  planned: [] },
  { id: 'auto',       title: 'Авто',         subtitle: 'Гараж, топливо, ТО и пробег',       color: 'purple', ready: true,  planned: [] },
  { id: 'sleep',      title: 'Сон',          subtitle: 'Режим, качество и норма по возрасту', color: 'blue',   ready: true,  planned: [] },
  { id: 'metrics',    title: 'Замеры',       subtitle: 'Вес, вода, сахар и свои метрики',     color: 'mint',   ready: true,  planned: [] },
  { id: 'nutrition',  title: 'Питание',      subtitle: 'Калории, БЖУ, вода и рацион',         color