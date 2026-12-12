/* === PREMIUM И СЕЗОННЫЕ ТЕМЫ + АКЦЕНТЫ + ЭФФЕКТЫ + КАСТОМИЗАЦИЯ UI (ПАПКА premium/) === */

const PRO_THEMES_CATALOG = [
  // === СЕЗОННЫЕ ТЕМЫ (управляются флагом enabled: true / false) ===
  {
    id: 'newyear',
    name: 'Новогодняя 🎄',
    mode: 'dark',
    group: 'seasonal',
    enabled: true,         // выключи на false после праздников — сработает автооткат
    fallbackId: 'winter',  // куда откатить при выключении
    pro: true,
    desc: 'Хвоя, золото, гирлянда и праздничное настроение',
    colors: ['#0a1410', '#12211b', '#fbbf24', '#ef4444']
  },
  {
    id: 'winter',
    name: 'Зимняя ❄️',
    mode: 'dark',
    group: 'seasonal',
    enabled: true,         // выключи весной — откатит на «Полночь»
    fallbackId: 'dark',
    pro: true,
    desc: 'Морозная ночь, ледяные акценты и эффект инея',
    colors: ['#08121e', '#101e30', '#38bdf8', '#a5b4fc']
  },
  {
    id: 'snow_morning',
    name: 'Снежное утро 🌨️',
    mode: 'light',
    group: 'seasonal',
    enabled: true,         // светлая зимняя тема; весной откатит на «Дневной свет»
    fallbackId: 'light',
    pro: true,
    desc: 'Светлая ледяная палитра с морозным блеском',
    colors: ['#eef5fb', '#ffffff', '#0284c7', '#6366f1']
  },

  // === ПОСТОЯННЫЕ PRO-ТЕМЫ ===
  {
    id: 'amoled',
    name: 'OLED Чёрный',
    mode: 'dark',
    group: 'pro',
    enabled: true,
    pro: true,
    desc: 'Глубокий чёрный экран для экономии батареи',
    colors: ['#000000', '#111318', '#38bdf8', '#a78bfa']
  },
  {
    id: 'emerald',
    name: 'Изумруд и лес',
    mode: 'dark',
    group: 'pro',
    enabled: true,
    pro: true,
    desc: 'Спокойный тёмно-зелёный с тёплым золотом',
    colors: ['#09120e', '#111f19', '#34d399', '#f59e0b']
  },
  {
    id: 'latte',
    name: 'Тёплый песок',
    mode: 'light',
    group: 'pro',
    enabled: true,
    pro: true,
    desc: 'Мягкая светлая тема без резкого белого',
    colors: ['#f6f2ea', '#fffdf9', '#c26d1f', '#0f766e']
  },
  {
    id: 'lavender',
    name: 'Лаванда',
    mode: 'dark',
    group: 'pro',
    enabled: true,
    pro: true,
    desc: 'Ночной фиолетовый с мягким неоновым акцентом',
    colors: ['#110d1c', '#1b152b', '#c084fc', '#f472b6']
  }
];

const ACCENT_PRESETS = [
  { id: 'default', name: 'По теме', color: '',        glow: '',                          btnText: '' },
  { id: 'mint',    name: 'Мята',    color: '#34d399', glow: 'rgba(52, 211, 153, 0.22)',  btnText: '#06130d' },
  { id: 'blue',    name: 'Небо',    color: '#3b82f6', glow: 'rgba(59, 130, 246, 0.24)',  btnText: '#ffffff' },
  { id: 'gold',    name: 'Золото',  color: '#f59e0b', glow: 'rgba(245, 158, 11, 0.24)',  btnText: '#1c1304' },
  { id: 'purple',  name: 'Фиолет',  color: '#a855f7', glow: 'rgba(168, 85, 247, 0.24)',  btnText: '#ffffff' },
  { id: 'coral',   name: 'Коралл',  color: '#f43f5e', glow: 'rgba(244, 63, 94, 0.24)',   btnText: '#ffffff' },
  { id: 'cyan',    name: 'Бирюза',  color: '#06b6d4', glow: 'rgba(6, 182, 212, 0.24)',   btnText: '#041418' },
  { id: 'emerald', name: 'Лес',     color: '#10b981', glow: 'rgba(16, 185, 129, 0.22)',  btnText: '#041710' }
];

const BG_EFFECT_PRESETS = [
  { id: 'none',     name: 'Выкл',          icon: '🚫', pro: false },
  { id: 'snow',     name: 'Снег',          icon: '❄️', pro: false },
  { id: 'sparkles', name: 'Золотые искры', icon: '✨', pro: true },
  { id: 'stars',    name: 'Звёздное небо', icon: '🌌', pro: true },
  { id: 'rain',     name: 'Лёгкий дождь',  icon: '🌧️', pro: true },
  { id: 'aurora',   name: 'Сияние',        icon: '🌈', pro: true }
];

const STATUS_EMOJI_PRESETS = ['', '👑', '⚡', '🔥', '💎', '🐺', '🌸', '🚀', '🎯', '🌙', '🍀', '⭐'];

const CARD_STYLE_PRESETS = [
  { id: 'classic', name: 'Классика',   icon: '🧱', pro: false },
  { id: 'glass',   name: 'Стекло',     icon: '🪟', pro: true },
  { id: 'outline', name: 'Минимализм', icon: '⬜', pro: true }
];

const PREVIEW_DURATION_SEC = 12;

let themePreviewTimer = null;
let themePreviewTick = null;
let themePreviewPrev = null;
let themePreviewItem = null;
let themePreviewLeft = 0;
let lastRenderedBgEffect = null;

const LifeThemes = {
  getAllActiveThemes() {
    const base = (typeof THEME_PRESETS !== 'undefined' ? THEME_PRESETS : []).map(t =>
      Object.assign({ group: 'free', pro: false, enabled: true }, t)
    );
    const extra = PRO_THEMES_CATALOG.filter(t => t.enabled !== false);
    return base.concat(extra);
  },

  getById(id) {
    const all = this.getAllActiveThemes();
    return all.find(t => t.id === id) || all[0];
  },

  isProActive() {
    return typeof LifePremium !== 'undefined' && LifePremium.isActive();
  },

  isPreviewing() {
    return !!themePreviewItem;
  },

  getActiveThemeId() {
    if (themePreviewItem) return themePreviewItem.id;
    return (state && state.settings && state.settings.theme) || 'dark';
  },

  isFestiveDecorEnabled() {
    if (!state || !state.settings) return true;
    return state.settings.festiveDecor !== false;
  },

  getActiveBgEffectId() {
    if (!state || !state.settings) return 'snow';
    if (typeof state.settings.bgEffect === 'string' && state.settings.bgEffect) {
      const cfg = BG_EFFECT_PRESETS.find(e => e.id === state.settings.bgEffect);
      if (cfg && (!cfg.pro || this.isProActive())) return cfg.id;
      return 'none';
    }
    return state.settings.snow !== false ? 'snow' : 'none';
  },

  formatDisplayName(baseName) {
    const activeTheme = this.getActiveThemeId();
    const parts = [baseName];
    const statusEmoji = (this.isProActive() && state && state.settings && state.settings.statusEmoji) || '';
    if (statusEmoji) parts.push(statusEmoji);
    if (activeTheme === 'newyear' && this.isFestiveDecorEnabled()) {
      parts.push('🎄');
    }
    return parts.join(' ');
  },

  getSummaryText() {
    const theme = this.getById(this.getActiveThemeId());
    const effId = this.getActiveBgEffectId();
    const eff = BG_EFFECT_PRESETS.find(e => e.id === effId);
    const effTxt = eff && eff.id !== 'none' ? eff.name : 'без эффектов';
    return `${theme.name} • ${effTxt}`;
  },

  // Автооткат (Вариант А): если сезонную тему выключили или подписка истекла
  enforceAccess(silent) {
    if (!state || !state.settings) return;

    // Миграция старого поля snow -> bgEffect (один раз)
    if (typeof state.settings.bgEffect !== 'string' || !state.settings.bgEffect) {
      state.settings.bgEffect = state.settings.snow !== false ? 'snow' : 'none';
    }

    const curId = state.settings.theme || 'dark';
    const rawPro = PRO_THEMES_CATALOG.find(t => t.id === curId);

    // 1. Сезонную тему выключили (enabled: false)
    if (rawPro && rawPro.enabled === false) {
      let nextId = rawPro.fallbackId || (rawPro.mode === 'light' ? 'light' : 'dark');
      const nextRaw = PRO_THEMES_CATALOG.find(t => t.id === nextId);
      if (nextRaw && (nextRaw.enabled === false || !this.isProActive())) {
        nextId = rawPro.mode === 'light' ? 'light' : 'dark';
      }
      state.settings.theme = nextId;
      if (!silent && typeof showToast === 'function') {
        showToast('Сезонная тема завершена — включена актуальная');
      }
    }

    // 2. Подписка истекла — сбрасываем все PRO-настройки оформления
    if (!this.isProActive()) {
      const afterPro = PRO_THEMES_CATALOG.find(t => t.id === state.settings.theme);
      if (afterPro && afterPro.pro) {
        state.settings.theme = afterPro.mode === 'light' ? 'light' : 'dark';
      }
      if (state.settings.accentColor && state.settings.accentColor !== 'default') {
        state.settings.accentColor = 'default';
      }
      const effCfg = BG_EFFECT_PRESETS.find(e => e.id === state.settings.bgEffect);
      if (effCfg && effCfg.pro) {
        state.settings.bgEffect = 'none';
        state.settings.snow = false;
      }
      if (state.settings.statusEmoji) state.settings.statusEmoji = '';
      if (state.settings.cardStyle && state.settings.cardStyle !== 'classic') {
        state.settings.cardStyle = 'classic';
      }
      if (state.settings.uiDensity && state.settings.uiDensity !== 'normal') {
        state.settings.uiDensity = 'normal';
      }
      if (state.settings.navStyle && state.settings.navStyle !== 'floating') {
        state.settings.navStyle = 'floating';
      }
    }
  },

  applyAccent(accentId) {
    const root = document.documentElement;
    const acc = ACCENT_PRESETS.find(a => a.id === accentId);
    if (!acc || !acc.color || !this.isProActive()) {
      root.removeAttribute('data-custom-accent');
      root.style.removeProperty('--mint');
      root.style.removeProperty('--mint-glow');
      root.style.removeProperty('--blue');
      root.style.removeProperty('--blue-glow');
      root.style.removeProperty('--btn-text');
      return;
    }
    root.setAttribute('data-custom-accent', '1');
    root.style.setProperty('--mint', acc.color);
    root.style.setProperty('--mint-glow', acc.glow);
    root.style.setProperty('--blue', acc.color);
    root.style.setProperty('--blue-glow', acc.glow);
    if (acc.btnText) root.style.setProperty('--btn-text', acc.btnText);
  },

  applyUiPrefs() {
    const root = document.documentElement;
    const isPro = this.isProActive();
    const s = (state && state.settings) || {};

    const cardStyle = (isPro && s.cardStyle) ? s.cardStyle : 'classic';
    if (cardStyle === 'classic') root.removeAttribute('data-card-style');
    else root.setAttribute('data-card-style', cardStyle);

    const density = (isPro && s.uiDensity === 'compact') ? 'compact' : 'normal';
    if (density === 'compact') root.setAttribute('data-density', 'compact');
    else root.removeAttribute('data-density');

    const navStyle = (isPro && s.navStyle === 'docked') ? 'docked' : 'floating';
    if (navStyle === 'docked') root.setAttribute('data-nav-style', 'docked');
    else root.removeAttribute('data-nav-style');
  },

  syncBgEffect(overrideEffectId) {
    const isOverride = overrideEffectId !== undefined;
    const effectId = isOverride ? overrideEffectId : this.getActiveBgEffectId();

    // Синхронизируем встроенный снег (snow.js), чтобы эффекты не накладывались друг на друга
    if (!isOverride && state && state.settings) {
      const wantSnow = effectId === 'snow';
      if (state.settings.snow !== wantSnow) {
        state.settings.snow = wantSnow;
      }
      if (typeof syncSnow === 'function') syncSnow();
    }

    const layerKey = (effectId === 'snow' || effectId === 'none') ? 'none' : effectId;
    if (lastRenderedBgEffect === layerKey) return;
    lastRenderedBgEffect = layerKey;

    const oldLayer = document.getElementById('pro-bg-effect-layer');
    if (oldLayer) oldLayer.remove();
    if (layerKey === 'none') return;

    const layer = document.createElement('div');
    layer.id = 'pro-bg-effect-layer';
    layer.className = 'pro-bg-layer';

    if (layerKey === 'sparkles') {
      let html = '';
      for (let i = 0; i < 24; i++) {
        const left = (i * 4.3 + (i % 3) * 2) % 100;
        const size = 3 + (i % 4);
        const dur = 6 + (i % 6) * 1.3;
        const delay = (i % 7) * -1.4;
        html += `<span class="pro-sparkle" style="left:${left}%;width:${size}px;height:${size}px;animation-duration:${dur}s;animation-delay:${delay}s"></span>`;
      }
      layer.innerHTML = html;
    } else if (layerKey === 'stars') {
      let html = '';
      for (let i = 0; i < 36; i++) {
        const left = (i * 19.7) % 98;
        const top = (i * 13.3) % 94;
        const size = 1.5 + (i % 3) * 0.8;
        const dur = 2.2 + (i % 5) * 0.7;
        const delay = (i % 6) * -0.6;
        html += `<span class="pro-star" style="left:${left}%;top:${top}%;width:${size}px;height:${size}px;animation-duration:${dur}s;animation-delay:${delay}s"></span>`;
      }
      layer.innerHTML = html;
    } else if (layerKey === 'rain') {
      let html = '';
      for (let i = 0; i < 32; i++) {
        const left = (i * 3.15) % 100;
        const dur = 0.85 + (i % 5) * 0.15;
        const delay = (i % 8) * -0.25;
        html += `<span class="pro-rain-drop" style="left:${left}%;animation-duration:${dur}s;animation-delay:${delay}s"></span>`;
      }
      layer.innerHTML = html;
    } else if (layerKey === 'aurora') {
      layer.innerHTML = '<div class="pro-aurora"></div>';
    }

    document.body.appendChild(layer);
  },

  syncFestiveDecor(themeId) {
    const showDecor = themeId === 'newyear' && this.isFestiveDecorEnabled();
    const existing = document.getElementById('ny-garland-bar');
    if (showDecor) {
      if (!existing) {
        const bar = document.createElement('div');
        bar.id = 'ny-garland-bar';
        bar.className = 'ny-garland';
        bar.innerHTML = Array.from({ length: 16 }).map(() => '<span class="ny-bulb"></span>').join('');
        document.body.appendChild(bar);
      }
    } else if (existing) {
      existing.remove();
    }

    const checkinTitle = document.querySelector('.checkin-banner-title');
    if (checkinTitle) {
      checkinTitle.textContent = showDecor
        ? '🎁 Итог дня за 30 секунд'
        : '✨ Итог дня за 30 секунд';
    }

    const progTitle = document.querySelector('.prog-title');
    if (progTitle) {
      if (showDecor) {
        const pct = parseInt((document.getElementById('prog-pct') || {}).textContent || '0', 10);
        progTitle.textContent = pct >= 80 ? 'Прогресс: 🎄' : 'Прогресс: ⛄';
      } else {
        progTitle.textContent = 'Прогресс:';
      }
    }

    this.applyUiPrefs();
    if (!this.isPreviewing()) this.syncBgEffect();
  },

  selectTheme(themeId) {
    const item = this.getById(themeId);
    if (!item) return;

    if (item.pro && !this.isProActive()) {
      this.startPreview(item);
      return;
    }

    this.stopPreview(false);
    state.settings.theme = item.id;
    applyTheme(item.id);
    haptic('light');
    saveAndRender();
    showToast(`Тема «${item.name}» выбрана`);
  },

  selectAccent(accentId) {
    if (accentId !== 'default' && !this.isProActive()) {
      showToast('Свой цвет акцента доступен в Premium');
      if (typeof openPremiumModal === 'function') openPremiumModal();
      return;
    }
    state.settings.accentColor = accentId;
    this.applyAccent(accentId);
    haptic('light');
    saveAndRender();
    this.renderPicker();
    const acc = ACCENT_PRESETS.find(a => a.id === accentId);
    showToast(acc ? `Акцент: ${acc.name}` : 'Акцент обновлён');
  },

  selectStatusEmoji(emoji) {
    if (emoji && !this.isProActive()) {
      showToast('Значок статуса у имени доступен в Premium');
      if (typeof openPremiumModal === 'function') openPremiumModal();
      return;
    }
    state.settings.statusEmoji = emoji;
    haptic('light');
    saveAndRender();
    this.renderPicker();
    showToast(emoji ? `Значок статуса: ${emoji}` : 'Значок статуса убран');
  },

  selectBgEffect(effectId) {
    const eff = BG_EFFECT_PRESETS.find(e => e.id === effectId);
    if (!eff) return;
    if (eff.pro && !this.isProActive()) {
      showToast('Этот фоновый эффект доступен в Premium');
      if (typeof openPremiumModal === 'function') openPremiumModal();
      return;
    }
    state.settings.bgEffect = eff.id;
    state.settings.snow = (eff.id === 'snow');
    if (typeof syncSnow === 'function') syncSnow();
    this.syncBgEffect(eff.id);
    haptic('light');
    saveAndRender();
    this.renderPicker();
    showToast(eff.id === 'none' ? 'Фоновый эффект выключен' : `Эффект: ${eff.name}`);
  },

  toggleFestiveDecor() {
    state.settings.festiveDecor = !this.isFestiveDecorEnabled();
    haptic('light');
    saveAndRender();
    this.syncFestiveDecor(this.getActiveThemeId());
    this.renderPicker();
    showToast(state.settings.festiveDecor ? 'Праздничный декор включён' : 'Праздничный декор скрыт');
  },

  selectCardStyle(styleId) {
    const cfg = CARD_STYLE_PRESETS.find(c => c.id === styleId);
    if (!cfg) return;
    if (cfg.pro && !this.isProActive()) {
      showToast('Стили карточек доступны в Premium');
      if (typeof openPremiumModal === 'function') openPremiumModal();
      return;
    }
    state.settings.cardStyle = cfg.id;
    this.applyUiPrefs();
    haptic('light');
    saveAndRender();
    this.renderPicker();
    showToast(`Стиль карточек: ${cfg.name}`);
  },

  selectDensity(mode) {
    if (mode === 'compact' && !this.isProActive()) {
      showToast('Компактный режим доступен в Premium');
      if (typeof openPremiumModal === 'function') openPremiumModal();
      return;
    }
    state.settings.uiDensity = mode;
    this.applyUiPrefs();
    haptic('light');
    saveAndRender();
    this.renderPicker();
    showToast(mode === 'compact' ? 'Включена компактная плотность' : 'Обычная плотность');
  },

  selectNavStyle(mode) {
    if (mode === 'docked' && !this.isProActive()) {
      showToast('Выбор стиля панели доступен в Premium');
      if (typeof openPremiumModal === 'function') openPremiumModal();
      return;
    }
    state.settings.navStyle = mode;
    this.applyUiPrefs();
    haptic('light');
    saveAndRender();
    this.renderPicker();
    showToast(mode === 'docked' ? 'Панель во всю ширину' : 'Парящая капсула');
  },

  updatePreviewBanner() {
    const banner = document.getElementById('theme-preview-banner');
    if (!banner || !themePreviewItem) return;
    const isHome = typeof currentTab !== 'undefined' && currentTab === 'today';
    banner.innerHTML = `
      <span>👀 «${esc(themePreviewItem.name)}» • ${themePreviewLeft}с</span>
      <div class="preview-actions">
        ${isHome ? '' : `<button type="button" class="qdate-btn" onclick="switchTab('today')">На главную</button>`}
        <button type="button" class="qdate-btn active" onclick="LifeThemes.stopPreview(true); openPremiumModal()">PRO</button>
      </div>
    `;
  },

  startPreview(item) {
    this.stopPreview(false);
    themePreviewPrev = (state.settings && state.settings.theme) || 'dark';
    themePreviewItem = item;
    themePreviewLeft = PREVIEW_DURATION_SEC;

    document.documentElement.setAttribute('data-theme', item.id);
    this.syncFestiveDecor(item.id);
    if (item.id === 'newyear') this.syncBgEffect('sparkles');
    else this.syncBgEffect('none');
    if (typeof renderDashboard === 'function') renderDashboard();

    let banner = document.getElementById('theme-preview-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'theme-preview-banner';
      banner.className = 'preview-banner';
      document.body.appendChild(banner);
    }
    this.updatePreviewBanner();

    themePreviewTick = setInterval(() => {
      themePreviewLeft -= 1;
      if (themePreviewLeft > 0) this.updatePreviewBanner();
    }, 1000);

    themePreviewTimer = setTimeout(() => {
      this.stopPreview(true);
      if (typeof openPremiumModal === 'function') openPremiumModal();
    }, PREVIEW_DURATION_SEC * 1000);
  },

  stopPreview(restore) {
    if (themePreviewTimer) {
      clearTimeout(themePreviewTimer);
      themePreviewTimer = null;
    }
    if (themePreviewTick) {
      clearInterval(themePreviewTick);
      themePreviewTick = null;
    }
    const prev = themePreviewPrev;
    themePreviewItem = null;
    themePreviewPrev = null;

    const banner = document.getElementById('theme-preview-banner');
    if (banner) banner.remove();

    if (restore && prev) {
      document.documentElement.setAttribute('data-theme', prev);
      this.syncFestiveDecor(prev);
      this.syncBgEffect();
      if (typeof renderDashboard === 'function') renderDashboard();
    }
  },

  renderPicker() {
    const box = document.getElementById('theme-presets-list');
    if (!box) return;
    const curId = (state.settings && state.settings.theme) || 'dark';
    const isPro = this.isProActive();
    const all = this.getAllActiveThemes();

    const groups = [
      { key: 'free', title: 'Базовые' },
      { key: 'seasonal', title: 'Сезонные (Premium)' },
      { key: 'pro', title: 'Коллекция Premium' }
    ];

    let themesHtml = '';
    groups.forEach(g => {
      const items = all.filter(t => t.group === g.key);
      if (!items.length) return;
      themesHtml += `<div class="theme-group-lbl">${g.title}</div>`;
      themesHtml += items.map(p => {
        const active = p.id === curId;
        const locked = p.pro && !isPro;
        const modeLbl = p.mode === 'light' ? 'Светлая' : 'Тёмная';
        return `
          <button type="button" class="theme-card ${active ? 'active' : ''}" onclick="LifeThemes.selectTheme('${p.id}')">
            <div class="theme-card-top">
              <div>
                <div class="theme-card-name">
                  ${esc(p.name)}
                  <span class="theme-mode-pill">${modeLbl}</span>
                  ${p.group === 'seasonal' ? '<span class="theme-season-pill">СЕЗОН</span>' : ''}
                  ${p.pro ? '<span class="theme-pro-pill">PRO</span>' : ''}
                </div>
                <div class="item-sub" style="margin-top:2px">${esc(p.desc)}</div>
              </div>
              <span class="theme-check">${active ? '✓' : (locked ? '🔒' : '')}</span>
            </div>
            <div class="theme-swatches">
              ${p.colors.map(c => `<i style="background:${c}"></i>`).join('')}
            </div>
          </button>
        `;
      }).join('');
    });

    box.innerHTML = themesHtml;

    // Дополнительные карточки кастомизации (в #appearance-extra-wrap, либо под темами)
    const curAcc = (state.settings && state.settings.accentColor) || 'default';
    const curStatus = (state.settings && state.settings.statusEmoji) || '';
    const curEff = this.getActiveBgEffectId();
    const curCardStyle = (state.settings && state.settings.cardStyle) || 'classic';
    const curDensity = (state.settings && state.settings.uiDensity) || 'normal';
    const curNavStyle = (state.settings && state.settings.navStyle) || 'floating';
    const festiveOn = this.isFestiveDecorEnabled();
    const proPill = isPro ? '' : ' <span class="theme-pro-pill">PRO</span>';

    const extraHtml = `
      <div class="card">
        <div class="theme-group-lbl">Акцентный цвет${proPill}</div>
        <div class="item-sub" style="margin-bottom:6px">Меняет цвет кнопок, прогресса и активных элементов</div>
        <div class="accent-grid">
          ${ACCENT_PRESETS.map(a => {
            const act = a.id === curAcc;
            const bg = a.color || 'linear-gradient(135deg, var(--mint), var(--blue))';
            const checkColor = a.btnText || '#ffffff';
            return `<button type="button" class="accent-dot ${act ? 'active' : ''}" style="background:${bg};color:${checkColor}" title="${esc(a.name)}" onclick="LifeThemes.selectAccent('${a.id}')">${act ? '✓' : ''}</button>`;
          }).join('')}
        </div>

        <div class="theme-group-lbl" style="margin-top:16px">Значок статуса у имени${proPill}</div>
        <div class="item-sub" style="margin-bottom:6px">Отображается на главном экране рядом с вашим именем</div>
        <div class="status-emoji-grid">
          ${STATUS_EMOJI_PRESETS.map(em => {
            const act = em === curStatus;
            const lbl = em || '✕';
            return `<button type="button" class="status-emoji-btn ${act ? 'active' : ''}" onclick="LifeThemes.selectStatusEmoji('${em}')">${lbl}</button>`;
          }).join('')}
        </div>
      </div>

      <div class="card">
        <div class="theme-group-lbl">Фоновый эффект</div>
        <div class="item-sub" style="margin-bottom:6px">Снег доступен бесплатно, остальные эффекты — в Premium</div>
        <div class="effects-grid">
          ${BG_EFFECT_PRESETS.map(e => {
            const act = e.id === curEff;
            const locked = e.pro && !isPro;
            return `
              <button type="button" class="effect-pill-btn ${act ? 'active' : ''}" onclick="LifeThemes.selectBgEffect('${e.id}')">
                <span>${e.icon} ${esc(e.name)}</span>
                <span style="font-size:12px">${act ? '✓' : (locked ? '🔒' : '')}</span>
              </button>
            `;
          }).join('')}
        </div>

        <div class="toggle-row" style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border)">
          <div style="padding-right:10px">
            <div class="item-title" style="font-size:14px">Праздничный декор 🎄</div>
            <div class="item-sub">Гирлянда и смайлики в новогодней теме</div>
          </div>
          <button type="button" class="switch ${festiveOn ? 'on' : ''}" onclick="LifeThemes.toggleFestiveDecor()"></button>
        </div>
      </div>

      <div class="card">
        <div class="theme-group-lbl">Стиль карточек${proPill}</div>
        <div class="style-cards-grid">
          ${CARD_STYLE_PRESETS.map(c => {
            const act = c.id === curCardStyle;
            const locked = c.pro && !isPro;
            return `
              <button type="button" class="style-opt-btn ${act ? 'active' : ''}" onclick="LifeThemes.selectCardStyle('${c.id}')">
                <span style="font-size:18px">${c.icon}</span>
                <span class="style-opt-title">${esc(c.name)}</span>
                <span class="style-opt-sub">${act ? 'Выбрано' : (locked ? '🔒 PRO' : 'Выбрать')}</span>
              </button>
            `;
          }).join('')}
        </div>

        <div class="theme-group-lbl" style="margin-top:16px">Плотность интерфейса${proPill}</div>
        <div class="seg" style="margin-bottom:0">
          <button type="button" class="${curDensity === 'normal' ? 'active' : ''}" onclick="LifeThemes.selectDensity('normal')">Обычная</button>
          <button type="button" class="${curDensity === 'compact' ? 'active' : ''}" onclick="LifeThemes.selectDensity('compact')">${!isPro ? '🔒 ' : ''}Компактная</button>
        </div>

        <div class="theme-group-lbl" style="margin-top:16px">Нижняя панель навигации${proPill}</div>
        <div class="seg" style="margin-bottom:0">
          <button type="button" class="${curNavStyle === 'floating' ? 'active' : ''}" onclick="LifeThemes.selectNavStyle('floating')">Капсула</button>
          <button type="button" class="${curNavStyle === 'docked' ? 'active' : ''}" onclick="LifeThemes.selectNavStyle('docked')">${!isPro ? '🔒 ' : ''}Во всю ширину</button>
        </div>
      </div>
    `;

    const extraBox = document.getElementById('appearance-extra-wrap');
    if (extraBox) {
      extraBox.innerHTML = extraHtml;
    } else {
      box.insertAdjacentHTML('beforeend', `<div style="margin-top:14px">${extraHtml}</div>`);
    }
  }
};
