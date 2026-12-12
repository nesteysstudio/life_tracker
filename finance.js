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

function getFinActiveMonthKey() {
  if (typeof LifeFinancePro !== 'undefined') return LifeFinancePro.getActiveMonthKey();
  return selectedDate.slice(0, 7);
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

  document.getElementById('fm-amount').value = o.amount || '';
  document.getElementById('fm-date').value = o.date || selectedDate || todayStr();
  document.getElementById('fm-note').value = o.note || '';
  document.getElementById('fm-person').value = '';
  document.getElementById('fm-due-date').value = shiftDateKey(todayStr(), 14);
  if (o.walletId) document.getElementById('fm-wallet').value = o.walletId;

  setFmDebtDir('lent');
  setFmOpType(o.type || 'expense');
  if (o.category) {
    const catSel = document.getElementById('fm-cat');
    if (catSel) catSel.value = o.category;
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
    closeFinanceModal();
    haptic('success');
    saveAndRender();
    showToast('Долг записан');
    return;
  }

  const category = fmOpType === 'transfer' ? 'Перевод' : (document.getElementById('fm-cat').value || 'Прочее');
  const toWalletId = fmOpType === 'transfer' ? (document.getElementById('fm-to-wallet').value || 'savings') : '';
  if (fmOpType === 'transfer' && walletId === toWalletId) return showToast('Выберите разные счета');

  if (!Array.isArray(state.finances)) state.finances = [];
  state.finances.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    type: fmOpType,
    amount,
    date,
    category,
    walletId,
    toWalletId,
    note,
    isCar: fmOpType === 'expense' && category.startsWith('Авто')
  });

  closeFinanceModal();
  haptic('success');
  saveAndRender();
  showToast('Операция сохранена');
  if (typeof LifeFinancePro !== 'undefined' && fmOpType === 'expense') {
    LifeFinancePro.checkCategoryLimit(category, date);
  }
}

/* --- Детализация зарплаты (Расчётка) --- */
function getMonthSalaryTotal(monthKey) {
  return (state.finances || [])
    .filter(f => f.type === 'income' && (f.date || '').startsWith(monthKey) && (f.category === 'Зарплата' || f.category === 'Аванс / Премия'))
    .reduce((a, f) => a + Number(f.amount || 0), 0);
}

function openSalaryModal() {
  const monthKey = getFinActiveMonthKey();
  const saved = (state.salaryBreakdowns && state.salaryBreakdowns[monthKey]) || null;
  salTempItems = (saved && Array.isArray(saved.items) && saved.items.length)
    ? saved.items.map(x => ({ name: x.name, amount: x.amount }))
    : DEFAULT_SALARY_PARTS.map(x => ({ name: x.name, amount: x.amount }));

  const d = parseDateKey(monthKey + '-01');
  const titleEl = document.getElementById('sal-modal-title');
  if (titleEl) titleEl.textContent = `Расчётка: ${MONTHS_NOM[d.getMonth()]} ${d.getFullYear()}`;

  renderSalaryModalRows();
  document.getElementById('salary-modal').classList.add('open');
}

function closeSalaryModal() {
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  document.getElementById('salary-modal').classList.remove('open');
}

function updateSalRow(idx, field, val) {
  if (!salTempItems[idx]) return;
  salTempItems[idx][field] = val;
  updateSalaryModalTotal();
}

function addSalaryRow() {
  salTempItems.push({ name: '', amount: '' });
  renderSalaryModalRows();
}

function removeSalaryRow(idx) {
  salTempItems.splice(idx, 1);
  renderSalaryModalRows();
}

function updateSalaryModalTotal() {
  const total = salTempItems.reduce((a, x) => a + (parseFloat(x.amount) || 0), 0);
  const el = document.getElementById('sal-total-preview');
  if (el) el.textContent = fmtMoney(total);
}

function renderSalaryModalRows() {
  const box = document.getElementById('sal-rows-wrap');
  if (!box) return;
  box.innerHTML = salTempItems.map((it, idx) => `
    <div class="row" style="align-items:center;margin-bottom:8px">
      <input type="text" style="flex:1.4" value="${esc(it.name)}" placeholder="Статья (Оклад, Премия...)" oninput="updateSalRow(${idx}, 'name', this.value)">
      <input type="number" style="flex:1" inputmode="decimal" value="${esc(String(it.amount))}" placeholder="0 ₽" oninput="updateSalRow(${idx}, 'amount', this.value)">
      <button type="button" class="del" onclick="removeSalaryRow(${idx})">×</button>
    </div>
  `).join('');
  updateSalaryModalTotal();
}

function saveSalaryBreakdown() {
  const monthKey = getFinActiveMonthKey();
  const clean = salTempItems
    .map(x => ({ name: String(x.name || '').trim(), amount: Math.max(0, parseFloat(x.amount) || 0) }))
    .filter(x => x.name && x.amount > 0);

  if (!state.salaryBreakdowns || typeof state.salaryBreakdowns !== 'object') state.salaryBreakdowns = {};
  state.salaryBreakdowns[monthKey] = { items: clean };

  closeSalaryModal();
  haptic('success');
  saveAndRender();
  showToast('Расчётка сохранена');
}

/* --- Подписки и обязательные платежи --- */
function openRecModal() {
  document.getElementById('rm-title').value = '';
  document.getElementById('rm-amount').value = '';
  document.getElementById('rm-day').value = '10';
  document.getElementById('rec-modal').classList.add('open');
}

function saveRecurringFromModal() {
  const title = document.getElementById('rm-title').value.trim();
  const amount = parseFloat(document.getElementById('rm-amount').value);
  const day = Math.min(31, Math.max(1, parseInt(document.getElementById('rm-day').value, 10) || 10));
  if (!title || !amount || amount <= 0) return showToast('Укажите название и сумму');
  if (!Array.isArray(state.finRecurring)) state.finRecurring = [];
  state.finRecurring.push({ id: Date.now(), title, amount, day, lastPaidMonth: '' });
  document.getElementById('rec-modal').classList.remove('open');
  haptic('success');
  saveAndRender();
  showToast('Платёж добавлен');
}

function payRecurring(id) {
  const rec = (state.finRecurring || []).find(x => x.id === id);
  if (!rec) return;
  const monthKey = getFinActiveMonthKey();
  if (!Array.isArray(state.finances)) state.finances = [];
  state.finances.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    type: 'expense',
    amount: Number(rec.amount || 0),
    date: selectedDate || todayStr(),
    category: 'Подписки и сервисы',
    walletId: 'card',
    toWalletId: '',
    note: rec.title,
    isCar: false
  });
  rec.lastPaidMonth = monthKey;
  haptic('success');
  saveAndRender();
  showToast(`Оплачено: ${rec.title} (−${fmtMoney(rec.amount)})`);
}

/* --- Правило бюджета, Цели, Долги --- */
function openBudgetRuleModal() {
  const r = (state.settings && state.settings.budgetRule) || { needs: 50, wants: 30, savings: 20 };
  document.getElementById('br-needs').value = r.needs;
  document.getElementById('br-wants').value = r.wants;
  document.getElementById('br-savings').value = r.savings;
  document.getElementById('budget-rule-modal').classList.add('open');
}

function saveBudgetRule() {
  const n = parseInt(document.getElementById('br-needs').value, 10) || 50;
  const w = parseInt(document.getElementById('br-wants').value, 10) || 30;
  const s = parseInt(document.getElementById('br-savings').value, 10) || 20;
  state.settings.budgetRule = { needs: n, wants: w, savings: s };
  document.getElementById('budget-rule-modal').classList.remove('open');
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
  if (!title || !target || target <= 0) return showToast('Укажите название и сумму');
  if (!Array.isArray(state.finGoals)) state.finGoals = [];
  state.finGoals.unshift({ id: Date.now(), title, target, saved });
  document.getElementById('goal-modal').classList.remove('open');
  haptic('success');
  saveAndRender();
  showToast('Цель создана');
}

function topUpGoal(id) {
  const g = (state.finGoals || []).find(x => x.id === id);
  if (!g) return;
  const add = parseFloat(prompt(`Сколько добавить в цель «${g.title}»?`, '1000'));
  if (!add || add <= 0) return;
  g.saved = (g.saved || 0) + add;
  haptic('success');
  saveAndRender();
  showToast(`+${fmtMoney(add)} к цели`);
}

function markDebtPaid(id) {
  const d = (state.finDebts || []).find(x => x.id === id);
  if (!d) return;
  d.closed = true;
  d.returnedAmount = d.amount;
  haptic('success');
  saveAndRender();
  showToast('Долг закрыт');
}

/* --- Главный рендер сферы Финансы --- */
function renderFinanceList() {
  const hasPro = typeof LifeFinancePro !== 'undefined';
  const isPro = hasPro && LifeFinancePro.isProActive();
  if (hasPro) LifeFinancePro.syncWalletSelects();

  const monthKey = getFinActiveMonthKey();
  const prevMonthKey = getPrevMonthKey(monthKey);
  const mItems = (state.finances || []).filter(f => (f.date || '').startsWith(monthKey));
  const mExp = mItems.filter(f => f.type === 'expense');
  const mInc = mItems.filter(f => f.type === 'income');
  const expSum = mExp.reduce((a, f) => a + Number(f.amount || 0), 0);
  const incSum = mInc.reduce((a, f) => a + Number(f.amount || 0), 0);
  const flow = incSum - expSum;

  // 1. Герой-карточка + переключатель месяцев (PRO)
  const heroEl = document.getElementById('fin-hero-card');
  if (heroEl) {
    heroEl.innerHTML = `
      ${hasPro ? LifeFinancePro.renderMonthHeader(monthKey) : ''}
      <div class="fin-hero-top">
        <div>
          <div class="item-sub">Баланс месяца (${esc(MONTHS_NOM[parseDateKey(monthKey + '-01').getMonth()])})</div>
          <div class="fin-flow-val ${flow < 0 ? 'neg' : ''}">${fmtMoney(flow)}</div>
        </div>
        <div class="fin-hero-btns">
          <button class="pill-mini inc" onclick="openFinanceModal({ type: 'income', date: selectedDate })">+ Доход</button>
          <button class="pill-mini exp" onclick="openFinanceModal({ type: 'expense', date: selectedDate })">− Расход</button>
        </div>
      </div>
      <div class="fin-kpis">
        <div class="fk-box"><span>Доходы</span><b class="inc">${fmtMoney(incSum)}</b></div>
        <div class="fk-box"><span>Расходы</span><b class="exp">${fmtMoney(expSum)}</b></div>
        <div class="fk-box"><span>За день</span><b>${fmtMoney(mExp.filter(f => f.date === selectedDate).reduce((a, f) => a + f.amount, 0))}</b></div>
      </div>
    `;
  }

  // 1.5 Быстрые шаблоны в 1 тап (PRO)
  const tplEl = document.getElementById('fin-templates-wrap');
  if (tplEl) {
    tplEl.innerHTML = hasPro ? LifeFinancePro.renderTemplatesStrip() : '';
  }

  // 2. Кошельки (базовые + свои в PRO)
  const walEl = document.getElementById('fin-wallets-wrap');
  if (walEl) {
    if (hasPro) {
      walEl.innerHTML = LifeFinancePro.renderWalletsStrip();
    } else {
      const bals = getWalletBalances();
      walEl.innerHTML = `<div class="wallet-strip">${DEFAULT_WALLETS.map(w => `
        <div class="wallet-pill" onclick="openFinanceModal({ walletId: '${w.id}', date: selectedDate })">
          <div class="wp-top">${w.icon} ${esc(w.name)}</div>
          <div class="wp-val">${fmtMoney(bals[w.id] || 0)}</div>
        </div>
      `).join('')}</div>`;
    }
  }

  // 2.5 Прогноз месяца и безопасный дневной бюджет (PRO)
  const fcEl = document.getElementById('fin-forecast-wrap');
  if (fcEl) {
    fcEl.innerHTML = hasPro ? LifeFinancePro.renderForecastCard(monthKey, incSum, expSum) : '';
  }

  // 3. Зарплата / Расчётка
  const salEl = document.getElementById('fin-salary-wrap');
  if (salEl) {
    const bd = state.salaryBreakdowns && state.salaryBreakdowns[monthKey];
    const items = (bd && Array.isArray(bd.items)) ? bd.items : [];
    const bdTotal = items.reduce((a, x) => a + Number(x.amount || 0), 0);
    const loggedSalary = getMonthSalaryTotal(monthKey);

    salEl.innerHTML = `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:${items.length ? '8px' : '0'}">
          <div>
            <div class="item-title" style="font-size:15px">💼 Зарплата (расчётка)</div>
            <div class="item-sub">${items.length ? ('Разбито: ' + fmtMoney(bdTotal) + (loggedSalary > 0 ? (' • в доходах ' + fmtMoney(loggedSalary)) : '')) : 'Разбейте зарплату на оклад, премию и надбавки'}</div>
          </div>
          <button class="qdate-btn" style="color:var(--mint);border-color:var(--mint)" onclick="openSalaryModal()">${items.length ? 'Изменить' : 'Настроить'}</button>
        </div>
        ${items.length ? items.map(it => {
          const pct = bdTotal > 0 ? Math.round((it.amount / bdTotal) * 100) : 0;
          return `
            <div class="bud-row">
              <div class="bud-top"><span>${esc(it.name)}</span><b>${fmtMoney(it.amount)} <span style="color:var(--mint)">(${pct}%)</span></b></div>
              <div class="mini-track" style="margin-bottom:6px"><div class="mini-fill" style="width:${pct}%;background:var(--mint)"></div></div>
            </div>
          `;
        }).join('') : ''}
      </div>
    `;
  }

  // 4. Детализация расходов по категориям + честное сравнение + лимиты (PRO)
  const catsEl = document.getElementById('fin-cats-wrap');
  if (catsEl) {
    const last7 = getLastNDays(7);
    const scopedExp = (state.finances || []).filter(f => {
      if (f.type !== 'expense') return false;
      if (finCatPeriod === 'day') return f.date === selectedDate;
      if (finCatPeriod === '7d') return last7.includes(f.date);
      return (f.date || '').startsWith(monthKey);
    });
    const scopedTotal = scopedExp.reduce((a, f) => a + Number(f.amount || 0), 0);

    let prevMap = new Map();
    if (finCatPeriod === 'month') {
      if (isPro) {
        prevMap = LifeFinancePro.getFairComparison(monthKey).prevByCat;
      } else {
        (state.finances || []).forEach(f => {
          if (f.type === 'expense' && (f.date || '').startsWith(prevMonthKey)) {
            const c = f.category || 'Прочее';
            prevMap.set(c, (prevMap.get(c) || 0) + Number(f.amount || 0));
          }
        });
      }
    }

    const catMap = new Map();
    scopedExp.forEach(f => {
      const c = f.category || 'Прочее';
      catMap.set(c, (catMap.get(c) || 0) + Number(f.amount || 0));
    });
    const allCats = getAllExpenseCats();
    const sortedCats = Array.from(catMap.entries())
      .map(([name, sum]) => {
        const meta = allCats.find(x => x.name === name);
        let diffHtml = '';
        if (finCatPeriod === 'month' && prevMap.has(name)) {
          const prevSum = prevMap.get(name);
          if (prevSum > 0) {
            const diffPct = Math.round(((sum - prevSum) / prevSum) * 100);
            if (diffPct > 0) diffHtml = ` <span style="color:var(--danger);font-size:11px">↑${diffPct}%</span>`;
            else if (diffPct < 0) diffHtml = ` <span style="color:var(--mint);font-size:11px">↓${Math.abs(diffPct)}%</span>`;
          }
        }
        const limit = (finCatPeriod === 'month' && isPro) ? LifeFinancePro.getCategoryLimit(name) : 0;
        const limitPct = limit > 0 ? Math.round((sum / limit) * 100) : 0;
        let barPct = scopedTotal > 0 ? Math.round((sum / scopedTotal) * 100) : 0;
        let barColor = meta ? meta.color : '#f3a953';
        let limitHtml = '';
        if (limit > 0) {
          barPct = Math.min(100, limitPct);
          const lCls = limitPct >= 100 ? 'over' : (limitPct >= 80 ? 'warn' : 'ok');
          if (limitPct >= 100) barColor = '#ef4444';
          else if (limitPct >= 80) barColor = '#f59e0b';
          limitHtml = `<span class="fin-limit-tag ${lCls}">до ${fmtMoney(limit)}</span>`;
        }
        return { name, sum, pct: scopedTotal > 0 ? Math.round((sum / scopedTotal) * 100) : 0, barPct, color: meta ? meta.color : '#f3a953', barColor, diffHtml, limitHtml };
      })
      .sort((a, b) => b.sum - a.sum);

    catsEl.innerHTML = `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:8px">
          <div>
            <div class="item-title" style="font-size:15px">Расходы по категориям</div>
            <div class="item-sub">Итого: <b>${fmtMoney(scopedTotal)}</b>${finSelectedCatFilter ? ' • фильтр: ' + esc(finSelectedCatFilter) : ''}</div>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            ${finSelectedCatFilter ? `<button class="link-btn" onclick="toggleFinCatFilter(null)">Сброс</button>` : ''}
            ${hasPro ? `<button class="link-btn" onclick="LifeFinancePro.openLimitsModal()">🎯 Лимиты${isPro ? '' : ' 🔒'}</button>` : ''}
          </div>
        </div>
        <div class="seg col-3" style="margin-bottom:10px">
          <button type="button" class="${finCatPeriod === 'month' ? 'active' : ''}" onclick="setFinCatPeriod('month')">Месяц</button>
          <button type="button" class="${finCatPeriod === '7d' ? 'active' : ''}" onclick="setFinCatPeriod('7d')">7 дней</button>
          <button type="button" class="${finCatPeriod === 'day' ? 'active' : ''}" onclick="setFinCatPeriod('day')">День</button>
        </div>
        ${sortedCats.length ? sortedCats.map(c => `
          <div class="bud-row clickable ${finSelectedCatFilter === c.name ? 'active' : ''}" onclick="toggleFinCatFilter('${esc(c.name)}')">
            <div class="bud-top">
              <span><span class="tag-dot" style="background:${c.color};margin-right:6px"></span>${esc(c.name)}${c.limitHtml}</span>
              <b>${fmtMoney(c.sum)} <span style="color:var(--muted)">(${c.pct}%)</span>${c.diffHtml}</b>
            </div>
            <div class="mini-track" style="margin-bottom:2px"><div class="mini-fill" style="width:${c.barPct}%;background:${c.barColor}"></div></div>
          </div>
        `).join('') : '<div class="empty" style="padding:8px 0">За выбранный период расходов нет</div>'}
      </div>
    `;
  }

  // 5. Подписки и обязательные платежи
  const recEl = document.getElementById('fin-recurring-wrap');
  if (recEl) {
    const recs = (state.finRecurring || []).slice().sort((a, b) => (a.day || 1) - (b.day || 1));
    const recTotal = recs.reduce((a, r) => a + Number(r.amount || 0), 0);
    recEl.innerHTML = `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:${recs.length ? '6px' : '0'}">
          <div>
            <div class="item-title" style="font-size:15px">🔁 Подписки и платежи</div>
            <div class="item-sub">${recs.length ? ('В месяц: ' + fmtMoney(recTotal)) : 'Аренда, интернет, сервисы'}</div>
          </div>
          <button class="link-btn" onclick="openRecModal()">+ Добавить</button>
        </div>
        ${recs.map(r => {
          const paid = r.lastPaidMonth === monthKey;
          return `
            <div class="item">
              <div class="item-main">
                <div class="item-title" style="font-size:14px">${esc(r.title)}</div>
                <div class="item-sub">${fmtMoney(r.amount)} • ${r.day}-го числа${paid ? ' • <span style="color:var(--mint)">оплачено</span>' : ''}</div>
              </div>
              <div style="display:flex;align-items:center;gap:4px">
                ${paid ? '' : `<button class="qdate-btn" style="color:var(--mint);border-color:var(--mint)" onclick="payRecurring(${r.id})">Оплачено</button>`}
                <button class="del" onclick="delItem('finRecurring', ${r.id})">×</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  // 6. Долги
  const debtsEl = document.getElementById('fin-debts-wrap');
  if (debtsEl) {
    const activeDebts = (state.finDebts || []).filter(d => !d.closed);
    if (activeDebts.length) {
      debtsEl.innerHTML = `
        <div class="card">
          <div class="home-sec-head" style="margin-bottom:6px">
            <div class="item-title" style="font-size:15px">Долги и займы</div>
            <button class="link-btn" onclick="openFinanceModal({ type: 'debt', date: selectedDate })">+ Долг</button>
          </div>
          ${activeDebts.map(d => `
            <div class="debt-item">
              <div class="item" style="padding:0;border:none">
                <div class="item-main">
                  <div class="item-title" style="font-size:14px">${d.direction === 'borrowed' ? 'Вы должны: ' : 'Вам должен: '}${esc(d.person)}</div>
                  <div class="item-sub">${fmtMoney(d.amount)}${d.dueDate ? ' • до ' + esc(prettyDate(d.dueDate)) : ''}${d.note ? ' • ' + esc(d.note) : ''}</div>
                </div>
                <button class="qdate-btn" style="color:var(--mint);border-color:var(--mint)" onclick="markDebtPaid(${d.id})">Закрыть</button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    } else {
      debtsEl.innerHTML = '';
    }
  }

  // 7. Цели накопления
  const goalsEl = document.getElementById('fin-goals-wrap');
  if (goalsEl) {
    const goals = state.finGoals || [];
    goalsEl.innerHTML = `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:${goals.length ? '6px' : '0'}">
          <div class="item-title" style="font-size:15px">Цели накопления</div>
          <button class="link-btn" onclick="openGoalModal()">+ Цель</button>
        </div>
        ${goals.map(g => {
          const pct = g.target > 0 ? Math.min(100, Math.round(((g.saved || 0) / g.target) * 100)) : 0;
          return `
            <div class="goal-item">
              <div class="bud-top">
                <span>${esc(g.title)}</span>
                <b>${fmtMoney(g.saved || 0)} / ${fmtMoney(g.target)} (${pct}%)</b>
              </div>
              <div class="mini-track" style="margin-bottom:6px"><div class="mini-fill" style="width:${pct}%;background:var(--blue)"></div></div>
              <div style="display:flex;justify-content:flex-end;gap:8px">
                <button class="qdate-btn" onclick="topUpGoal(${g.id})">+ Пополнить</button>
                <button class="del" style="font-size:16px" onclick="delItem('finGoals', ${g.id})">×</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  // 7.5 Поиск, фильтр по счёту и экспорт CSV (PRO)
  const toolsEl = document.getElementById('fin-tools-wrap');
  if (toolsEl) {
    const activeElId = document.activeElement && document.activeElement.id;
    const caretPos = (activeElId === 'fin-pro-search-inp') ? document.activeElement.selectionStart : null;
    toolsEl.innerHTML = hasPro ? LifeFinancePro.renderListTools(monthKey) : '';
    if (activeElId === 'fin-pro-search-inp') {
      const inp = document.getElementById('fin-pro-search-inp');
      if (inp) {
        inp.focus();
        if (caretPos !== null) { try { inp.setSelectionRange(caretPos, caretPos); } catch (e) {} }
      }
    }
  }

  // 8. Список операций
  const listEl = document.getElementById('fin-list');
  if (listEl) {
    let items = (state.finances || []).filter(f => finFilter === 'all' || f.type === finFilter);
    if (finSelectedCatFilter) items = items.filter(f => f.type === 'expense' && f.category === finSelectedCatFilter);
    if (hasPro) items = LifeFinancePro.filterOperations(items, monthKey);
    listEl.innerHTML = items.length ? items.slice(0, 60).map(f => {
      const sign = f.type === 'income' ? '+' : (f.type === 'transfer' ? '⇄ ' : '−');
      const cls = f.type === 'income' ? 'inc' : (f.type === 'transfer' ? 'tr' : '');
      const wMeta = hasPro ? LifeFinancePro.getWalletById(f.walletId || 'card') : null;
      const wTxt = wMeta ? ` • ${wMeta.icon} ${wMeta.name}` : '';
      return `
        <div class="item">
          <div class="item-main">
            <div class="item-title" style="font-size:14px">
              <span class="badge ${cls}">${esc(f.category || 'Операция')}</span>
              <span class="fin-amt ${cls}">${sign}${fmtMoney(f.amount)}</span>
            </div>
            <div class="item-sub">${esc(prettyDate(f.date))}${esc(wTxt)}${f.note ? ' • ' + esc(f.note) : ''}</div>
          </div>
          <button class="del" onclick="delItem('finances', ${f.id})">×</button>
        </div>
      `;
    }).join('') : '<div class="empty">Операций за выбранный период нет</div>';
  }
}
