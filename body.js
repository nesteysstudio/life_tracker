function setBodySub(sub) {
  bodySub = sub;
  openSphere(sub === 'metrics' ? 'metrics' : 'sleep');
}

function addMetric() {
  const name = document.getElementById('met-name').value.trim();
  const val = parseFloat(document.getElementById('met-val').value);
  const unit = document.getElementById('met-unit').value.trim();
  if (!name || isNaN(val)) {
    showToast('Заполните показатель и значение');
    return;
  }

  state.metrics.unshift({
    id: Date.now(),
    date: selectedDate,
    name,
    value: val,
    unit,
    source: 'manual'
  });

  document.getElementById('met-val').value = '';
  closeModal();
  haptic('success');
  saveAndRender();
  showToast('Данные сохранены — замер добавлен');
}

function renderMetricsSphere() {
  const mEl = document.getElementById('met-list');
  if (mEl) {
    mEl.innerHTML = state.metrics.length ? state.metrics.map(m => `
      <div class="item">
        <div class="item-main">
          <div class="item-title">${esc(m.name)}: ${state.settings.hideNumbers ? '•••' : m.value + ' ' + esc(m.unit)}</div>
          <div class="item-sub">${esc(prettyDate(m.date))}</div>
        </div>
        <button class="del" onclick="delItem('metrics', ${m.id})">×</button>
      </div>
    `).join('') : '<div class="empty">Замеров пока нет</div>';
  }
}