/* === ФИНАНСЫ PRO: СЧЕТА, ЛИМИТЫ, ПРОГНОЗ, АРХИВ, ШАБЛОНЫ В 1 ТАП, CSV (ПАПКА premium/) === */

const FIN_WALLET_ICONS = ['💳', '💵', '🏦', '🪙', '💎', '💼', '📱', '🐷', '📈', '🛡️'];
const FIN_TEMPLATE_ICONS = ['☕', '🚌', '🛒', '🍔', '⛽', '🚕', '💊', '🎬', '🛍️', '💰', '⚡', '🏠'];

const LifeFinancePro = {
  viewMonth: null,        // 'YYYY-MM' (null = следует за selectedDate)
  searchQuery: '',
  walletFilter: 'all',
  undoTimer: null,
  lastUndoOpId: null,
  modalWalletIcon: '💳',
  modalWalletInclude: true,
  modalEditWalletId: null,
  modalTplIcon: '☕',
  modalTplType: 'expense',

  isProActive() {
    return typeof LifePremium !== 'undefined' && LifePremium.isActive();
  },

  escJs(s) {
    return String(s || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  },

  ensureState() {
    if (typeof state === 'undefined' || !state) return;
    if (!Array.isArray(state.customWallets)) state.customWallets = [];
    if (!state.finCategoryLimits || typeof state.finCategoryLimits !== 'object') state.finCategoryLimits = {};
    if (!Array.isArray(state.finTemplates)) state.finTemplates = [];
  },

  requirePro(featureTitle) {
    if (this.isProActive()) return true;
    if (typeof showToast === 'function') showToast(`${featureTitle} — доступно в Premium`);
    if (typeof openPremiumModal === 'function') openPremiumModal();
    return false;
  },

  /* =========================================================
     1. АРХИВ ПО МЕСЯЦАМ + СПРАВЕДЛИВОЕ СРАВНЕНИЕ (1–N ЧИСЛО)
     ========================================================= */
  getActiveMonthKey() {
    const fallback = (typeof selectedDate === 'string' && selectedDate)
      ? selectedDate.slice(0, 7)
      : todayStr().slice(0, 7);
    if (!this.isProActive()) return fallback;
    return this.viewMonth || fallback;
  },

  shiftMonth(delta) {
    if (!this.requirePro('Архив по месяцам')) return;
    const cur = this.getActiveMonthKey();
    const p = cur.split('-').map(Number);
    const d = new Date(p[0], (p[1] || 1) - 1 + delta, 1);
    this.viewMonth = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    if (typeof finSelectedCatFilter !== 'undefined') finSelectedCatFilter = null;
    haptic('light');
    if (typeof renderFinanceList === 'function') renderFinanceList();
  },

  resetToCurrentMonth() {
    this.viewMonth = null;
    if (typeof finSelectedCatFilter !== 'undefined') finSelectedCatFilter = null;
    haptic('light');
    if (typeof renderFinanceList === 'function') renderFinanceList();
  },

  getDaysInMonth(monthKey) {
    const p = monthKey.split('-').map(Number);
    return new Date(p[0], p[1] || 1, 0).getDate();
  },

  getMonthLabel(monthKey) {
    const d = parseDateKey(monthKey + '-01');
    return `${MONTHS_NOM[d.getMonth()]} ${d.getFullYear()}`;
  },

  getFairComparison(monthKey) {
    const todayKey = todayStr();
    const isCurrent = monthKey === todayKey.slice(0, 7);
    const prevMonth = getPrevMonthKey(monthKey);
    const daysInCur = this.getDaysInMonth(monthKey);
    const daysInPrev = this.getDaysInMonth(prevMonth);
    const cutoffDay = isCurrent ? Math.min(new Date().getDate(), daysInCur) : daysInCur;
    const prevCutoff = Math.min(cutoffDay, daysInPrev);

    let curSum = 0;
    let prevSum = 0;
    const curByCat = new Map();
    const prevByCat = new Map();

    (state.finances || []).forEach(f => {
      if (f.type !== 'expense' || !f.date) return;
      const amt = Number(f.amount || 0);
      const day = parseInt(f.date.slice(8, 10), 10) || 1;
      const cat = f.category || 'Прочее';

      if (f.date.startsWith(monthKey) && day <= cutoffDay) {
        curSum += amt;
        curByCat.set(cat, (curByCat.get(cat) || 0) + amt);
      } else if (f.date.startsWith(prevMonth) && day <= prevCutoff) {
        prevSum += amt;
        prevByCat.set(cat, (prevByCat.get(cat) || 0) + amt);
      }
    });

    const diffPct = prevSum > 0 ? Math.round(((curSum - prevSum) / prevSum) * 100) : null;
    return {
      isCurrent,
      cutoffDay,
      prevCutoff,
      prevMonth,
      curSum,
      prevSum,
      diffPct,
      curByCat,
      prevByCat
    };
  },

  renderMonthHeader(monthKey) {
    const curTodayMonth = todayStr().slice(0, 7);
    const isPro = this.isProActive();
    const isNotCurrent = monthKey !== curTodayMonth;
    return `
      <div class="fin-month-bar">
        <div class="fin-month-nav">
          <button type="button" class="fin-month-btn" onclick="LifeFinancePro.shiftMonth(-1)">‹</button>
          <span class="fin-month-title">
            ${esc(this.getMonthLabel(monthKey))}
            ${!isPro ? '<span class="fin-pro-pill">PRO</span>' : ''}
          </span>
          <button type="button" class="fin-month-btn" onclick="LifeFinancePro.shiftMonth(1)">›</button>
        </div>
        ${isNotCurrent && isPro ? `<button type="button" class="qdate-btn" onclick="LifeFinancePro.resetToCurrentMonth()">Текущий</button>` : ''}
      </div>
    `;
  },

  /* =========================================================
     2. СВОИ СЧЕТА И КОШЕЛЬКИ (БЕЗ ОГРАНИЧЕНИЙ)
     ========================================================= */
  getAllWallets(includeReadonly) {
    this.ensureState();
    const defaults = DEFAULT_WALLETS.map(w => ({
      id: w.id,
      name: w.name,
      icon: w.icon,
      initialBalance: 0,
      includeInTotal: true,
      isDefault: true,
      readonly: false
    }));
    const isPro = this.isProActive();
    const customs = (state.customWallets || []).map(w => ({
      id: w.id,
      name: w.name,
      icon: w.icon || '💳',
      initialBalance: Number(w.initialBalance || 0),
      includeInTotal: w.includeInTotal !== false,
      isDefault: false,
      readonly: !isPro
    }));
    if (isPro || includeReadonly) return defaults.concat(customs);
    return defaults;
  },

  getWalletById(id) {
    return this.getAllWallets(true).find(w => w.id === id) || null;
  },

  getWalletBalances() {
    this.ensureState();
    const bals = {};
    this.getAllWallets(true).forEach(w => {
      bals[w.id] = Number(w.initialBalance || 0);
    });
    (state.finances || []).forEach(f => {
      const amt = Number(f.amount || 0);
      const w = f.walletId || 'card';
      if (f.type === 'income') {
        bals[w] = (bals[w] || 0) + amt;
      } else if (f.type === 'expense') {
        bals[w] = (bals[w] || 0) - amt;
      } else if (f.type === 'transfer') {
        const to = f.toWalletId || 'savings';
        bals[w] = (bals[w] || 0) - amt;
        bals[to] = (bals[to] || 0) + amt;
      }
    });
    return bals;
  },

  getFreeBalanceTotal() {
    const bals = this.getWalletBalances();
    return this.getAllWallets(true)
      .filter(w => w.includeInTotal !== false)
      .reduce((acc, w) => acc + Number(bals[w.id] || 0), 0);
  },

  syncWalletSelects() {
    const wallets = this.getAllWallets(false); // при Free только базовые для новых операций
    const optsHtml = wallets.map(w => `<option value="${esc(w.id)}">${esc(w.icon)} ${esc(w.name)}</option>`).join('');

    ['fm-wallet', 'fm-to-wallet', 'am-wallet'].forEach(elId => {
      const sel = document.getElementById(elId);
      if (!sel) return;
      const prev = sel.value;
      sel.innerHTML = optsHtml;
      if (wallets.some(w => w.id === prev)) {
        sel.value = prev;
      } else if (elId === 'fm-to-wallet' && wallets.some(w => w.id === 'savings')) {
        sel.value = 'savings';
      }
    });
  },

  renderWalletsStrip() {
    const wallets = this.getAllWallets(true);
    const bals = this.getWalletBalances();
    const isPro = this.isProActive();

    const cards = wallets.map(w => {
      const onClick = w.readonly
        ? `LifeFinancePro.requirePro('Операции по своим счетам')`
        : `openFinanceModal({ walletId: '${this.escJs(w.id)}', date: selectedDate })`;
      const editBtn = (!w.isDefault && isPro)
        ? `<button type="button" class="link-btn" style="padding:0;font-size:11px;margin-left:6px" onclick="event.stopPropagation(); LifeFinancePro.openWalletModal('${this.escJs(w.id)}')">✎</button>`
        : '';
      return `
        <div class="wallet-pill ${w.readonly ? 'readonly' : ''}" onclick="${onClick}">
          <div class="wp-top" style="display:flex;align-items:center;justify-content:space-between;width:100%">
            <span>${esc(w.icon)} ${esc(w.name)}${w.readonly ? ' 🔒' : ''}</span>
            ${editBtn}
          </div>
          <div class="wp-val">${fmtMoney(bals[w.id] || 0)}</div>
          ${w.includeInTotal === false ? '<div class="wallet-meta-badge">вне свободного</div>' : ''}
        </div>
      `;
    }).join('');

    const addCard = `
      <div class="wallet-pill add-wallet" onclick="LifeFinancePro.openWalletModal()">
        <div class="wp-top" style="font-weight:700">+ Счёт ${isPro ? '' : '🔒'}</div>
        <div class="wallet-meta-badge">${isPro ? 'Свой кошелёк' : 'PRO'}</div>
      </div>
    `;

    return `<div class="wallet-strip">${cards}${addCard}</div>`;
  },

  openWalletModal(editId) {
    if (!this.requirePro('Свои счета и кошельки')) return;
    this.ensureModals();
    this.ensureState();
    const existing = editId ? (state.customWallets || []).find(w => w.id === editId) : null;
    this.modalEditWalletId = existing ? existing.id : null;
    this.modalWalletIcon = existing ? (existing.icon || '💳') : '💳';
    this.modalWalletInclude = existing ? (existing.includeInTotal !== false) : true;

    document.getElementById('fpw-title').textContent = existing ? 'Редактировать счёт' : 'Новый счёт';
    document.getElementById('fpw-name').value = existing ? existing.name : '';
    document.getElementById('fpw-init').value = existing ? (existing.initialBalance || 0) : '';
    document.getElementById('fpw-del-btn').style.display = existing ? 'block' : 'none';
    this.renderWalletModalControls();
    document.getElementById('fin-pro-wallet-modal').classList.add('open');
  },

  renderWalletModalControls() {
    const grid = document.getElementById('fpw-icons');
    if (grid) {
      grid.innerHTML = FIN_WALLET_ICONS.map(ic => `
        <button type="button" class="fin-icon-btn ${ic === this.modalWalletIcon ? 'active' : ''}" onclick="LifeFinancePro.setModalWalletIcon('${ic}')">${ic}</button>
      `).join('');
    }
    const sw = document.getElementById('fpw-sw-inc');
    if (sw) sw.classList.toggle('on', this.modalWalletInclude);
  },

  setModalWalletIcon(ic) {
    this.modalWalletIcon = ic;
    this.renderWalletModalControls();
  },

  toggleModalWalletInclude() {
    this.modalWalletInclude = !this.modalWalletInclude;
    this.renderWalletModalControls();
  },

  saveWalletFromModal() {
    this.ensureState();
    const name = document.getElementById('fpw-name').value.trim().slice(0, 22);
    const initialBalance = parseFloat(document.getElementById('fpw-init').value) || 0;
    if (!name) return showToast('Введите название счёта');

    if (this.modalEditWalletId) {
      const idx = state.customWallets.findIndex(w => w.id === this.modalEditWalletId);
      if (idx >= 0) {
        state.customWallets[idx] = Object.assign({}, state.customWallets[idx], {
          name,
          icon: this.modalWalletIcon,
          initialBalance,
          includeInTotal: this.modalWalletInclude
        });
      }
      showToast('Счёт обновлён');
    } else {
      state.customWallets.push({
        id: 'w_' + Date.now(),
        name,
        icon: this.modalWalletIcon,
        initialBalance,
        includeInTotal: this.modalWalletInclude
      });
      showToast(`Счёт «${name}» добавлен`);
    }

    document.getElementById('fin-pro-wallet-modal').classList.remove('open');
    this.syncWalletSelects();
    haptic('success');
    saveAndRender();
  },

  deleteWalletFromModal() {
    if (!this.modalEditWalletId) return;
    const w = this.getWalletById(this.modalEditWalletId);
    if (!confirm(`Удалить счёт «${w ? w.name : ''}»? Существующие операции останутся в истории.`)) return;
    state.customWallets = (state.customWallets || []).filter(x => x.id !== this.modalEditWalletId);
    if (this.walletFilter === this.modalEditWalletId) this.walletFilter = 'all';
    document.getElementById('fin-pro-wallet-modal').classList.remove('open');
    this.syncWalletSelects();
    haptic('light');
    saveAndRender();
    showToast('Счёт удалён');
  },

  /* =========================================================
     3. БЫСТРЫЕ ШАБЛОНЫ В 1 ТАП (СРАЗУ + КНОПКА ОТМЕНЫ 5 СЕК)
     ========================================================= */
  renderTemplatesStrip() {
    this.ensureState();
    const isPro = this.isProActive();
    if (!isPro) {
      return `
        <button type="button" class="fin-pro-teaser" onclick="LifeFinancePro.requirePro('Быстрые шаблоны в 1 тап')">
          <div>
            <div class="item-title" style="font-size:14px">⚡ Быстрые шаблоны в 1 тап <span class="fin-pro-pill">PRO</span></div>
            <div class="item-sub">Кофе, проезд, продукты — мгновенная запись одним нажатием</div>
          </div>
          <span class="set-menu-arr">🔒</span>
        </button>
      `;
    }

    const list = state.finTemplates || [];
    const chips = list.map(t => {
      const amtTxt = Number(t.amount) > 0
        ? ((t.type === 'income' ? '+' : '−') + fmtMoney(t.amount))
        : 'ввести сумму';
      return `
        <button type="button" class="fin-tpl-chip" onclick="LifeFinancePro.runTemplate(${t.id})">
          <span class="fin-tpl-ico">${esc(t.icon || '⚡')}</span>
          <span class="fin-tpl-txt">
            <span class="fin-tpl-name">${esc(t.title)}</span>
            <span class="fin-tpl-amt ${t.type === 'income' ? 'inc' : ''}">${amtTxt}</span>
          </span>
        </button>
      `;
    }).join('');

    return `
      <div class="fin-tpl-wrap">
        <div class="fin-tpl-strip">
          ${chips}
          <button type="button" class="fin-tpl-chip add-btn" onclick="LifeFinancePro.openTemplatesModal()">
            <span>⚡ ${list.length ? 'Настроить' : '+ Быстрый шаблон'}</span>
          </button>
        </div>
      </div>
    `;
  },

  runTemplate(id) {
    if (!this.requirePro('Быстрые шаблоны')) return;
    this.ensureState();
    const tpl = (state.finTemplates || []).find(t => t.id === id);
    if (!tpl) return;

    const amount = Number(tpl.amount || 0);
    const walletOk = this.getAllWallets(false).some(w => w.id === tpl.walletId);
    const walletId = walletOk ? tpl.walletId : 'card';

    // Если сумма не фиксирована — открываем предзаполненную шторку
    if (!amount || amount <= 0) {
      openFinanceModal({
        type: tpl.type || 'expense',
        walletId,
        category: tpl.category,
        note: tpl.note || tpl.title,
        date: selectedDate || todayStr()
      });
      setTimeout(() => {
        const inp = document.getElementById('fm-amount');
        if (inp) inp.focus();
      }, 150);
      return;
    }

    // Мгновенная запись
    const opDate = selectedDate || todayStr();
    const opId = Date.now() + Math.floor(Math.random() * 1000);
    const cat = tpl.category || (tpl.type === 'income' ? 'Зарплата' : 'Прочее');
    if (!Array.isArray(state.finances)) state.finances = [];
    state.finances.unshift({
      id: opId,
      type: tpl.type || 'expense',
      amount,
      date: opDate,
      category: cat,
      walletId,
      toWalletId: '',
      note: tpl.note || tpl.title,
      isCar: (tpl.type !== 'income') && cat.startsWith('Авто')
    });

    haptic('success');
    saveAndRender();
    this.showUndoBar(opId, `${tpl.icon || '⚡'} ${tpl.title} (${tpl.type === 'income' ? '+' : '−'}${fmtMoney(amount)})`);
    if (tpl.type !== 'income') {
      this.checkCategoryLimit(cat, opDate);
    }
  },

  showUndoBar(opId, label) {
    if (this.undoTimer) clearTimeout(this.undoTimer);
    this.lastUndoOpId = opId;
    let bar = document.getElementById('fin-pro-undo-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'fin-pro-undo-bar';
      bar.className = 'fin-undo-bar';
      document.body.appendChild(bar);
    }
    bar.innerHTML = `
      <span>✓ ${esc(label)}</span>
      <button type="button" class="fin-undo-btn" onclick="LifeFinancePro.undoLastTemplate()">Отменить</button>
    `;
    this.undoTimer = setTimeout(() => this.hideUndoBar(), 5000);
  },

  hideUndoBar() {
    if (this.undoTimer) {
      clearTimeout(this.undoTimer);
      this.undoTimer = null;
    }
    this.lastUndoOpId = null;
    const bar = document.getElementById('fin-pro-undo-bar');
    if (bar) bar.remove();
  },

  undoLastTemplate() {
    if (!this.lastUndoOpId) return;
    const id = this.lastUndoOpId;
    this.hideUndoBar();
    state.finances = (state.finances || []).filter(x => x.id !== id);
    haptic('light');
    saveAndRender();
    showToast('Операция отменена');
  },

  openTemplatesModal() {
    if (!this.requirePro('Быстрые шаблоны')) return;
    this.ensureModals();
    this.ensureState();
    this.modalTplIcon = '☕';
    this.modalTplType = 'expense';
    document.getElementById('fpt-title').value = '';
    document.getElementById('fpt-amount').value = '';
    document.getElementById('fpt-note').value = '';
    this.renderTemplatesModalControls();
    document.getElementById('fin-pro-tpl-modal').classList.add('open');
  },

  setModalTplType(type) {
    this.modalTplType = type;
    this.renderTemplatesModalControls();
  },

  setModalTplIcon(ic) {
    this.modalTplIcon = ic;
    this.renderTemplatesModalControls();
  },

  renderTemplatesModalControls() {
    this.ensureState();
    const bExp = document.getElementById('fpt-t-exp');
    const bInc = document.getElementById('fpt-t-inc');
    if (bExp) bExp.classList.toggle('active', this.modalTplType === 'expense');
    if (bInc) bInc.classList.toggle('active', this.modalTplType === 'income');

    const catSel = document.getElementById('fpt-cat');
    if (catSel) {
      const list = this.modalTplType === 'income'
        ? FIN_INCOME_CATS
        : getAllExpenseCats().map(c => c.name);
      catSel.innerHTML = list.map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join('');
    }

    const walSel = document.getElementById('fpt-wallet');
    if (walSel) {
      walSel.innerHTML = this.getAllWallets(false)
        .map(w => `<option value="${esc(w.id)}">${esc(w.icon)} ${esc(w.name)}</option>`)
        .join('');
    }

    const icGrid = document.getElementById('fpt-icons');
    if (icGrid) {
      icGrid.innerHTML = FIN_TEMPLATE_ICONS.map(ic => `
        <button type="button" class="fin-icon-btn ${ic === this.modalTplIcon ? 'active' : ''}" onclick="LifeFinancePro.setModalTplIcon('${ic}')">${ic}</button>
      `).join('');
    }

    const listEl = document.getElementById('fpt-existing-list');
    if (listEl) {
      const tpls = state.finTemplates || [];
      listEl.innerHTML = tpls.length ? tpls.map(t => `
        <div class="item" style="padding:8px 0">
          <div class="item-main">
            <div class="item-title" style="font-size:13.5px">${esc(t.icon || '⚡')} ${esc(t.title)}</div>
            <div class="item-sub">${esc(t.category)} • ${Number(t.amount) > 0 ? fmtMoney(t.amount) : 'без суммы'}</div>
          </div>
          <button type="button" class="del" onclick="LifeFinancePro.deleteTemplate(${t.id})">×</button>
        </div>
      `).join('') : '<div class="item-sub" style="padding:6px 0">Шаблонов пока нет</div>';
    }
  },

  saveTemplateFromModal() {
    this.ensureState();
    const title = document.getElementById('fpt-title').value.trim().slice(0, 22);
    const amount = parseFloat(document.getElementById('fpt-amount').value) || 0;
    const category = document.getElementById('fpt-cat').value || 'Прочее';
    const walletId = document.getElementById('fpt-wallet').value || 'card';
    const note = document.getElementById('fpt-note').value.trim();
    if (!title) return showToast('Введите название шаблона');

    state.finTemplates.push({
      id: Date.now() + Math.floor(Math.random() * 1000),
      title,
      icon: this.modalTplIcon,
      type: this.modalTplType,
      category,
      amount,
      walletId,
      note
    });

    document.getElementById('fpt-title').value = '';
    document.getElementById('fpt-amount').value = '';
    document.getElementById('fpt-note').value = '';
    haptic('success');
    saveAndRender();
    this.renderTemplatesModalControls();
    showToast(`Шаблон «${title}» добавлен`);
  },

  deleteTemplate(id) {
    state.finTemplates = (state.finTemplates || []).filter(t => t.id !== id);
    haptic('light');
    saveAndRender();
    this.renderTemplatesModalControls();
  },

  /* =========================================================
     4. ПРОГНОЗ ДО КОНЦА МЕСЯЦА И БЕЗОПАСНЫЙ БЮДЖЕТ НА ДЕНЬ
     ========================================================= */
  renderForecastCard(monthKey, incSum, expSum) {
    if (!this.isProActive()) {
      return `
        <button type="button" class="fin-pro-teaser" onclick="LifeFinancePro.requirePro('Прогноз бюджета и дневной лимит')">
          <div>
            <div class="item-title" style="font-size:14px">📊 Прогноз месяца и лимит на день <span class="fin-pro-pill">PRO</span></div>
            <div class="item-sub">Сколько можно тратить в день + честное сравнение с прошлым месяцем</div>
          </div>
          <span class="set-menu-arr">🔒</span>
        </button>
      `;
    }

    const fair = this.getFairComparison(monthKey);
    const daysInMonth = this.getDaysInMonth(monthKey);

    let momText = 'Нет трат в прошлом месяце для сравнения';
    let momColor = 'var(--muted)';
    if (fair.prevSum > 0 && fair.diffPct !== null) {
      if (fair.diffPct > 0) {
        momText = `↑ +${fair.diffPct}% к прошлому мес. (${fmtMoney(fair.prevSum)})`;
        momColor = 'var(--danger, #ef4444)';
      } else if (fair.diffPct < 0) {
        momText = `↓ −${Math.abs(fair.diffPct)}% экономия (${fmtMoney(fair.prevSum)})`;
        momColor = 'var(--mint)';
      } else {
        momText = `Ровно как в прошлом мес. (${fmtMoney(fair.prevSum)})`;
        momColor = 'var(--text-soft)';
      }
    }

    // Если открыт архивный месяц
    if (!fair.isCurrent) {
      const avgDay = Math.round(expSum / daysInMonth);
      return `
        <div class="card">
          <div class="item-title" style="font-size:15px">📊 Итоги месяца (архив)</div>
          <div class="fin-pro-grid">
            <div class="fin-pro-kpi">
              <div class="fin-pro-kpi-lbl">Средний расход в день</div>
              <div class="fin-pro-kpi-val">${fmtMoney(avgDay)}</div>
              <div class="fin-pro-kpi-sub">за ${daysInMonth} дн.</div>
            </div>
            <div class="fin-pro-kpi">
              <div class="fin-pro-kpi-lbl">Норма сбережений</div>
              <div class="fin-pro-kpi-val ${incSum > expSum ? 'mint' : 'danger'}">${incSum > 0 ? Math.round(((incSum - expSum) / incSum) * 100) + '%' : '—'}</div>
              <div class="fin-pro-kpi-sub">остаток от доходов</div>
            </div>
          </div>
          <div class="fin-mom-bar">
            <span class="item-sub" style="margin:0">К прошлому месяцу</span>
            <b style="color:${momColor}">${momText}</b>
          </div>
        </div>
      `;
    }

    // Текущий месяц: прогноз и безопасный дневной бюджет
    const daysElapsed = Math.max(1, fair.cutoffDay);
    const daysLeft = Math.max(1, daysInMonth - daysElapsed + 1);
    const avgDaily = expSum / daysElapsed;
    const projectedExp = Math.round(avgDaily * daysInMonth);

    const unpaidRec = (state.finRecurring || [])
      .filter(r => r.lastPaidMonth !== monthKey)
      .reduce((a, r) => a + Number(r.amount || 0), 0);

    const rule = (state.settings && state.settings.budgetRule) || { needs: 50, wants: 30, savings: 20 };
    const savPct = Math.max(0, Number(rule.savings || 0));

    let pool = 0;
    let poolSub = '';
    if (incSum > 0) {
      const savReserve = Math.round(incSum * (savPct / 100));
      pool = incSum - expSum - unpaidRec - savReserve;
      poolSub = `осталось ${daysLeft} дн.${unpaidRec > 0 ? ' • платежи ' + fmtMoney(unpaidRec) : ''}${savReserve > 0 ? ' • копить ' + savPct + '%' : ''}`;
    } else {
      const freeBal = this.getFreeBalanceTotal();
      pool = freeBal - unpaidRec;
      poolSub = `от свободного баланса на ${daysLeft} дн.${unpaidRec > 0 ? ' (минус платежи)' : ''}`;
    }

    const safeDaily = Math.max(0, Math.floor(pool / daysLeft));
    const safeCls = pool < 0 ? 'danger' : (safeDaily < avgDaily ? 'amber' : 'mint');
    const projDiffToInc = incSum > 0 ? (incSum - projectedExp) : null;

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:2px">
          <div class="item-title" style="font-size:15px">📊 Прогноз и дневной лимит</div>
          <button type="button" class="link-btn" style="font-size:12px" onclick="openBudgetRuleModal()">Правило ${rule.needs}/${rule.wants}/${rule.savings}</button>
        </div>
        <div class="fin-pro-grid">
          <div class="fin-pro-kpi">
            <div class="fin-pro-kpi-lbl">Безопасно в день</div>
            <div class="fin-pro-kpi-val ${safeCls}">${fmtMoney(safeDaily)}</div>
            <div class="fin-pro-kpi-sub">${pool < 0 ? ('Дефицит: ' + fmtMoney(pool)) : poolSub}</div>
          </div>
          <div class="fin-pro-kpi">
            <div class="fin-pro-kpi-lbl">Прогноз трат за месяц</div>
            <div class="fin-pro-kpi-val ${projDiffToInc !== null && projDiffToInc < 0 ? 'danger' : ''}">${fmtMoney(projectedExp)}</div>
            <div class="fin-pro-kpi-sub">темп ~${fmtMoney(Math.round(avgDaily))}/день</div>
          </div>
        </div>
        <div class="fin-mom-bar">
          <span class="item-sub" style="margin:0">1–${fair.cutoffDay} число к прошлому мес.</span>
          <b style="color:${momColor}">${momText}</b>
        </div>
      </div>
    `;
  },

  /* =========================================================
     5. ЛИМИТЫ ПО КАТЕГОРИЯМ
     ========================================================= */
  getCategoryLimit(catName) {
    this.ensureState();
    const val = Number((state.finCategoryLimits || {})[catName] || 0);
    return val > 0 ? val : 0;
  },

  checkCategoryLimit(catName, dateStr) {
    if (!this.isProActive()) return;
    const limit = this.getCategoryLimit(catName);
    if (!limit) return;
    const mKey = String(dateStr || todayStr()).slice(0, 7);
    const spent = (state.finances || [])
      .filter(f => f.type === 'expense' && (f.category || 'Прочее') === catName && (f.date || '').startsWith(mKey))
      .reduce((a, f) => a + Number(f.amount || 0), 0);
    const pct = Math.round((spent / limit) * 100);
    if (spent >= limit) {
      setTimeout(() => showToast(`⚠️ Превышен лимит «${catName}»: ${fmtMoney(spent)} из ${fmtMoney(limit)}`), 350);
    } else if (pct >= 80) {
      setTimeout(() => showToast(`⚡ «${catName}»: потрачено ${pct}% лимита`), 350);
    }
  },

  openLimitsModal() {
    if (!this.requirePro('Лимиты по категориям')) return;
    this.ensureModals();
    this.ensureState();
    this.renderLimitsModalContent();
    document.getElementById('fin-pro-limit-modal').classList.add('open');
  },

  renderLimitsModalContent() {
    this.ensureState();
    const sel = document.getElementById('fpl-cat');
    if (sel) {
      sel.innerHTML = getAllExpenseCats().map(c => `<option value="${esc(c.name)}">${esc(c.name)}</option>`).join('');
    }
    const listEl = document.getElementById('fpl-list');
    if (!listEl) return;

    const monthKey = this.getActiveMonthKey();
    const limits = Object.entries(state.finCategoryLimits || {}).filter(([, v]) => Number(v) > 0);
    if (!limits.length) {
      listEl.innerHTML = '<div class="item-sub" style="padding:8px 0">Лимиты пока не заданы</div>';
      return;
    }

    listEl.innerHTML = limits.map(([cat, lim]) => {
      const spent = (state.finances || [])
        .filter(f => f.type === 'expense' && (f.category || 'Прочее') === cat && (f.date || '').startsWith(monthKey))
        .reduce((a, f) => a + Number(f.amount || 0), 0);
      const pct = Math.round((spent / lim) * 100);
      const barColor = pct >= 100 ? '#ef4444' : (pct >= 80 ? '#f59e0b' : 'var(--mint)');
      return `
        <div class="bud-row" style="padding:6px 0;border-bottom:1px solid var(--border)">
          <div class="bud-top" style="align-items:center">
            <span>${esc(cat)}</span>
            <span style="display:inline-flex;align-items:center;gap:6px">
              <b>${fmtMoney(spent)} / ${fmtMoney(lim)} (${pct}%)</b>
              <button type="button" class="del" style="font-size:16px" onclick="LifeFinancePro.deleteCategoryLimit('${this.escJs(cat)}')">×</button>
            </span>
          </div>
          <div class="mini-track" style="margin-top:4px;margin-bottom:2px"><div class="mini-fill" style="width:${Math.min(100, pct)}%;background:${barColor}"></div></div>
        </div>
      `;
    }).join('');
  },

  saveCategoryLimitFromModal() {
    this.ensureState();
    const cat = document.getElementById('fpl-cat').value;
    const lim = parseFloat(document.getElementById('fpl-amount').value);
    if (!cat || !lim || lim <= 0) return showToast('Укажите категорию и сумму лимита');
    state.finCategoryLimits[cat] = Math.round(lim);
    document.getElementById('fpl-amount').value = '';
    haptic('success');
    saveAndRender();
    this.renderLimitsModalContent();
    showToast(`Лимит «${cat}»: ${fmtMoney(lim)}/мес`);
  },

  deleteCategoryLimit(catName) {
    this.ensureState();
    delete state.finCategoryLimits[catName];
    haptic('light');
    saveAndRender();
    this.renderLimitsModalContent();
    showToast('Лимит удалён');
  },

  /* =========================================================
     6. ПОИСК, ФИЛЬТР ПО СЧЁТУ И ЭКСПОРТ В CSV
     ========================================================= */
  setSearch(val) {
    this.searchQuery = String(val || '');
    if (typeof renderFinanceList === 'function') renderFinanceList();
  },

  setWalletFilter(val) {
    this.walletFilter = val || 'all';
    if (typeof renderFinanceList === 'function') renderFinanceList();
  },

  renderListTools(monthKey) {
    const isPro = this.isProActive();
    if (!isPro) {
      return `
        <button type="button" class="fin-pro-teaser" style="margin-bottom:10px" onclick="LifeFinancePro.requirePro('Поиск, фильтры и экспорт CSV')">
          <div>
            <div class="item-title" style="font-size:13.5px">🔍 Поиск, фильтр по счёту и экспорт CSV <span class="fin-pro-pill">PRO</span></div>
            <div class="item-sub">Быстрый поиск операций и выгрузка таблицы в Excel</div>
          </div>
          <span class="set-menu-arr">🔒</span>
        </button>
      `;
    }

    const wallets = this.getAllWallets(true);
    return `
      <div class="fin-tools-card">
        <div class="fin-tools-row">
          <input id="fin-pro-search-inp" type="text" value="${esc(this.searchQuery)}" placeholder="🔍 Поиск по сумме, заметке..." oninput="LifeFinancePro.setSearch(this.value)">
          <select onchange="LifeFinancePro.setWalletFilter(this.value)">
            <option value="all" ${this.walletFilter === 'all' ? 'selected' : ''}>Все счета</option>
            ${wallets.map(w => `<option value="${esc(w.id)}" ${this.walletFilter === w.id ? 'selected' : ''}>${esc(w.icon)} ${esc(w.name)}</option>`).join('')}
          </select>
        </div>
        <div class="fin-tools-foot">
          <span class="item-sub" style="margin:0">Период списка: ${esc(this.getMonthLabel(monthKey))}</span>
          <div style="display:flex;gap:6px">
            ${(this.searchQuery || this.walletFilter !== 'all') ? `<button type="button" class="qdate-btn" onclick="LifeFinancePro.resetSearchFilters()">Сброс</button>` : ''}
            <button type="button" class="qdate-btn" style="color:var(--mint);border-color:var(--mint)" onclick="LifeFinancePro.openExportModal()">📥 CSV</button>
          </div>
        </div>
      </div>
    `;
  },

  resetSearchFilters() {
    this.searchQuery = '';
    this.walletFilter = 'all';
    if (typeof renderFinanceList === 'function') renderFinanceList();
  },

  filterOperations(items, monthKey) {
    let out = items;
    if (this.isProActive()) {
      out = out.filter(f => (f.date || '').startsWith(monthKey));
      if (this.walletFilter && this.walletFilter !== 'all') {
        out = out.filter(f => (f.walletId || 'card') === this.walletFilter || f.toWalletId === this.walletFilter);
      }
      const q = this.searchQuery.trim().toLowerCase();
      if (q) {
        out = out.filter(f => {
          const w = this.getWalletById(f.walletId || 'card');
          const hay = [
            f.category || '',
            f.note || '',
            String(f.amount || ''),
            f.date || '',
            w ? w.name : ''
          ].join(' ').toLowerCase();
          return hay.includes(q);
        });
      }
    }
    return out;
  },

  openExportModal() {
    if (!this.requirePro('Экспорт в CSV')) return;
    this.ensureModals();
    const monthKey = this.getActiveMonthKey();
    const lbl = document.getElementById('fpe-month-lbl');
    if (lbl) lbl.textContent = `Выбранный месяц (${this.getMonthLabel(monthKey)})`;
    document.getElementById('fin-pro-export-modal').classList.add('open');
  },

  buildCsv(scope) {
    const monthKey = this.getActiveMonthKey();
    const rows = (state.finances || [])
      .filter(f => scope === 'all' || (f.date || '').startsWith(monthKey))
      .slice()
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

    const escCsv = (val) => {
      const s = String(val === undefined || val === null ? '' : val);
      if (/[;"\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
      return s;
    };

    const typeMap = { expense: 'Расход', income: 'Доход', transfer: 'Перевод' };
    const header = ['Дата', 'Тип', 'Категория', 'Сумма', 'Счёт', 'Куда', 'Комментарий'];
    const lines = [header.join(';')];

    rows.forEach(f => {
      const wFrom = this.getWalletById(f.walletId || 'card');
      const wTo = f.toWalletId ? this.getWalletById(f.toWalletId) : null;
      lines.push([
        escCsv(f.date || ''),
        escCsv(typeMap[f.type] || f.type),
        escCsv(f.category || ''),
        escCsv(String(Number(f.amount || 0)).replace('.', ',')),
        escCsv(wFrom ? wFrom.name : (f.walletId || 'Карта')),
        escCsv(wTo ? wTo.name : ''),
        escCsv(f.note || '')
      ].join(';'));
    });

    return '\uFEFF' + lines.join('\r\n');
  },

  downloadCsv(scope) {
    const csv = this.buildCsv(scope);
    const monthKey = this.getActiveMonthKey();
    const fileName = scope === 'all'
      ? `life_tracker_finances_all.csv`
      : `life_tracker_finances_${monthKey}.csv`;

    try {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      showToast(`Файл ${fileName} сформирован`);
    } catch (e) {
      this.copyCsv(scope);
    }
  },

  copyCsv(scope) {
    const csv = this.buildCsv(scope).replace(/^\uFEFF/, '');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(csv)
        .then(() => showToast('CSV скопирован в буфер обмена'))
        .catch(() => showToast('Не удалось скопировать CSV'));
    } else {
      showToast('Буфер обмена недоступен');
    }
  },

  /* =========================================================
     ДИНАМИЧЕСКИЕ МОДАЛКИ PRO (НЕ ЗАСОРЯЮТ index.html)
     ========================================================= */
  ensureModals() {
    if (document.getElementById('fin-pro-wallet-modal')) return;
    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <!-- Шторка своего счёта -->
      <div class="modal-bg" id="fin-pro-wallet-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title" id="fpw-title">Новый счёт</div>
            <button type="button" class="del" onclick="document.getElementById('fin-pro-wallet-modal').classList.remove('open')">×</button>
          </div>
          <div class="field">
            <label class="field-lbl" for="fpw-name">Название счёта</label>
            <input id="fpw-name" type="text" placeholder="Напр. Тинькофф, Вклад, Кредитка">
          </div>
          <div class="field">
            <span class="field-lbl">Иконка</span>
            <div class="fin-icon-grid" id="fpw-icons"></div>
          </div>
          <div class="field">
            <label class="field-lbl" for="fpw-init">Начальный остаток, ₽</label>
            <input id="fpw-init" type="number" inputmode="decimal" placeholder="0">
          </div>
          <div class="toggle-row" style="margin-bottom:14px">
            <div style="padding-right:10px">
              <div class="item-title" style="font-size:14px">Учитывать в свободном балансе</div>
              <div class="item-sub">Выключите для вкладов, заначки или кредиток</div>
            </div>
            <button type="button" class="switch on" id="fpw-sw-inc" onclick="LifeFinancePro.toggleModalWalletInclude()"></button>
          </div>
          <button type="button" class="btn-blue" onclick="LifeFinancePro.saveWalletFromModal()">Сохранить счёт</button>
          <button type="button" class="btn-danger" id="fpw-del-btn" style="display:none;margin-top:8px" onclick="LifeFinancePro.deleteWalletFromModal()">Удалить счёт</button>
        </div>
      </div>

      <!-- Шторка лимитов категорий -->
      <div class="modal-bg" id="fin-pro-limit-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">🎯 Лимиты по категориям</div>
            <button type="button" class="del" onclick="document.getElementById('fin-pro-limit-modal').classList.remove('open')">×</button>
          </div>
          <div class="row">
            <div style="flex:1.4">
              <label class="field-lbl" for="fpl-cat">Категория</label>
              <select id="fpl-cat"></select>
            </div>
            <div style="flex:1">
              <label class="field-lbl" for="fpl-amount">Лимит / мес, ₽</label>
              <input id="fpl-amount" type="number" inputmode="decimal" placeholder="5000">
            </div>
          </div>
          <button type="button" class="btn-blue" style="margin-bottom:14px" onclick="LifeFinancePro.saveCategoryLimitFromModal()">Задать лимит</button>
          <span class="field-lbl">Активные лимиты</span>
          <div id="fpl-list" style="max-height:240px;overflow-y:auto"></div>
        </div>
      </div>

      <!-- Шторка быстрых шаблонов -->
      <div class="modal-bg" id="fin-pro-tpl-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">⚡ Быстрые шаблоны</div>
            <button type="button" class="del" onclick="document.getElementById('fin-pro-tpl-modal').classList.remove('open')">×</button>
          </div>
          <div class="seg" style="margin-bottom:10px">
            <button type="button" id="fpt-t-exp" class="active" onclick="LifeFinancePro.setModalTplType('expense')">Расход</button>
            <button type="button" id="fpt-t-inc" onclick="LifeFinancePro.setModalTplType('income')">Доход</button>
          </div>
          <div class="row">
            <div style="flex:1.4">
              <label class="field-lbl" for="fpt-title">Название кнопки</label>
              <input id="fpt-title" type="text" placeholder="Напр. Кофе, Проезд">
            </div>
            <div style="flex:1">
              <label class="field-lbl" for="fpt-amount">Сумма (0 = ввод)</label>
              <input id="fpt-amount" type="number" inputmode="decimal" placeholder="250">
            </div>
          </div>
          <div class="field">
            <span class="field-lbl">Иконка</span>
            <div class="fin-icon-grid" id="fpt-icons"></div>
          </div>
          <div class="row">
            <div style="flex:1">
              <label class="field-lbl" for="fpt-cat">Категория</label>
              <select id="fpt-cat"></select>
            </div>
            <div style="flex:1">
              <label class="field-lbl" for="fpt-wallet">Счёт</label>
              <select id="fpt-wallet"></select>
            </div>
          </div>
          <div class="field">
            <label class="field-lbl" for="fpt-note">Комментарий (необяз.)</label>
            <input id="fpt-note" type="text" placeholder="Автоподпись операции">
          </div>
          <button type="button" class="btn-blue" style="margin-bottom:14px" onclick="LifeFinancePro.saveTemplateFromModal()">+ Добавить шаблон</button>
          <span class="field-lbl">Мои шаблоны</span>
          <div id="fpt-existing-list" style="max-height:190px;overflow-y:auto"></div>
        </div>
      </div>

      <!-- Шторка экспорта CSV -->
      <div class="modal-bg" id="fin-pro-export-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">📥 Экспорт в CSV (Excel)</div>
            <button type="button" class="del" onclick="document.getElementById('fin-pro-export-modal').classList.remove('open')">×</button>
          </div>
          <div class="item-sub" style="margin-bottom:12px">Файл в кодировке UTF-8 с разделителем «;» — открывается в Excel и Google Таблицах без кракозябр.</div>
          <div class="card" style="margin-bottom:10px">
            <div class="item-title" id="fpe-month-lbl" style="font-size:14px;margin-bottom:8px">Выбранный месяц</div>
            <div class="row" style="margin-bottom:0">
              <button type="button" class="btn-blue" style="flex:1;margin-bottom:0" onclick="LifeFinancePro.downloadCsv('month')">Скачать .csv</button>
              <button type="button" class="btn-ghost" style="flex:1;margin-bottom:0" onclick="LifeFinancePro.copyCsv('month')">Скопировать</button>
            </div>
          </div>
          <div class="card" style="margin-bottom:0">
            <div class="item-title" style="font-size:14px;margin-bottom:8px">Вся история операций</div>
            <div class="row" style="margin-bottom:0">
              <button type="button" class="btn-blue" style="flex:1;margin-bottom:0" onclick="LifeFinancePro.downloadCsv('all')">Скачать .csv</button>
              <button type="button" class="btn-ghost" style="flex:1;margin-bottom:0" onclick="LifeFinancePro.copyCsv('all')">Скопировать</button>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
  }
};
