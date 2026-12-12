/* === PREMIUM И СЕЗОННЫЕ ТЕМЫ + АКЦЕНТЫ + ФОНОВЫЕ ЭФФЕКТЫ (ПАПКА premium/) === */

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
  { id: 'default', name: 'По теме',   color: '',        glow: '' },
  { id: 'mint',    name: 'Мята',      color: '#74d99f', glow: 'rgba(116, 217, 159, 0.18)' },
  { id: 'blue',    name: 'Небо',      color: '#3b82f6', glow: 'rgba(59, 130, 246, 0.18)' },
  { id: 'gold',    name: 'Золото',    color: '#fbbf24', glow: 'rgba(251, 191, 36, 0.18)' },
  { id: 'purple',  name: 'Фиолет',    color: '#a855f7', glow: 'rgba(168, 85, 247, 0.18)' },
  { id: 'coral',   name: 'Коралл',    color: '#fb7185', glow: 'rgba(251, 113, 133, 0.18)' },
  { id: 'cyan',    name: 'Бирюза',    color: '#22d3ee', glow: 'rgba(34, 211, 238, 0.18)' }
];

const BG_EFFECT_PRESETS = [
  { id: 'none',     name: 'Выкл',            icon: '🚫', pro: false },
  { id: 'sparkles', name: 'Золотые искры',   icon: '✨', pro: true },
  { id: 'stars',    name: 'Звёздное небо',   icon: '🌌', pro: true },
  { id: 'rain',     name: 'Лёгкий дождь',    icon: '🌧️', pro: true },
  { id: 'aurora',   name: 'Сияние',          icon: '🌈', pro: true }
];

let themePreviewTimer = null;
let themePreviewPrev = null;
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

  // Автооткат (Вариант А): если сезонную тему выключили или подписка истекла
  enforceAccess(silent) {
    if (!state || !state.settings) return;
    const curId = state.settings.theme || 'dark';
    const rawPro = PRO_THEMES_CATALOG.find(t => t.id === curId);

    // 1. Сезонную тему выключили (enabled: false)
    if (rawPro && rawPro.enabled === false) {
      let nextId = rawPro.fallbackId || 'dark';
      const nextRaw = PRO_THEMES_CATALOG.find(t => t.id === nextId);
      if (nextRaw && (nextRaw.enabled === false || !this.isProActive())) {
        nextId = rawPro.mode === 'light' ? 'light' : 'dark';
      }
      state.settings.theme = nextId;
      if (!silent && typeof showToast === 'function') {
        showToast('Сезонная тема завершена — включена актуальная');
      }
    }

    // 2. Подписка истекла — сбрасываем PRO-тему, акцент и фоновый эффект
    const afterPro = PRO_THEMES_CATALOG.find(t => t.id === state.settings.theme);
    if (afterPro && afterPro.pro && !this.isProActive()) {
      state.settings.theme = afterPro.mode === 'light' ? 'light' : 'dark';
    }
    if (state.settings.accentColor && state.settings.accentColor !== 'default' && !this.isProActive()) {
      state.settings.accentColor = 'default';
    }
    if (state.settings.bgEffect && state.settings.bgEffect !== 'none' && !this.isProActive()) {
      state.settings.bgEffect = 'none';
    }
  },

  applyAccent(accentId) {
    const root = document.documentElement;
    const acc = ACCENT_PRESETS.find(a => a.id === accentId);
    if (!acc || !acc.color || !this.isProActive()) {
      root.style.removeProperty('--mint');
      root.style.removeProperty('--mint-glow');
      return;
    }
    root.style.setProperty('--mint', acc.color);
    root.style.setProperty('--mint-glow', acc.glow);
  },

  syncBgEffect(overrideEffectId) {
    const rawId = overrideEffectId !== undefined
      ? overrideEffectId
      : ((state && state.settings && state.settings.bgEffect) || 'none');
    const effectId = (rawId !== 'none' && !this.isProActive() && overrideEffectId === undefined) ? 'none' : rawId;

    if (lastRenderedBgEffect === effectId) return;
    lastRenderedBgEffect = effectId;

    const oldLayer = document.getElementById('pro-bg-effect-layer');
    if (oldLayer) oldLayer.remove();
    if (!effectId || effectId === 'none') return;

    const layer = document.createElement('div');
    layer.id = 'pro-bg-effect-layer';
    layer.className = 'pro-bg-layer';

    if (effectId === 'sparkles') {
      let html = '';
      for (let i = 0; i < 24; i++) {
        const left = (i * 4.3 + (i % 3) * 2) % 100;
        const size = 3 + (i % 4);
        const dur = 6 + (i % 6) * 1.3;
        const delay = (i % 7) * -1.4;
        html += `<span class="pro-sparkle" style="left:${left}%;width:${size}px;height:${size}px;animation-duration:${dur}s;animation-delay:${delay}s"></span>`;
      }
      layer.innerHTML = html;
    } else if (effectId === 'stars') {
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
    } else if (effectId === 'rain') {
      let html = '';
      for (let i = 0; i < 32; i++) {
        const left = (i * 3.15) % 100;
        const dur = 0.85 + (i % 5) * 0.15;
        const delay = (i % 8) * -0.25;
        html += `<span class="pro-rain-drop" style="left:${left}%;animation-duration:${dur}s;animation-delay:${delay}s"></span>`;
      }
      layer.innerHTML = html;
    } else if (effectId === 'aurora') {
      layer.innerHTML = '<div class="pro-aurora"></div>';
    }

    document.body.appendChild(layer);
  },

  syncFestiveDecor(themeId) {
    const existing = document.getElementById('ny-garland-bar');
    if (themeId === 'newyear') {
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

    // Новогодние смайлики на главном экране
    const checkinTitle = document.querySelector('.checkin-banner-title');
    if (checkinTitle) {
      checkinTitle.textContent = themeId === 'newyear'
        ? '🎁 Итог дня за 30 секунд'
        : '✨ Итог дня за 30 секунд';
    }

    const progTitle = document.querySelector('.prog-title');
    if (progTitle) {
      if (themeId === 'newyear') {
        const pct = parseInt((document.getElementById('prog-pct') || {}).textContent || '0', 10);
        progTitle.textContent = pct >= 80 ? 'Прогресс: 🎄' : 'Прогресс: ⛄';
      } else {
        progTitle.textContent = 'Прогресс:';
      }
    }

    this.syncBgEffect();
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

  selectBgEffect(effectId) {
    const eff = BG_EFFECT_PRESETS.find(e => e.id === effectId);
    if (!eff) return;
    if (eff.pro && !this.isProActive()) {
      showToast('Фоновые эффекты доступны в Premium');
      if (typeof openPremiumModal === 'function') openPremiumModal();
      return;
    }
    state.settings.bgEffect = eff.id;
    this.syncBgEffect(eff.id);
    haptic('light');
    saveAndRender();
    this.renderPicker();
    showToast(eff.id === 'none' ? 'Фоновый эффект выключен' : `Эффект: ${eff.name}`);
  },

  startPreview(item) {
    this.stopPreview(false);
    themePreviewPrev = (state.settings && state.settings.theme) || 'dark';
    document.documentElement.setAttribute('data-theme', item.id);
    this.syncFestiveDecor(item.id);
    if (item.id === 'newyear') this.syncBgEffect('sparkles');

    let banner = document.getElementById('theme-preview-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'theme-preview-banner';
      banner.className = 'preview-banner';
      document.body.appendChild(banner);
    }
    banner.innerHTML = `
      <span>👀 Примерка «${esc(item.name)}» (6 сек)</span>
      <button type="button" class="qdate-btn active" onclick="LifeThemes.stopPreview(true); openPremiumModal()">Открыть PRO</button>
    `;

    themePreviewTimer = setTimeout(() => {
      this.stopPreview(true);
      if (typeof openPremiumModal === 'function') openPremiumModal();
    }, 6000);
  },

  stopPreview(restore) {
    if (themePreviewTimer) {
      clearTimeout(themePreviewTimer);
      themePreviewTimer = null;
    }
    const banner = document.getElementById('theme-preview-banner');
    if (banner) banner.remove();
    if (restore && themePreviewPrev) {
      document.documentElement.setAttribute('data-theme', themePreviewPrev);
      this.syncFestiveDecor(themePreviewPrev);
      this.syncBgEffect();
      themePreviewPrev = null;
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

    let html = '';
    groups.forEach(g => {
      const items = all.filter(t => t.group === g.key);
      if (!items.length) return;
      html += `<div class="theme-group-lbl">${g.title}</div>`;
      html += items.map(p => {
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

    // Блок выбора акцентного цвета
    const curAcc = (state.settings && state.settings.accentColor) || 'default';
    html += `
      <div class="theme-group-lbl" style="margin-top:16px">Акцентный цвет ${isPro ? '' : '<span class="theme-pro-pill" style="margin-left:4px">PRO</span>'}</div>
      <div class="accent-grid">
        ${ACCENT_PRESETS.map(a => {
          const act = a.id === curAcc;
          const bg = a.color || 'linear-gradient(135deg, var(--mint), var(--blue))';
          return `<button type="button" class="accent-dot ${act ? 'active' : ''}" style="background:${bg}" title="${esc(a.name)}" onclick="LifeThemes.selectAccent('${a.id}')">${act ? '✓' : ''}</button>`;
        }).join('')}
      </div>
    `;

    // Блок выбора фонового эффекта
    const curEff = (state.settings && state.settings.bgEffect) || 'none';
    html += `
      <div class="theme-group-lbl" style="margin-top:16px">Фоновые эффекты ${isPro ? '' : '<span class="theme-pro-pill" style="margin-left:4px">PRO</span>'}</div>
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
    `;

    box.innerHTML = html;
  }
};
