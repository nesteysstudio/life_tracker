let fmOpType = 'expense'; // 'expense' | 'income' | 'transfer' | 'debt'
let fmDebtDir = 'lent';   // 'lent' | 'borrowed'
let finCatPeriod = 'month'; // 'month' | '7d' | 'day'
let finSelectedCatFilter = null;
let salTempItems = [];

const DEFAULT_SALARY_PARTS = [
  { name: 'Оклад', amount: '' },
  { name: 'Премия', amount: '' },
  { name: 'Переработки / Ночные', amount: '' },
  { name: 'Надбавки / Бонусы', amount: '' }
];

function updateFloatingFinBtn() {
  const wrap = document.getElementById('fab-fin-wrap');
  if (!wrap) return;
  wrap.classList.toggle('visible', currentTab === 'spheres' && activeSphere === 'finance');
}

function setFinFilter(f) {
  finFilter = f;
  ['all', 'expense', 'income', 'transfer'].forEach(k => {
    const b = document.getElementById('ff-' + k);
    if (b) b.classList.toggle('active', k === f);
  });
  renderFinanceList();
}

function setFinCatPeriod(p) {
  finCatPeriod = p;
  finSelectedCatFilter = null;
  renderFinanceList();
}

function toggleFinCatFilter(catName) {
  finSelectedCatFilter = (finSelectedCatFilter === catName) ? null : catName;
  renderFinanceList();
}

function getPrevMonthKey(monthKey) {
  const p = monthKey.split('-').map(Number);
  const d = new Date(p[0], (p[1] || 1) - 2, 1);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

function getWalletBalances() {
  if (typeof LifeFinancePro !== 'undefined') return LifeFinancePro.getWalletBalances();
  const bals = { card: 0, cash: 0, savings: 0 };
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
}

function populateFmCategories() {
  const sel = document.getElementById('fm-cat');
  if (!sel) return;
  if (fmOpType === 'income') {
    sel.innerHTML = FIN_INCOME_CATS.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
  } else {
    const cats = getAllExpenseCats();
    sel.innerHTML = cats.map(c => `<option value="${esc(c.name)}">${esc(c.name)}</option>`).join('');
  }
}

function addCustomExpenseCat() {
  const name = prompt('Название новой категории расходов (напр. Животные, Учёба):', '');
  if (!name || !name.trim()) return;
  const clean = name.trim().slice(0, 28);
  if (!Array.isArray(state.customExpenseCats)) state.customExpenseCats = [];
  if (!getAllExpenseCats().some(c => c.name.toLowerCase() === clean.toLowerCase())) {
    state.customExpenseCats.push({ name: clean, bucket: 'wants', color: '#64748b' });
    DB.save(state);
  }
  populateFmCategories();
  const sel = document.getElementById('fm-cat');
  if (sel) sel.value = clean;
  showToast(`Категория «${clean}» добавлена`);
}

function setFmOpType(type) {
  fmOpType = type;
  ['expense', 'income', 'transfer', 'debt'].forEach(t => {
    const b = document.getElementById('ft-' + t);
    if (b) b.classList.toggle('active', t === type);
  });

  const isDebt = type === 'debt';
  const isTransfer = type === 'transfer';

  document.getElementById('fm-debt-dir-wrap').style.display = isDebt ? 'block' : 'none';
  document.getElementById('fm-person-wrap').style.display = isDebt ? 'block' : 'none';
  document.getElementById('fm-due-wrap').style.display = isDebt ? 'block' : 'none';
  document.getElementById('fm-cat-wrap').style.display = (!isDebt && !isTransfer) ? 'block' : 'none';
  document.getElementById('fm-to-wallet-wrap').style.display = isTransfer ? 'block' : 'none';

  const addCatBtn = document.getElementById('fm-add-cat-btn');
  if (addCatBtn) addCatBtn.style.display = (type === 'expense') ? 'inline-block' : 'none';

  document.getElementById('fm-wallet-lbl').textContent = isTransfer ? 'Откуда' : 'Счёт';
  document.getElementById('fm-submit-btn').textContent = isDebt ? 'Сохранить долг' : 'Сохранить операцию';

  if (!isDebt && !isTransfer) populateFmCategories();
}

function setFmDebtDir(dir) {
  fmDebtDir = dir;
  document.getElementById('dd-lent').classList.toggle('active', dir === 'lent');
  document.getElementById('dd-borrowed').classList.toggle('active', dir === 'borrowed');
  document.getElementById('fm-person-lbl').textContent = dir === 'lent' ? 'Кому заняли' : 'У кого заняли';
}

function setFmDueQuick(days) {
  document.getElementById('fm-due-date').value = shiftDateKey(todayStr(), days);
}

function openFinanceModal(opts) {
  const o = opts || {};
  if (typeof LifeFinancePro !== 'undefined') LifeFinancePro.syncWalletSelects();

  document.getElementById('fm-amount').value = o.amount ? String(o.amount) : '';
  document.getElementById('fm-date').value = o.date || selectedDate || todayStr();
  document.getElementById('fm-note').value = o.note || '';
  document.getElementById('fm-person').value = '';
  document.getElementById('fm-due-date').value = shiftDateKey(todayStr(), 14);
  if (o.walletId) {
    const wSel = document.getElementById('fm-wallet');
    if (wSel && Array.from(wSel.options).some(opt => opt.value === o.walletId)) {
      wSel.value = o.walletId;
    }
  }

  setFmDebtDir('lent');
  setFmOpType(o.type || 'expense');

  if (o.category && fmOpType !== 'debt' && fmOpType !== 'transfer') {
    const catSel = document.getElementById('fm-cat');
    if (catSel && Array.from(catSel.options).some(opt => opt.value === o.category)) {
      catSel.value = o.category;
    }
  }

  document.getElementById('finance-modal').classList.add('open');
}

function closeFinanceModal() {
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  document.getElementById('finance-modal').classList.remove('open');
}

function saveFinanceFromModal() {
  const amount = parseFloat(document.getElementById('fm-amount').value);
  const date = document.getElementById('fm-date').value || selectedDate || todayStr();
  const walletId = document.getElementById('fm-wallet').value || 'card';
  const note = document.getElementById('fm-note').value.trim();

  if (!amount || amount <= 0) return showToast('Укажите сумму');

  if (fmOpType === 'debt') {
    const person = document.getElementById('fm-person').value.trim();
    const dueDate = document.getElementById('fm-due-date').value || '';
    if (!person) return showToast('Укажите имя');
    if (!Array.isArray(state.finDebts)) state.finDebts = [];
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
      closed: false
    });
