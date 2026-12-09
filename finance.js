let editingFinId = null;
let editingDebtId = null;
let fmOpType = 'expense'; // 'expense' | 'income' | 'transfer' | 'debt'
let fmDebtDir = 'lent';   // 'lent' (дал в долг) | 'borrowed' (взял в долг)
let finCatFilter = null;

function updateFloatingFinBtn() {
  const wrap = document.getElementById('fab-fin-wrap');
  if (!wrap) return;
  wrap.classList.toggle('visible', currentTab === 'spheres' && activeSphere === 'finance');
}

function setFinFilter(f) {
  finFilter = f;
  if (f !== 'expense') finCatFilter = null;
  ['all', 'expense', 'income', 'transfer'].forEach(k => {
    const btn = document.getElementById('ff-' + k);
    if (btn) btn.classList.toggle('active', k === f);
  });
  renderFinanceList();
}

function toggleFinCatFilter(catName) {
  if (finCatFilter === catName) {
    finCatFilter = null;
  } else {
    finCatFilter = catName;
    finFilter = 'expense';
    ['all', 'expense', 'income', 'transfer'].forEach(k => {
      const btn = document.getElementById('ff-' + k);
      if (btn) btn.classList.toggle('active', k === 'expense');
    });
  }
  renderFinanceList();
}

function clearFinCatFilter() {
  finCatFilter = null;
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

  (state.finDebts || []).forEach(d => {
    const w = d.walletId || 'card';
    const outstanding = Math.max(0, Number(d.amount || 0) - Number(d.returnedAmount || 0));
    if (d.direction === 'borrowed') {
      bal[w] = (bal[w] || 0) + outstanding;
    } else {
      bal[w] = (bal[w] || 0) - outstanding;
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

function getDebtDueInfo(dueDate) {
  if (!dueDate) return { text: 'Без срока', cls: '' };
  const today = parseDateKey(todayStr());
  const due = parseDateKey(dueDate);
  const diffDays = Math.round((due - today) / 86400000);
  if (diffDays < 0) return { text: 'Просрочено на ' + Math.abs(diffDays) + ' дн.', cls: 'overdue' };
  if (diffDays === 0) return { text: 'Срок сегодня', cls: 'soon' };
  if (diffDays === 1) return { text: 'Срок завтра', cls: 'soon' };
  if (diffDays <= 3) return { text: 'Осталось ' + diffDays + ' дн.', cls: 'soon' };
  return { text: 'До ' + prettyDate(dueDate) + ' (' + diffDays + ' дн.)', cls: '' };
}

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

function setFmDebtDir(dir) {
  fmDebtDir = (dir === 'borrowed') ? 'borrowed' : 'lent';
  const bLent = document.getElementById('dd-lent');
  const bBor = document.getElementById('dd-borrowed');
  if (bLent) bLent.classList.toggle('active', fmDebtDir === 'lent');
  if (bBor) bBor.classList.toggle('active', fmDebtDir === 'borrowed');

  const pLbl = document.getElementById('fm-person-lbl');
  const pInp = document.getElementById('fm-person');
  const wLbl = document.getElementById('fm-wallet-lbl');
  if (pLbl) pLbl.textContent = fmDebtDir === 'lent' ? 'Кому заняли' : 'У кого заняли';
  if (pInp) pInp.placeholder = fmDebtDir === 'lent' ? 'Имя (напр. Алексей)' : 'Имя (напр. Дмитрий)';
  if (wLbl && fmOpType === 'debt') {
    wLbl.textContent = fmDebtDir === 'lent' ? 'С какого счёта' : 'На какой счёт';
  }
}

function setFmDueQuick(days) {
  const inp = document.getElementById('fm-due-date');
  if (inp) inp.value = shiftDateKey(todayStr(), days);
}

function setFmOpType(type) {
  fmOpType = type;
  ['expense', 'income', 'transfer', 'debt'].forEach(t => {
    const b = document.getElementById('ft-' + t);
    if (b) b.classList.toggle('active', t === type);
  });

  const isDebt = (type === 'debt');
  const isTransfer = (type === 'transfer');

  document.getElementById('fm-debt-dir-wrap').style.display = isDebt ? 'block' : 'none';
  document.getElementById('fm-person-wrap').style.display = isDebt ? 'block' : 'none';
  document.getElementById('fm-due-wrap').style.display = isDebt ? 'block' : 'none';
  document.getElementById('fm-cat-wrap').style.display = (!isDebt && !isTransfer) ? 'block' : 'none';
  document.getElementById('fm-to-wallet-wrap').style.display = isTransfer ? 'block' : 'none';

  const dLbl = document.getElementById('fm-date-lbl');
  if (dLbl) dLbl.textContent = isDebt ? 'Дата выдачи' : 'Дата';

  const wLbl = document.getElementById('fm-wallet-lbl');
  if (wLbl) {
    if (isDebt) wLbl.textContent = fmDebtDir === 'lent' ? 'С какого счёта' : 'На какой счёт';
    else if (isTransfer) wLbl.textContent = 'Откуда';
    else wLbl.textContent = 'Счёт';
  }

  if (!isDebt && !isTransfer) populateFmCategories(type);
  if (isDebt) setFmDebtDir(fmDebtDir);
}

function openFinanceModal(opts) {
  const o = opts || {};
  editingFinId = null;
  editingDebtId = null;
  const qm = document.getElementById('quick-modal');
  if (qm) qm.classList.remove('open');

  const startType = o.type || 'expense';
  document.getElementById('fm-modal-title').textContent = startType === 'debt' ? 'Новый долг' : 'Новая операция';
  document.getElementById('fm-submit-btn').textContent = startType === 'debt' ? 'Сохранить долг' : 'Сохранить операцию';
  document.getElementById('fm-amount').value = '';
  document.getElementById('fm-date').value = o.date || selectedDate || todayStr();
  document.getElementById('fm-due-date').value = shiftDateKey(todayStr(), 7);
  document.getElementById('fm-person').value = '';
  document.getElementById('fm-wallet').value = 'card';
  document.getElementById('fm-to-wallet').value = 'savings';
  document.getElementById('fm-note').value = '';

  fmDebtDir = o.direction || 'lent';
  setFmOpType(startType);
  if (o.category && startType !== 'transfer' && startType !== 'debt') {
    populateFmCategories(startType, o.category);
  }
  document.getElementById('finance-modal').classList.add('open');
}

function openEditFinanceModal(id) {
  const f = state.finances.find(x => x.id === id);
  if (!f) return;
  editingFinId = id;
  editingDebtId = null;

  document.getElementById('fm-modal-title').textContent = 'Редактировать операцию';
  document.getElementById('fm-submit-btn').textContent = 'Сохранить изменения';
  document.getElementById('fm-amount').value = f.amount || '';
  document.getElementById('fm-date').value = f.date || selectedDate || todayStr();
  document.getElementById('fm-wallet').value = f.walletId || 'card';
  document.getElementById('fm-to-wallet').value = f.toWalletId || 'savings';
  document.getElementById('fm-note').value = f.note || '';

  const type = f.type || 'expense';
  setFmOpType(type);
  if (type !== 'transfer' && type !== 'debt') populateFmCategories(type, f.category);

  document.getElementById('finance-modal').classList.add('open');
}

function openEditDebtModal(id) {
  const d = (state.finDebts || []).find(x => x.id === id);
  if (!d) return;
  editingDebtId = id;
  editingFinId = null;

  document.getElementById('fm-modal-title').textContent = 'Редактировать долг';
  document.getElementById('fm-submit-btn').textContent = 'Сохранить изменения';
  document.getElementById('fm-amount').value = d.amount || '';
  document.getElementById('fm-date').value = d.date || todayStr();
  document.getElementById('fm-due-date').value = d.dueDate || '';
  document.getElementById('fm-person').value = d.person || '';
  document.getElementById('fm-wallet').value = d.walletId || 'card';
  document.getElementById('fm-note').value = d.note || '';

  fmDebtDir = d.direction || 'lent';
  setFmOpType('debt');
  document.getElementById('finance-modal').classList.add('open');
}

function closeFinanceModal() {
  editingFinId = null;
  editingDebtId = null;
  if (document.activeElement) {
    try { document.activeElement.blur(); } catch (e) {}
  }
  document.getElementById('finance-modal').classList.remove('open');
}

function saveFinanceFromModal() {
  const amount = parseFloat(document.getElementById('fm-amount').value);
  if (!amount || amount <= 0) {
    showToast('Укажите сумму');
    return;
  }
  const date = document.getElementById('fm-date').value || selectedDate || todayStr();
  const walletId = document.getElementById('fm-wallet').value || 'card';
  const note = document.getElementById('fm-note').value.trim();

  if (fmOpType === 'debt') {
    const person = document.getElementById('fm-person').value.trim();
    const dueDate = document.getElementById('fm-due-date').value || '';
    if (!person) {
      showToast('Укажите имя человека');
      return;
    }
    if (!Array.isArray(state.finDebts)) state.finDebts = [];

    if (editingDebtId !== null) {
      const item = state.finDebts.find(x => x.id === editingDebtId);
      if (item) {
        item.direction = fmDebtDir;
        item.person = person;
        item.amount = amount;
        item.date = date;
        item.dueDate = dueDate;
        item.walletId = walletId;
        item.note = note;
        if ((item.returnedAmount || 0) >= amount) {
          item.returnedAmount = amount;
          item.closed = true;
        } else {
          item.closed = false;
        }
      }
      closeFinanceModal();
      haptic('success');
      saveAndRender();
      showToast('Данные сохранены — долг обновлён');
      return;
    }

    state.finDebts.unshift({
      id: Date.now() + Math.floor(Math.random() * 1000),
      direction: fmDebtDir,
      person,
      amount,
      returnedAmount: 0,
      date,
      dueDate,
      walletId,
      note,
      closed: false,
      closedDate: ''
    });

    closeFinanceModal();
    haptic('success');
    saveAndRender();
    showToast('Данные сохранены — долг записан');
    return;
  }

  const toWalletId = document.getElementById('fm-to-wallet').value || 'savings';
  const category = (fmOpType === 'transfer') ? 'Перевод' : document.getElementById('fm-cat').value;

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

function settleDebtFull(id) {
  const d = (state.finDebts || []).find(x => x.id === id);
  if (!d) return;
  d.returnedAmount = d.amount;
  d.closed = true;
  d.closedDate = todayStr();
  haptic('success');
  saveAndRender();
  showToast('Долг закрыт');
}

function settleDebtPartial(id) {
  const d = (state.finDebts || []).find(x => x.id === id);
  if (!d) return;
  const rem = Math.max(0, d.amount - (d.returnedAmount || 0));
  const raw = prompt('Сколько вернули (' + d.person + '), ₽? Остаток: ' + rem, String(rem));
  const add = parseFloat(raw);
  if (!add || add <= 0) return;
  d.returnedAmount = Math.min(d.amount, (d.returnedAmount || 0) + add);
  if (d.returnedAmount >= d.amount) {
    d.closed = true;
    d.closedDate = todayStr();
  }
  haptic('success');
  saveAndRender();
  showToast(d.closed ? 'Долг полностью закрыт' : 'Внесён возврат ' + fmtMoney(add));
}

function reopenDebt(id) {
  const d = (state.finDebts || []).find(x => x.id === id);
  if (!d) return;
  d.closed = false;
  d.closedDate = '';
  if ((d.returnedAmount || 0) >= d.amount) d.returnedAmount = 0;
  haptic('light');
  saveAndRender();
  showToast('Долг снова активен');
}

function openAutoExpenseModal() {
  openFinanceModal({ type: 'expense', category: 'Авто: Бензин' });
}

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

function renderDebtsBlock() {
  const dWrap = document.getElementById('fin-debts-wrap');
  if (!dWrap) return;

  const allDebts = state.finDebts || [];
  const activeDebts = allDebts.filter(d => !d.closed);
  const closedDebts = allDebts.filter(d => d.closed);

  const lentSum = activeDebts
    .filter(d => d.direction !== 'borrowed')
    .reduce((a, d) => a + Math.max(0, d.amount - (d.returnedAmount || 0)), 0);
  const borrowedSum = activeDebts
    .filter(d => d.direction === 'borrowed')
    .reduce((a, d) => a + Math.max(0, d.amount - (d.returnedAmount || 0)), 0);

  dWrap.innerHTML = `
    <div class="card">
      <div class="home-sec-head" style="margin-bottom:8px">
        <div class="item-title" style="font-size:15px">Долги и займы</div>
        <button class="link-btn" onclick="openFinanceModal({ type: 'debt', direction: 'lent' })">+ Долг</button>
      </div>
      ${activeDebts.length ? `
        <div class="debt-totals">
          <div><span>Мне должны:</span> <b style="color:var(--mint)">${fmtMoney(lentSum)}</b></div>
          <div><span>Я должен:</span> <b style="color:var(--amber)">${fmtMoney(borrowedSum)}</b></div>
        </div>
      ` : ''}
      ${activeDebts.length ? activeDebts.map(d => {
        const isBor = d.direction === 'borrowed';
        const returned = Number(d.returnedAmount || 0);
        const rem = Math.max(0, d.amount - returned);
        const due = getDebtDueInfo(d.dueDate);
        return `
          <div class="debt-item">
            <div class="item" style="padding:2px 0 6px;border-bottom:none">
              <div class="item-main" style="cursor:pointer" onclick="openEditDebtModal(${d.id})">
                <div class="item-title" style="font-size:14px">
                  <span class="badge ${isBor ? '' : 'inc'}">${isBor ? 'Я должен' : 'Мне должны'}</span>
                  ${esc(d.person)} — <b>${fmtMoney(rem)}</b>
                </div>
                <div class="item-sub">
                  <span class="debt-due ${due.cls}">${esc(due.text)}</span>${returned > 0 ? ' • возвращено ' + fmtMoney(returned) + ' из ' + fmtMoney(d.amount) : ''}${d.note ? ' • ' + esc(d.note) : ''}
                </div>
              </div>
              <button class="del" onclick="delItem('finDebts', ${d.id})">×</button>
            </div>
            <div style="display:flex;gap:8px">
              <button class="qdate-btn" style="color:var(--mint)" onclick="settleDebtFull(${d.id})">✓ ${isBor ? 'Вернул' : 'Вернули'}</button>
              <button class="qdate-btn" onclick="settleDebtPartial(${d.id})">Часть</button>
            </div>
          </div>
        `;
      }).join('') : '<div class="item-sub">Активных долгов нет</div>'}

      ${closedDebts.length ? `
        <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border)">
          <div class="item-sub" style="margin-bottom:4px">Закрытые (${closedDebts.length})</div>
          ${closedDebts.slice(0, 5).map(d => `
            <div class="item" style="padding:7px 0">
              <div class="item-main" style="cursor:pointer" onclick="reopenDebt(${d.id})">
                <div class="item-title done" style="font-size:13px">${esc(d.person)} — ${fmtMoney(d.amount)}</div>
                <div class="item-sub">✓ Закрыт${d.closedDate ? ' ' + prettyDate(d.closedDate) : ''} (нажмите, чтобы вернуть)</div>
              </div>
              <button class="del" onclick="delItem('finDebts', ${d.id})">×</button>
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `;
}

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

  const cWrap = document.getElementById('fin-cats-wrap');
  if (cWrap) {
    const expOps = mOps.filter(f => f.type === 'expense');
    if (expOps.length) {
      const map = {};
      expOps.forEach(f => { map[f.category] = (map[f.category] || 0) + f.amount; });
      const sortedCats = Object.keys(map).sort((a, b) => map[b] - map[a]).slice(0, 6);
      cWrap.innerHTML = `
        <div class="card">
          <div class="home-sec-head" style="margin-bottom:10px">
            <div class="item-title" style="font-size:15px">Структура расходов месяца</div>
            <span class="item-sub">нажмите для фильтра</span>
          </div>
          ${sortedCats.map(cat => {
            const val = map[cat];
            const pct = mExpense > 0 ? Math.round((val / mExpense) * 100) : 0;
            const col = getExpenseMeta(cat).color;
            const active = finCatFilter === cat;
            return `
              <div class="bud-row clickable ${active ? 'active' : ''}" onclick="toggleFinCatFilter('${esc(cat)}')">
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

  renderDebtsBlock();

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

  let list = mOps.slice();
  if (finFilter === 'expense') list = list.filter(f => f.type === 'expense');
  if (finFilter === 'income') list = list.filter(f => f.type === 'income');
  if (finFilter === 'transfer') list = list.filter(f => f.type === 'transfer');
  if (finCatFilter) list = list.filter(f => f.type === 'expense' && f.category === finCatFilter);

  const listEl = document.getElementById('fin-list');
  if (listEl) {
    const catBanner = finCatFilter ? `
      <div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:10px;margin-bottom:6px;border-bottom:1px solid var(--border)">
        <span class="item-sub">Категория: <b style="color:var(--text)">${esc(finCatFilter)}</b></span>
        <button class="qdate-btn" onclick="clearFinCatFilter()">Сбросить ✕</button>
      </div>
    ` : '';

    const rowsHtml = list.length ? list.map(f => {
      const isInc = f.type === 'income';
      const isTr = f.type === 'transfer';
      const sign = isInc ? '+' : isTr ? '⇄ ' : '−';
      const cls = isInc ? 'inc' : isTr ? 'tr' : '';
      const wObj = DEFAULT_WALLETS.find(w => w.id === (f.walletId || 'card'));
      const toObj = isTr ? DEFAULT_WALLETS.find(w => w.id === (f.toWalletId || 'savings')) : null;
      const wTxt = isTr && wObj && toObj
        ? (' • ' + wObj.name + ' → ' + toObj.name)
        : (wObj ? (' • ' + wObj.name) : '');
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
    }).join('') : '<div class="empty">Операций по выбранному фильтру нет</div>';

    listEl.innerHTML = catBanner + rowsHtml;
  }
}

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