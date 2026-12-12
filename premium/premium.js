/* === МОДУЛЬ ПРАВ И ИНТЕРФЕЙСА PREMIUM (ПАПКА premium/) === */

const PREMIUM_PLANS = [
  { id: 'week',     title: 'На 1 неделю',   days: 7,   stars: 99,   bucket: 'week' },
  { id: 'month',    title: 'На 1 месяц',    days: 30,  stars: 249,  bucket: 'month' },
  { id: 'quarter',  title: 'На 3 месяца',   days: 90,  stars: 599,  bucket: '3months' },
  { id: 'year',     title: 'На 1 год',      days: 365, stars: 1799, bucket: 'year' }
];

const PREMIUM_TRIAL_DAYS = 3;

const PREMIUM_FEATURES = {
  extended_analysis: { label: 'Расширенный анализ', free: true },
  extra_themes:      { label: 'Дополнительные темы', free: false },
  cloud_sync:        { label: 'Облачная синхронизация (VPS)', free: false },
  ai_insights:       { label: 'AI-разбор и глубокие связки', free: false }
};

let premSelectedPlanId = 'month';

function getDefaultPremiumState() {
  return {
    activeUntil: 0,        // timestamp в мс
    trialUsed: false,      // использован ли 3-дневный триал
    redeemedCodes: [],     // активированные промокоды
    source: 'free',        // 'free' | 'trial' | 'stars' | 'promo' | 'local_test'
    planId: '',
    // Задел под будущую таблицу/БД промокодов по разделам длительности
    promoRegistry: {
      week: [],
      month: [],
      '3months': [],
      year: []
    },
    // Локальный переключатель для проверки прав до подключения VPS
    localTestOverride: null // null | true | false
  };
}

function ensurePremiumState() {
  if (!state || typeof state !== 'object') return getDefaultPremiumState();
  if (!state.premium || typeof state.premium !== 'object') {
    state.premium = getDefaultPremiumState();
  } else {
    const def = getDefaultPremiumState();
    state.premium = Object.assign({}, def, state.premium);
    state.premium.promoRegistry = Object.assign({}, def.promoRegistry, state.premium.promoRegistry || {});
    if (!Array.isArray(state.premium.redeemedCodes)) state.premium.redeemedCodes = [];
  }
  return state.premium;
}

const LifePremium = {
  isActive() {
    const p = ensurePremiumState();
    if (p.localTestOverride === true) return true;
    if (p.localTestOverride === false) return false;
    return Number(p.activeUntil || 0) > Date.now();
  },

  hasFeature(featureKey) {
    const cfg = PREMIUM_FEATURES[featureKey];
    if (!cfg) return this.isActive();
    if (cfg.free) return true;
    return this.isActive();
  },

  getStatusText() {
    const p = ensurePremiumState();
    if (p.localTestOverride === true) return 'Тест: Premium включён';
    if (p.localTestOverride === false) return 'Тест: Бесплатный режим';
    if (!this.isActive()) return 'Бесплатный тариф';
    const d = new Date(Number(p.activeUntil));
    const dateStr = d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
    if (p.source === 'trial') return `Пробный период до ${dateStr}`;
    if (p.source === 'promo') return `По промокоду до ${dateStr}`;
    return `Активен до ${dateStr}`;
  },

  grantDays(days, source, planId) {
    const p = ensurePremiumState();
    const msPerDay = 24 * 60 * 60 * 1000;
    const base = Math.max(Date.now(), Number(p.activeUntil || 0));
    p.activeUntil = base + Number(days || 0) * msPerDay;
    p.source = source || 'stars';
    if (planId) p.planId = planId;
    p.localTestOverride = null;
  }
};

function openPremiumModal() {
  ensurePremiumState();
  renderPremiumModal();
  const el = document.getElementById('premium-modal');
  if (el) el.classList.add('open');
}

function closePremiumModal() {
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  const el = document.getElementById('premium-modal');
  if (el) el.classList.remove('open');
}

function selectPremiumPlan(planId) {
  premSelectedPlanId = planId;
  haptic('light');
  renderPremiumModal();
}

function activatePremiumTrial() {
  const p = ensurePremiumState();
  if (p.trialUsed) {
    showToast('Пробный период уже использован');
    return;
  }
  p.trialUsed = true;
  LifePremium.grantDays(PREMIUM_TRIAL_DAYS, 'trial', 'trial_3d');
  haptic('success');
  saveAndRender();
  renderPremiumModal();
  showToast(`Активирован пробный период на ${PREMIUM_TRIAL_DAYS} дня`);
}

function buyPremiumWithStars() {
  const plan = PREMIUM_PLANS.find(x => x.id === premSelectedPlanId) || PREMIUM_PLANS[1];
  // Пока VPS и серверный бот не запущены, оплата Stars через createInvoiceLink
  // на сервере не подключена — оставляем понятное уведомление и точку входа под API.
  if (typeof showToast === 'function') {
    showToast(`Тариф «${plan.title}» (${plan.stars} ⭐): оплата через сервер подключится на этапе VPS`);
  }
}

function applyPromoCode() {
  const p = ensurePremiumState();
  const inp = document.getElementById('prem-promo-input');
  const raw = String((inp && inp.value) || '').trim().toUpperCase();
  if (!raw) {
    showToast('Введите промокод');
    return;
  }

  if (p.redeemedCodes.includes(raw)) {
    showToast('Этот промокод уже активирован');
    return;
  }

  // Поиск кода в локальном реестре по разделам (week / month / 3months / year).
  // Когда появится VPS/БД — проверка по разделам переедет на сервер (удаление из БД отключит активацию).
  const buckets = [
    { key: 'week', days: 7, label: '7 дней' },
    { key: 'month', days: 30, label: '1 месяц' },
    { key: '3months', days: 90, label: '3 месяца' },
    { key: 'year', days: 365, label: '1 год' }
  ];

  let foundDays = 0;
  let foundLabel = '';
  for (const b of buckets) {
    const arr = Array.isArray(p.promoRegistry[b.key]) ? p.promoRegistry[b.key] : [];
    if (arr.map(x => String(x).toUpperCase()).includes(raw)) {
      foundDays = b.days;
      foundLabel = b.label;
      break;
    }
  }

  if (!foundDays) {
    showToast('Промокод не найден или уже отключён');
    return;
  }

  p.redeemedCodes.push(raw);
  LifePremium.grantDays(foundDays, 'promo', 'promo_' + foundDays + 'd');
  if (inp) inp.value = '';
  haptic('success');
  saveAndRender();
  renderPremiumModal();
  showToast(`Промокод применён: Premium на ${foundLabel}`);
}

function setPremiumLocalTest(mode) {
  const p = ensurePremiumState();
  p.localTestOverride = mode; // true | false | null
  haptic('light');
  saveAndRender();
  renderPremiumModal();
  if (mode === true) showToast('Включён локальный тест Premium');
  else if (mode === false) showToast('Включён локальный тест Free');
  else showToast('Сброшен тест-режим');
}

function renderPremiumModal() {
  const p = ensurePremiumState();
  const active = LifePremium.isActive();
  const statusEl = document.getElementById('prem-status-box');
  if (statusEl) {
    statusEl.innerHTML = `
      <div>
        <div class="prem-status-title">${active ? '⭐ Premium активен' : 'Базовый тариф'}</div>
        <div class="prem-status-sub">${esc(LifePremium.getStatusText())}</div>
      </div>
      <span class="prem-badge-pill ${active ? 'active' : ''}">${active ? 'PRO' : 'FREE'}</span>
    `;
  }

  const trialWrap = document.getElementById('prem-trial-wrap');
  if (trialWrap) {
    if (!p.trialUsed) {
      trialWrap.innerHTML = `
        <button type="button" class="btn-primary" style="margin-bottom:12px" onclick="activatePremiumTrial()">
          🎁 Попробовать бесплатно ${PREMIUM_TRIAL_DAYS} дня
        </button>
      `;
    } else {
      trialWrap.innerHTML = `<div class="item-sub" style="margin-bottom:12px;text-align:center">Пробный период (${PREMIUM_TRIAL_DAYS} дня) уже использован</div>`;
    }
  }

  const plansBox = document.getElementById('prem-plans-grid');
  if (plansBox) {
    plansBox.innerHTML = PREMIUM_PLANS.map(pl => {
      const sel = pl.id === premSelectedPlanId;
      return `
        <button type="button" class="prem-plan-btn ${sel ? 'active' : ''}" onclick="selectPremiumPlan('${pl.id}')">
          <div class="prem-plan-name">${esc(pl.title)}</div>
          <div class="prem-plan-days">${pl.days} дн.</div>
          <div class="prem-plan-price">★ ${pl.stars} звёзд</div>
        </button>
      `;
    }).join('');
  }

  const selPlan = PREMIUM_PLANS.find(x => x.id === premSelectedPlanId) || PREMIUM_PLANS[1];
  const buyBtn = document.getElementById('prem-buy-btn');
  if (buyBtn) buyBtn.textContent = `Оплатить звёздами • ${selPlan.stars} ⭐`;

  const testLbl = document.getElementById('prem-test-state');
  if (testLbl) {
    if (p.localTestOverride === true) testLbl.textContent = 'Тест: принудительно PRO';
    else if (p.localTestOverride === false) testLbl.textContent = 'Тест: принудительно FREE';
    else testLbl.textContent = 'Тест: по реальному сроку';
  }
}
