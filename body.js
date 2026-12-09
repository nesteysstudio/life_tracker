function setBodySub(sub) {
  bodySub = sub;
  document.getElementById('bf-sleep').classList.toggle('active', sub === 'sleep');
  document.getElementById('bf-metrics').classList.toggle('active', sub === 'metrics');
  document.getElementById('body-sleep').style.display = sub === 'sleep' ? 'block' : 'none';
  document.getElementById('body-metrics').style.display = sub === 'metrics' ? 'block' : 'none';
}

function addSleep() {
  const hours = parseFloat(document.getElementById('sleep-hours').value);
  const quality = document.getElementById('sleep-qual').value;
  if (!hours || hours <= 0) return;

  state.sleep.unshift({
    id: Date.now(),
    date: selectedDate,
    hours,
    quality,
    source: 'manual'
  });

  document.getElementById('sleep-hours').value = '';
  closeModal();
  saveAndRender();
  showToast('Сон записан');
}

function addMetric() {
  const name = document.getElementById('met-name').value.trim();
  const val = parseFloat(document.getElementById('met-val').value);
  const unit = document.getElementById('met-unit').value.trim();
  if (!name || isNaN(val)) return;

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
  saveAndRender();
  showToast('Замер добавлен');
}

function renderBodyLists() {
  document.getElementById('sleep-list').innerHTML = state.sleep.length ? state.sleep.map(s => `
    <div class="item">
      <div class="item-main">
        <div class="item-title">${s.hours} ч — ${esc(s.quality)}</div>
        <div class="item-sub">${esc(prettyDate(s.date))}</div>
      </div>
      <button class="del" onclick="delItem('sleep', ${s.id})">×</button>
    </div>
  `).join('') : '<div class="empty">Записей сна пока нет</div>';

  document.getElementById('met-list').innerHTML = state.metrics.length ? state.metrics.map(m => `
    <div class="item">
      <div class="item-main">
        <div class="item-title">${esc(m.name)}: ${state.settings.hideNumbers ? '•••' : m.value + ' ' + esc(m.unit)}</div>
        <div class="item-sub">${esc(prettyDate(m.date))}</div>
      </div>
      <button class="del" onclick="delItem('metrics', ${m.id})">×</button>
    </div>
  `).join('') : '<div class="empty">Замеров пока нет</div>';
}