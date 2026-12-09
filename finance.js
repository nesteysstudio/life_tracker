function setFinFilter(f) {
  finFilter = f;
  ['all', 'food', 'other'].forEach(k => {
    const btn = document.getElementById('ff-' + k);
    if (btn) btn.classList.toggle('active', k === f);
  });
  renderFinanceList();
}

function openAutoExpenseModal() {
  openQuickModal('finance');
  const catEl = document.getElementById('fin-cat');
  if (catEl) catEl.value = 'Авто: Бензин';
}

function addFinance() {
  const amount = parseFloat(document.getElementById('fin-amount').value);
  const cat = document.getElementById('fin-cat').value;
  const note = document.getElementById('fin-note').value.trim();
  if (!amount || amount <= 0) {
    showToast('Укажите сумму расхода');
    return;
  }

  state.finances.unshift({
    id: Date.now(),
    date: selectedDate,
    amount,
    category: cat,
    isCar: cat.startsWith('Авто'),
    note
  });

  document.getElementById('fin-amount').value = '';
  document.getElementById('fin-note').value = '';
  closeModal();
  haptic('success');
  saveAndRender();
  showToast('Данные сохранены — расход записан');
}

function renderFinanceList() {
  const monthKey = selectedDate.slice(0, 7);
  const allMonth = state.finances.filter(f => (f.date || '').startsWith(monthKey));
  let fins = allMonth;

  if (finFilter === 'food') fins = fins.filter(f => f.category === 'Питание');
  if (finFilter === 'other') fins = fins.filter(f => !f.isCar && f.category !== 'Питание');

  const sumFiltered = fins.reduce((a, f) => a + f.amount, 0);
  const sumAllMonth = allMonth.reduce((a, f) => a + f.amount, 0);
  const sumDay = fins.filter(f => f.date === selectedDate).reduce((a, f) => a + f.amount, 0);

  const sumEl = document.getElementById('fin-summary');
  if (sumEl) {
    sumEl.innerHTML = `
      <div class="item" style="padding:2px 0">
        <div class="item-main">
          <div class="item-sub">Итого по фильтру за месяц</div>
          <div class="item-title" style="font-size:20px;margin-top:2px">${fmtMoney(sumFiltered)}</div>
          <div class="item-sub">Всего трат за месяц: ${fmtMoney(sumAllMonth)}</div>
        </div>
        <div class="item-sub" style="text-align:right">За выбранный день<br><b>${fmtMoney(sumDay)}</b></div>
      </div>
    `;
  }

  const listEl = document.getElementById('fin-list');
  if (listEl) {
    listEl.innerHTML = fins.length ? fins.map(f => `
      <div class="item">
        <div class="item-main">
          <div class="item-title">
            <span class="badge ${f.isCar ? 'car' : ''}">${esc(f.category)}</span>
            ${fmtMoney(f.amount)}
          </div>
          <div class="item-sub">${esc(prettyDate(f.date))}${f.note ? ' • ' + esc(f.note) : ''}</div>
        </div>
        <button class="del" onclick="delItem('finances', ${f.id})">×</button>
      </div>
    `).join('') : '<div class="empty">Расходов за этот месяц нет</div>';
  }
}

function renderAutoSphere() {
  const monthKey = selectedDate.slice(0, 7);
  const allMonth = state.finances.filter(f => (f.date || '').startsWith(monthKey));
  const mCar = allMonth.filter(f => f.isCar);
  const allCar = state.finances.filter(f => f.isCar);

  const monthCarSum = mCar.reduce((a, f) => a + f.amount, 0);
  const fuelSum = mCar.filter(f => f.category === 'Авто: Бензин').reduce((a, f) => a + f.amount, 0);
  const serviceSum = mCar.filter(f => f.category === 'Авто: ТО/Запчасти').reduce((a, f) => a + f.amount, 0);
  const allMonthSum = allMonth.reduce((a, f) => a + f.amount, 0);
  const share = allMonthSum > 0 ? Math.round((monthCarSum / allMonthSum) * 100) : 0;

  const sumEl = document.getElementById('auto-summary');
  if (sumEl) {
    sumEl.innerHTML = `
      <div class="item" style="padding:2px 0 10px">
        <div class="item-main">
          <div class="item-sub">Расходы на авто за месяц</div>
          <div class="item-title" style="font-size:22px;color:var(--purple);margin-top:2px">${fmtMoney(monthCarSum)}</div>
        </div>
        <div class="item-sub" style="text-align:right">Доля в бюджете<br><b>${share}%</b></div>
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
        <div class="item-main">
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