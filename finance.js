function setFinFilter(f) {
  finFilter = f;
  ['all', 'car', 'food'].forEach(k => {
    document.getElementById('ff-' + k).classList.toggle('active', k === f);
  });
  renderFinanceList();
}

function addFinance() {
  const amount = parseFloat(document.getElementById('fin-amount').value);
  const cat = document.getElementById('fin-cat').value;
  const note = document.getElementById('fin-note').value.trim();
  if (!amount || amount <= 0) return;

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
  haptic('light');
  saveAndRender();
  showToast('Расход записан');
}

function renderFinanceList() {
  const monthKey = selectedDate.slice(0, 7);
  let fins = state.finances.filter(f => (f.date || '').startsWith(monthKey));
  if (finFilter === 'car') fins = fins.filter(f => f.isCar);
  if (finFilter === 'food') fins = fins.filter(f => f.category === 'Питание');

  const sumMonth = fins.reduce((a, f) => a + f.amount, 0);
  const sumDay = fins.filter(f => f.date === selectedDate).reduce((a, f) => a + f.amount, 0);

  document.getElementById('fin-summary').innerHTML = `
    <div class="item" style="padding:2px 0">
      <div class="item-main">
        <div class="item-sub">Итого по фильтру за месяц</div>
        <div class="item-title" style="font-size:20px;margin-top:2px">${fmtMoney(sumMonth)}</div>
      </div>
      <div class="item-sub" style="text-align:right">За выбранный день<br><b>${fmtMoney(sumDay)}</b></div>
    </div>
  `;

  document.getElementById('fin-list').innerHTML = fins.length ? fins.map(f => `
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