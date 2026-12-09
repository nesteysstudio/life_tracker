function setBodySub(sub) {
  bodySub = sub;
  openSphere(sub === 'metrics' ? 'metrics' : 'sleep');
}

function addSleep() {
  const hours = parseFloat(document.getElementById('sleep-hours').value);
  const quality = document.getElementById('sleep-qual').value;
  if (!hours || hours <= 0) {
    showToast('Укажите длительность сна');
    return;
  }

  state.sleep.unshift({
    id: Date.now(),
    date: selectedDate,
    hours,
    quality,
    source: 'manual'
  });

  document.getElementById('sleep-hours').value = '';
  closeModal();
  haptic('success');
  saveAndRender();
  showToast('Данные сохранены — сон записан');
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

function renderBodyLists() {
  const norm = getHealthySleepNorm(state.settings.age);
  const normEl = document.getElementById('sleep-norm-banner');
  if (normEl) {
    normEl.innerHTML = `
      <div class="item" style="padding:2px 0">
        <div class="item-main">
          <div class="item-title" style="font-size:14px">Ваша норма здорового сна</div>
          <div class="item-sub">Возрастная группа: ${esc(norm.group)}</div>
        </div>
        <span class="version-pill" style="color:var(--blue)">${esc(norm.label)}</span>
      </div>
    `;
  }

  const sEl = document.getElementById('sleep-list');
  if (sEl) {
    sEl.innerHTML = state.sleep.length ? state.sleep.map(s => `
      <div class="item">
        <div class="item-main">
          <div class="item-title">${s.hours} ч — ${esc(s.quality)}</div>
          <div class="item-sub">${esc(prettyDate(s.date))}</div>
        </div>
        <button class="del" onclick="delItem('sleep', ${s.id})">×</button>
      </div>
    `).join('') : '<div class="empty">Записей сна пока нет</div>';
  }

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