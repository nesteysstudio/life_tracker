let editingFinId = null;
let fmOpType = 'expense'; // 'expense' | 'income' | 'transfer'

function updateFloatingFinBtn() {
  const wrap = document.getElementById('fab-fin-wrap');
  if (!wrap) return;
  wrap.classList.toggle('visible', currentTab === 'spheres' && activeSphere === 'finance');
}

function setFinFilter(f) {
  finFilter = f;
  ['all', 'expense', 'income', 'food'].forEach(k => {
    const btn = document.getElementById('ff-' + k);
    if (btn) btn.classList.toggle('active', k === f);
  });
  renderFinanceList();
}

function getWalletBalances() {
  const bal = { card: 0, cash: 0, savings: 0 };
  (state.finances || []).forEach(f => {
    const amt = Number(f.amount || 0);
    const w = f.walletId || 'card';
    if (f.type === 'income') {
      bal[w] = (bal[w] || 0) + amt;
    } else if (f.type === 'transfer') {
      const to = f.toWalletId || 'savings';
      bal[w] = (bal[w] || 0) - amt;
      bal[to] = (bal[to] || 0) + amt;
    } else {
      bal[w] = (bal[w] || 0) - amt;
    }
  });
  return bal;
}

function getExpenseMeta(catName) {
  return FIN_EXPENSE_CATS.find(c => c.name === catName) || { name: catName, bucket: 'wants', color: '#94a3b8' };
}

function getDaysLeftInMonth(dateKey) {
  const d = parseDateKey(dateKey);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return Math.max(1, lastDay - d.getDate() + 1);
}

/* --- Создание и редактирование финансовой операции --- */
function populateFmCategories(type, selectedCat) {
  const sel = document.getElementById('fm-cat');
  if (!sel) return;
  if (type === 'income') {
    sel.innerHTML = FIN_INCOME_CATS.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
  } else {
    sel.innerHTML = FIN_EXPENSE_CATS.map(c => `<option value="${esc(c.name)}">${esc(c.name)}</option>`).join('');
  }
  if (selectedCat) sel.value = selectedCat;
}

function setFmOpType(type) {
  fmOpType = type;
  ['expense', 'income', 'transfer'].forEach(t => {
    const b = document.getElementById('ft-' + t);
    if (b) b.classList.toggle('active', t === type);
  });
  document.getElementById('fm-cat-wrap').style.display = (type === 'transfer') ? 'none' : 'block';
  document.getElementById('fm-to-wallet-wrap').style.display = (type === 'transfer') ? 'block' : 'none';
  if (type !== 'transfer') populateFmCategories(type);
}

function openFinanceModal(opts) {
  const o = opts || {};
  editingFinId = null;
  const qm = document.getElementById('quick-modal');
  if (qm) qm.classList.remove('open');

  document.getElementById('fm-modal-title').textContent = 'Новая операция';
  document.getElementById('fm-submit-btn').textContent = 'Сохранить операцию';
  document.getElementById('fm-amount').value = '';
  document.getElementById('fm-date').value = o.date || selectedDate || todayStr();
  document.getElementById('fm-wallet').value = 'card';
  document.getElementById('fm-to-wallet').value = 'savings';
  document.getElementById('fm-note').value = '';

  const startType = o.type || 'expense';
  setFmOpType(startType);
  if (o.category && startType !== 'transfer') {
    populateFmCategories(startType, o.category);
  }
  document.getElementById('finance-modal').classList.add('open');
}

function openEditFinanceModal(id) {
  const f = state.finances.find(x => x.id === id);
  if (!f) return;
  editingFinId = id;

  document.getElementById('fm-modal-title').textContent = 'Редактировать операцию';
  document.getElementById('fm-submit-btn').textContent = 'Сохранить изменения';
  document.getElementById('fm-amount').value = f.amount || '';
  document.getElementById('fm-date').value = f.date || selectedDate || todayStr();
  document.getElementById('fm-wallet').value = f.walletId || 'card';
  document.getElementById('fm-to-wallet').value = f.toWalletId || 'savings';
  document.getElementById('fm-note').value = f.note || '';

  const type = f.type || 'expense';
  fmOpType = type;
  ['expense', 'income', 'transfer'].forEach(t => {
    const b = document.getElementById('ft-' + t);
    if (b) b.classList.toggle('active', t === type);
  });
  document.getElementById('fm-cat-wrap').style.display = (type === 'transfer') ? 'none' : 'block';
  document.getElementById('fm-to-wallet-wrap').style.display = (type === 'transfer') ? 'block' : 'none';
  if (type !== 'transfer') populateFmCategories(type, f.category);

  document.getElementById('finance-modal').classList.add('open');
}

function closeFinanceModal() {
  editingFinId = null;
  if (document.activeElement) {
    try { document.activeElement.blur(); } catch (e) {}
  }
  document.getElementById('finance-modal').classList.remove('open');
}

function saveFinanceFromModal() {
  const amount = parseFloat(document.getElementById('fm-amount').value);
  if (!amount || amount <= 0) {
    showToast('Укажите сумму операции');
    return;
  }
  const date = document.getElementById('fm-date').value || selectedDate || todayStr();
  const walletId = document.getElementById('fm-wallet').value || 'card';
  const toWalletId = document.getElementById('fm-to-wallet').value || 'savings';
  const category = (fmOpType === 'transfer') ? 'Перевод' : document.getElementById('fm-cat').value;
  const note = document.getElementById('fm-note').value.trim();

  if (fmOpType === 'transfer' && walletId === toWalletId) {
    showToast('Выберите разные счета для перевода');
    return;
  }

  if (editingFinId !== null) {
    const item = state.finances.find(x => x.id === editingFinId);
    if (item) {
      item.type = fmOpType;
      item.amount = amount;
      item.date = date;
      item.walletId = walletId;
      item.toWalletId = (fmOpType === 'transfer') ? toWalletId : '';
      item.category = category;
      item.isCar = (fmOpType === 'expense' && category.startsWith('Авто'));
      item.note = note;
    }
    closeFinanceModal();
    haptic('success');
    saveAndRender();
    showToast('Данные сохранены — операция обновлена');
    return;
  }

  state.finances.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    type: fmOpType,
    amount,
    date,
    walletId,
    toWalletId: (fmOpType === 'transfer') ? toWalletId : '',
    category,
    isCar: (fmOpType === 'expense' && category.startsWith('Авто')),
    note
  });

  closeFinanceModal();
  haptic('success');
  saveAndRender();
  showToast('Данные сохранены — операция добавлена');
}

function openAutoExpenseModal() {
  openFinanceModal({ type: 'expense', category: 'Авто: Бензин' });
}

/* --- Правило лимитов от дохода (50/30/20) --- */
function openBudgetRuleModal() {
  const r = state.settings.budgetRule || { needs: 50, wants: 30, savings: 20 };
  document.getElementById('br-needs').value = r.needs;
  document.getElementById('br-wants').value = r.wants;
  document.getElementById('br-savings').value = r.savings;
  document.getElementById('budget-rule-modal').classList.add('open');
}

function saveBudgetRule() {
  const n = Math.max(0, parseInt(document.getElementById('br-needs').value, 10) || 0);
  const w = Math.max(0, parseInt(document.getElementById('br-wants').value, 10) || 0);
  const s = Math.max(0, parseInt(document.getElementById('br-savings').value, 10) || 0);
  if (n + w + s !== 100) {
    showToast('Сумма процентов должна быть 100%');
    return;
  }
  state.settings.budgetRule = { needs: n, wants: w, savings: s };
  document.getElementById('budget-rule-modal').classList.remove('open');
  haptic('success');
  saveAndRender();
  showToast('Правило бюджета сохранено');
}

/* --- Финансовые цели (Копилки) --- */
function openGoalModal() {
  document.getElementById('gm-title').value = '';
  document.getElementById('gm-target').value = '';
  document.getElementById('gm-saved').value = '';
  document.getElementById('goal-modal').classList.add('open');
}

function saveGoalFromModal() {
  const title = document.getElementById('gm-title').value.trim();
  const target = parseFloat(document.getElementById('gm-target').value);
  const saved = parseFloat(document.getElementById('gm-saved').value) || 0;
  if (!title || !target || target <= 0) {
    showToast('Укажите название и целевую сумму');
    return;
  }
  if (!Array.isArray(state.finGoals)) state.finGoals = [];
  state.finGoals.unshift({ id: Date.now(), title, target, saved });
  document.getElementById('goal-modal').classList.remove('open');
  haptic('success');
  saveAndRender();
  showToast('Цель накопления создана');
}

function topUpGoal(id) {
  const g = (state.finGoals || []).find(x => x.id === id);
  if (!g) return;
  const raw = prompt('На сколько пополнить «' + g.title + '», ₽?', '1000');
  const add = parseFloat(raw);
  if (!add || add <= 0) return;
  g.saved = (g.saved || 0) + add;
  haptic('success');
  saveAndRender();
  showToast('Копилка пополнена на ' + fmtMoney(add));
}

/* --- Регулярные платежи --- */
function openRecurringModal() {
  document.getElementById('rm-title').value = '';
  document.getElementById('rm-amount').value = '';
  document.getElementById('rm-day').value = '10';
  document.getElementById('rec-modal').classList.add('open');
}

function saveRecurringFromModal() {
  const title = document.getElementById('rm-title').value.trim();
  const amount = parseFloat(document.getElementById('rm-amount').value);
  const day = Math.min(31, Math.max(1, parseInt(document.getElementById('rm-day').value, 10) || 1));
  if (!title || !amount || amount <= 0) {
    showToast('Укажите название и сумму платежа');
    return;
  }
  if (!Array.isArray(state.finRecurring)) state.finRecurring = [];
  state.finRecurring.unshift({ id: Date.now(), title, amount, day, paidMonths: {} });
  document.getElementById('rec-modal').classList.remove('open');
  haptic('success');
  saveAndRender();
  showToast('Регулярный платёж добавлен');
}

function toggleRecurringPaid(id) {
  const r = (state.finRecurring || []).find(x => x.id === id);
  if (!r) return;
  if (!r.paidMonths) r.paidMonths = {};
  const mKey = selectedDate.slice(0, 7);
  if (r.paidMonths[mKey]) {
    delete r.paidMonths[mKey];
    saveAndRender();
    showToast('Отметка оплаты снята');
  } else {
    r.paidMonths[mKey] = true;
    state.finances.unshift({
      id: Date.now(),
      type: 'expense',
      amount: r.amount,
      date: selectedDate,
      walletId: 'card',
      category: 'Жильё и связь',
      isCar: false,
      note: 'Автоплатёж: ' + r.title
    });
    haptic('success');
    saveAndRender();
    showToast('Оплачено и записано в расходы');
  }
}

/* --- Главный рендер раздела Финансы --- */
function renderFinanceList() {
  const heroEl = document.getElementById('fin-hero-card');
  if (!heroEl) return;

  const monthKey = selectedDate.slice(0, 7);
  const mOps = state.finances.filter(f => (f.date || '').startsWith(monthKey));
  const mIncome = mOps.filter(f => f.type === 'income').reduce((a, f) => a + f.amount, 0);
  const mExpense = mOps.filter(f => f.type === 'expense').reduce((a, f) => a + f.amount, 0);
  const cashflow = mIncome - mExpense;

  const unpaidRec = (state.finRecurring || [])
    .filter(r => !(r.paidMonths && r.paidMonths[monthKey]))
    .reduce((a, r) => a + Number(r.amount || 0), 0);

  const daysLeft = getDaysLeftInMonth(selectedDate);
  const freePool = Math.max(0, cashflow - unpaidRec);
  const dailySafe = Math.floor(freePool / daysLeft);

  heroEl.innerHTML = `
    <div class="fin-hero-top">
      <div>
        <div class="item-sub">Денежный поток за месяц</div>
        <div class="fin-flow-val ${cashflow < 0 ? 'neg' : ''}">${fmtMoney(cashflow)}</div>
      </div>
      <div class="fin-hero-btns">
        <button class="pill-mini inc" onclick="openFinanceModal({ type: 'income' })">+ Доход</button>
        <button class="pill-mini exp" onclick="openFinanceModal({ type: 'expense' })">− Расход</button>
      </div>
    </div>
    <div class="fin-kpis">
      <div class="fk-box">
        <span>Доходы</span>
        <b class="inc">+${fmtMoney(mIncome)}</b>
      </div>
      <div class="fk-box">
        <span>Расходы</span>
        <b class="exp">−${fmtMoney(mExpense)}</b>
      </div>
      <div class="fk-box">
        <span>Можно в день</span>
        <b>${fmtMoney(dailySafe)}</b>
      </div>
    </div>
  `;

  // Счета и переводы
  const wWrap = document.getElementById('fin-wallets-wrap');
  if (wWrap) {
    const bals = getWalletBalances();
    wWrap.innerHTML = `
      <div class="wallet-strip">
        ${DEFAULT_WALLETS.map(w => `
          <div class="wallet-pill" onclick="openFinanceModal({ type: 'transfer' })">
            <div class="wp-top">${w.icon} ${esc(w.name)}</div>
            <div class="wp-val">${fmtMoney(bals[w.id] || 0)}</div>
          </div>
        `).join('')}
      </div>
    `;
  }

  // Умный бюджет от реального дохода (50/30/20)
  const bWrap = document.getElementById('fin-budget-wrap');
  if (bWrap) {
    const rule = state.settings.budgetRule || { needs: 50, wants: 30, savings: 20 };
    const needsSpent = mOps.filter(f => f.type === 'expense' && getExpenseMeta(f.category).bucket === 'needs').reduce((a, f) => a + f.amount, 0);
    const wantsSpent = mOps.filter(f => f.type === 'expense' && getExpenseMeta(f.category).bucket === 'wants').reduce((a, f) => a + f.amount, 0);
    const savedAmt = mOps.filter(f => f.type === 'transfer' && f.toWalletId === 'savings').reduce((a, f) => a + f.amount, 0);

    const needsLim = Math.round(mIncome * (rule.needs / 100));
    const wantsLim = Math.round(mIncome * (rule.wants / 100));
    const savLim = Math.round(mIncome * (rule.savings / 100));

    const rows = [
      { label: `Обязательные (${rule.needs}%)`, spent: needsSpent, lim: needsLim, color: 'var(--blue)' },
      { label: `Желания и быт (${rule.wants}%)`, spent: wantsSpent, lim: wantsLim, color: 'var(--amber)' },
      { label: `В накопления (${rule.savings}%)`, spent: savedAmt, lim: savLim, color: 'var(--mint)' }
    ];

    bWrap.innerHTML = `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:10px">
          <div class="item-title" style="font-size:15px">Бюджет от дохода</div>
          <button class="link-btn" onclick="openBudgetRuleModal()">Настроить %</button>
        </div>
        ${mIncome <= 0 ? '<div class="item-sub">Добавьте первый доход за месяц, чтобы автоматически рассчитать лимиты.</div>' : rows.map(r => {
          const pct = r.lim > 0 ? Math.min(100, Math.round((r.spent / r.lim) * 100)) : 0;
          const over = r.lim > 0 && r.spent > r.lim;
          return `
            <div class="bud-row">
              <div class="bud-top">
                <span>${esc(r.label)}</span>
                <b style="color:${over ? 'var(--danger)' : 'var(--text)'}">${fmtMoney(r.spent)} / ${fmtMoney(r.lim)}</b>
              </div>
              <div class="mini-track" style="margin-bottom:8px">
                <div class="mini-fill" style="width:${pct}%;background:${over ? 'var(--danger)' : r.color}"></div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  // Структура расходов по категориям
  const cWrap = document.getElementById('fin-cats-wrap');
  if (cWrap) {
    const expOps = mOps.filter(f => f.type === 'expense');
    if (expOps.length) {
      const map = {};
      expOps.forEach(f => { map[f.category] = (map[f.category] || 0) + f.amount; });
      const sortedCats = Object.keys(map).sort((a, b) => map[b] - map[a]).slice(0, 5);
      cWrap.innerHTML = `
        <div class="card">
          <div class="item-title" style="font-size:15px;margin-bottom:10px">Структура расходов месяца</div>
          ${sortedCats.map(cat => {
            const val = map[cat];
            const pct = mExpense > 0 ? Math.round((val / mExpense) * 100) : 0;
            const col = getExpenseMeta(cat).color;
            return `
              <div class="bud-row">
                <div class="bud-top">
                  <span>${esc(cat)}</span>
                  <b>${fmtMoney(val)} <small style="color:var(--muted)">(${pct}%)</small></b>
                </div>
                <div class="mini-track" style="margin-bottom:8px">
                  <div class="mini-fill" style="width:${pct}%;background:${col}"></div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    } else {
      cWrap.innerHTML = '';
    }
  }

  // Копилки и регулярные платежи
  const gWrap = document.getElementById('fin-goals-wrap');
  if (gWrap) {
    const goals = state.finGoals || [];
    const recs = state.finRecurring || [];
    gWrap.innerHTML = `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:8px">
          <div class="item-title" style="font-size:15px">Финансовые цели</div>
          <button class="link-btn" onclick="openGoalModal()">+ Цель</button>
        </div>
        ${goals.length ? goals.map(g => {
          const pct = g.target > 0 ? Math.min(100, Math.round(((g.saved || 0) / g.target) * 100)) : 0;
          return `
            <div class="goal-item">
              <div class="bud-top">
                <b>${esc(g.title)}</b>
                <span>${fmtMoney(g.saved || 0)} / ${fmtMoney(g.target)} (${pct}%)</span>
              </div>
              <div class="mini-track" style="margin-bottom:8px"><div class="mini-fill" style="width:${pct}%;background:var(--mint)"></div></div>
              <div style="display:flex;gap:8px">
                <button class="qdate-btn" onclick="topUpGoal(${g.id})">+ Пополнить</button>
                <button class="qdate-btn" style="color:var(--danger)" onclick="delItem('finGoals', ${g.id})">Удалить</button>
              </div>
            </div>
          `;
        }).join('') : '<div class="item-sub">Целей пока нет</div>'}
      </div>

      <div class="card">
        <div class="home-sec-head" style="margin-bottom:8px">
          <div class="item-title" style="font-size:15px">Обязательные платежи</div>
          <button class="link-btn" onclick="openRecurringModal()">+ Платёж</button>
        </div>
        ${recs.length ? recs.map(r => {
          const paid = !!(r.paidMonths && r.paidMonths[monthKey]);
          return `
            <div class="item">
              <button class="check ${paid ? 'checked' : ''}" onclick="toggleRecurringPaid(${r.id})">${paid ? '✓' : ''}</button>
              <div class="item-main">
                <div class="item-title ${paid ? 'done' : ''}" style="font-size:14px">${esc(r.title)}</div>
                <div class="item-sub">Каждое ${r.day}-е число • ${fmtMoney(r.amount)}</div>
              </div>
              <button class="del" onclick="delItem('finRecurring', ${r.id})">×</button>
            </div>
          `;
        }).join('') : '<div class="item-sub">Регулярных платежей нет</div>'}
      </div>
    `;
  }

  // Лента операций
  let list = mOps.slice();
  if (finFilter === 'expense') list = list.filter(f => f.type === 'expense');
  if (finFilter === 'income') list = list.filter(f => f.type === 'income');
  if (finFilter === 'food') list = list.filter(f => f.type === 'expense' && f.category === 'Питание');

  const listEl = document.getElementById('fin-list');
  if (listEl) {
    listEl.innerHTML = list.length ? list.map(f => {
      const isInc = f.type === 'income';
      const isTr = f.type === 'transfer';
      const sign = isInc ? '+' : isTr ? '⇄ ' : '−';
      const cls = isInc ? 'inc' : isTr ? 'tr' : '';
      const wObj = DEFAULT_WALLETS.find(w => w.id === (f.walletId || 'card'));
      const wTxt = wObj ? (' • ' + wObj.name) : '';
      return `
        <div class="item">
          <div class="item-main" style="cursor:pointer" onclick="openEditFinanceModal(${f.id})">
            <div class="item-title">
              <span class="badge ${f.isCar ? 'car' : cls}">${esc(f.category)}</span>
              <span class="fin-amt ${cls}">${sign}${fmtMoney(f.amount)}</span>
            </div>
            <div class="item-sub">${esc(prettyDate(f.date))}${esc(wTxt)}${f.note ? ' • ' + esc(f.note) : ''}</div>
          </div>
          <button class="del" onclick="delItem('finances', ${f.id})">×</button>
        </div>
      `;
    }).join('') : '<div class="empty">Операций за этот месяц пока нет</div>';
  }
}

/* --- Сфера Авто --- */
function renderAutoSphere() {
  const monthKey = selectedDate.slice(0, 7);
  const mCar = state.finances.filter(f => f.type === 'expense' && f.isCar && (f.date || '').startsWith(monthKey));
  const allCar = state.finances.filter(f => f.type === 'expense' && f.isCar);
  const allMonthExp = state.finances.filter(f => f.type === 'expense' && (f.date || '').startsWith(monthKey)).reduce((a, f) => a + f.amount, 0);

  const monthCarSum = mCar.reduce((a, f) => a + f.amount, 0);
  const fuelSum = mCar.filter(f => f.category === 'Авто: Бензин').reduce((a, f) => a + f.amount, 0);
  const serviceSum = mCar.filter(f => f.category === 'Авто: ТО/Запчасти').reduce((a, f) => a + f.amount, 0);
  const share = allMonthExp > 0 ? Math.round((monthCarSum / allMonthExp) * 100) : 0;

  const sumEl = document.getElementById('auto-summary');
  if (sumEl) {
    sumEl.innerHTML = `
      <div class="item" style="padding:2px 0 10px">
        <div class="item-main">
          <div class="item-sub">Расходы на авто за месяц</div>
          <div class="item-title" style="font-size:22px;color:var(--purple);margin-top:2px">${fmtMoney(monthCarSum)}</div>
        </div>
        <div class="item-sub" style="text-align:right">Доля в тратах<br><b>${share}%</b></div>
      </div>
      <div class="auto-split">
        <div><span>Топливо:</span> <b>${fmtMoney(fuelSum)}</b></div>
        <div><span>ТО / Запчасти:</span> <b>${fmtMoney(serviceSum)}</b></div>
      </div>
    `;
  }

  const listEl = document.getElementById('auto-list');
  if (listEl) {
    listEl.innerHTML = allCar.length ? allCar.map(f => `
      <div class="item">
        <div class="item-main" style="cursor:pointer" onclick="openEditFinanceModal(${f.id})">
          <div class="item-title">
            <span class="badge car">${esc(f.category.replace('Авто: ', ''))}</span>
            ${fmtMoney(f.amount)}
          </div>
          <div class="item-sub">${esc(prettyDate(f.date))}${f.note ? ' • ' + esc(f.note) : ''}</div>
        </div>
        <button class="del" onclick="delItem('finances', ${f.id})">×</button>
      </div>
    `).join('') : '<div class="empty">Записей по автомобилю пока нет</div>';
  }
}