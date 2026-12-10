let selectedMetricName = 'Вес';
let editingMetricId = null;
let mmMode = 'point'; // 'point' (точечный: вес, обхваты) | 'daily_sum' (сумма за день: вода, шаги)

const METRIC_PRESETS = [
  { name: 'Вес',         unit: 'кг',      mode: 'point',     defaultGoal: '',     step: '0.1', placeholder: '75.5' },
  { name: 'Вода',        unit: 'мл',      mode: 'daily_sum', defaultGoal: '2200', step: '50',  placeholder: '250', quickAdds: [250, 500] },
  { name: 'Шаги',        unit: 'шаг',     mode: 'daily_sum', defaultGoal: '10000',step: '100', placeholder: '2500', quickAdds: [1000, 3000] },
  { name: 'Талия',       unit: 'см',      mode: 'point',     defaultGoal: '',     step: '0.5', placeholder: '80' },
  { name: 'Бицепс',      unit: 'см',      mode: 'point',     defaultGoal: '',     step: '0.5', placeholder: '36' },
  { name: 'Сахар крови', unit: 'ммоль/л', mode: 'point',     defaultGoal: '5.5',  step: '0.1', placeholder: '5.2' },
  { name: 'Пульс',       unit: 'уд/мин',  mode: 'point',     defaultGoal: '70',   step: '1',   placeholder: '68' },
  { name: 'Температура', unit: '°C',      mode: 'point',     defaultGoal: '36.6', step: '0.1', placeholder: '36.6' }
];

function updateFloatingMetricsBtn() {
  const wrap = document.getElementById('fab-metrics-wrap');
  if (!wrap) return;
  wrap.classList.toggle('visible', currentTab === 'spheres' && activeSphere === 'metrics');
}

function getMetricMeta(name) {
  const clean = String(name || '').trim();
  const preset = METRIC_PRESETS.find(p => p.name.toLowerCase() === clean.toLowerCase());
  const customCfg = (state.metricConfigs && state.metricConfigs[clean]) || {};
  return {
    name: clean || 'Вес',
    unit: customCfg.unit || (preset ? preset.unit : ''),
    mode: customCfg.mode || (preset ? preset.mode : 'point'),
    goal: customCfg.goal !== undefined ? customCfg.goal : (preset ? preset.defaultGoal : ''),
    quickAdds: preset && preset.quickAdds ? preset.quickAdds : null
  };
}

function selectMetricTrack(name) {
  selectedMetricName = name;
  haptic('light');
  renderMetricsSphere();
}

/* --- Расчёт ИМТ и дневной нормы воды из параметров тела --- */
function calcBodyComposition() {
  const h = parseFloat(state.settings && state.settings.height);
  const lastWeightEntry = (state.metrics || []).find(m => String(m.name || '').toLowerCase() === 'вес');
  const w = lastWeightEntry ? parseFloat(lastWeightEntry.value) : parseFloat(state.settings && state.settings.weight);

  const waterNormMl = (w && w > 20 && w < 300) ? Math.round((w * 30) / 50) * 50 : 2000;

  if (!h || !w || h < 100 || h > 250 || w < 25 || w > 350) {
    return { bmi: null, label: 'Укажите рост и вес', badgeCls: '', waterNormMl, weight: w || null, height: h || null };
  }

  const hm = h / 100;
  const bmi = Number((w / (hm * hm)).toFixed(1));
  let label = 'Норма';
  let badgeCls = 'mint';
  if (bmi < 18.5) { label = 'Дефицит массы'; badgeCls = 'blue'; }
  else if (bmi >= 25 && bmi < 30) { label = 'Избыток массы'; badgeCls = 'amber'; }
  else if (bmi >= 30) { label = 'Ожирение'; badgeCls = 'danger'; }

  return { bmi, label, badgeCls, waterNormMl, weight: w, height: h };
}

/* --- Быстрое добавление воды / шагов в 1 тап --- */
function quickAddMetricAmount(name, addVal) {
  const meta = getMetricMeta(name);
  const val = Number(addVal || 0);
  if (!val) return;

  state.metrics.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    date: selectedDate || todayStr(),
    name: meta.name,
    value: val,
    unit: meta.unit,
    mode: meta.mode,
    note: 'Быстрый ввод',
    source: 'quick'
  });

  selectedMetricName = meta.name;
  haptic('success');
  saveAndRender();
  showToast(`+${val} ${meta.unit} (${meta.name})`);
}

/* --- Шторка добавления и редактирования замера --- */
function setMmMode(mode) {
  mmMode = (mode === 'daily_sum') ? 'daily_sum' : 'point';
  const bPt = document.getElementById('mm-mode-point');
  const bSum = document.getElementById('mm-mode-sum');
  if (bPt) bPt.classList.toggle('active', mmMode === 'point');
  if (bSum) bSum.classList.toggle('active', mmMode === 'daily_sum');
}

function applyMetricPreset(presetName) {
  const p = METRIC_PRESETS.find(x => x.name === presetName);
  if (!p) return;
  const meta = getMetricMeta(p.name);
  document.getElementById('mm-name').value = p.name;
  document.getElementById('mm-unit').value = meta.unit || p.unit;
  document.getElementById('mm-goal').value = meta.goal || '';
  document.getElementById('mm-val').placeholder = p.placeholder || '0';
  setMmMode(meta.mode || p.mode);
  renderMetricPresetChips(p.name);
}

function renderMetricPresetChips(activeName) {
  const box = document.getElementById('mm-presets-box');
  if (!box) return;
  box.innerHTML = METRIC_PRESETS.map(p => {
    const act = String(activeName || '').toLowerCase() === p.name.toLowerCase();
    return `<button type="button" class="chip ${act ? 'active' : ''}" onclick="applyMetricPreset('${esc(p.name)}')">${esc(p.name)}</button>`;
  }).join('');
}

function openMetricsModal(opts) {
  const o = opts || {};
  editingMetricId = null;
  const qm = document.getElementById('quick-modal');
  if (qm) qm.classList.remove('open');

  const startName = o.name || selectedMetricName || 'Вес';
  const meta = getMetricMeta(startName);
  const comp = calcBodyComposition();

  document.getElementById('mm-modal-title').textContent = 'Новый замер';
  document.getElementById('mm-submit-btn').textContent = 'Сохранить замер';
  document.getElementById('mm-name').value = meta.name;
  document.getElementById('mm-val').value = '';
  document.getElementById('mm-unit').value = meta.unit;
  document.getElementById('mm-goal').value = (meta.name === 'Вода' && !meta.goal) ? comp.waterNormMl : (meta.goal || '');
  document.getElementById('mm-date').value = o.date || selectedDate || todayStr();
  document.getElementById('mm-note').value = '';

  setMmMode(meta.mode);
  renderMetricPresetChips(meta.name);
  document.getElementById('metrics-modal').classList.add('open');
}

function openEditMetricModal(id) {
  const m = state.metrics.find(x => x.id === id);
  if (!m) return;
  editingMetricId = id;

  const meta = getMetricMeta(m.name);
  document.getElementById('mm-modal-title').textContent = 'Редактировать замер';
  document.getElementById('mm-submit-btn').textContent = 'Сохранить изменения';
  document.getElementById('mm-name').value = m.name || '';
  document.getElementById('mm-val').value = m.value !== undefined ? m.value : '';
  document.getElementById('mm-unit').value = m.unit || meta.unit || '';
  document.getElementById('mm-goal').value = meta.goal || '';
  document.getElementById('mm-date').value = m.date || selectedDate || todayStr();
  document.getElementById('mm-note').value = m.note || '';

  setMmMode(m.mode || meta.mode);
  renderMetricPresetChips(m.name);
  document.getElementById('metrics-modal').classList.add('open');
}

function closeMetricsModal() {
  editingMetricId = null;
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  document.getElementById('metrics-modal').classList.remove('open');
}

function saveMetricFromModal() {
  const name = document.getElementById('mm-name').value.trim();
  const val = parseFloat(document.getElementById('mm-val').value);
  const unit = document.getElementById('mm-unit').value.trim();
  const goalRaw = document.getElementById('mm-goal').value.trim();
  const goal = goalRaw !== '' ? parseFloat(goalRaw) : '';
  const date = document.getElementById('mm-date').value || selectedDate || todayStr();
  const note = document.getElementById('mm-note').value.trim();

  if (!name || isNaN(val)) {
    showToast('Укажите показатель и значение');
    return;
  }

  if (!state.metricConfigs || typeof state.metricConfigs !== 'object') state.metricConfigs = {};
  state.metricConfigs[name] = {
    unit,
    mode: mmMode,
    goal: (!isNaN(goal) && goal !== '') ? goal : ''
  };

  if (name.toLowerCase() === 'вес' && val > 20 && val < 350) {
    state.settings.weight = val;
  }

  selectedMetricName = name;

  if (editingMetricId !== null) {
    const item = state.metrics.find(x => x.id === editingMetricId);
    if (item) {
      item.name = name;
      item.value = val;
      item.unit = unit;
      item.mode = mmMode;
      item.date = date;
      item.note = note;
    }
    closeMetricsModal();
    haptic('success');
    saveAndRender();
    showToast('Замер обновлён');
    return;
  }

  state.metrics.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    date,
    name,
    value: val,
    unit,
    mode: mmMode,
    note,
    source: 'manual'
  });

  closeMetricsModal();
  haptic('success');
  saveAndRender();
  showToast('Данные сохранены — замер добавлен');
}

function addMetric() {
  const name = document.getElementById('met-name').value.trim();
  const val = parseFloat(document.getElementById('met-val').value);
  const unit = document.getElementById('met-unit').value.trim();
  if (!name || isNaN(val)) {
    showToast('Заполните показатель и значение');
    return;
  }
  const meta = getMetricMeta(name);
  state.metrics.unshift({
    id: Date.now(),
    date: selectedDate,
    name,
    value: val,
    unit: unit || meta.unit,
    mode: meta.mode,
    source: 'manual'
  });
  selectedMetricName = name;
  document.getElementById('met-val').value = '';
  closeModal();
  haptic('success');
  saveAndRender();
  showToast('Данные сохранены — замер добавлен');
}

/* --- Сбор агрегированной серии данных по показателю --- */
function getMetricSeries(metricName) {
  const meta = getMetricMeta(metricName);
  const entries = (state.metrics || []).filter(m => String(m.name || '').toLowerCase() === metricName.toLowerCase());

  if (meta.mode === 'daily_sum') {
    const dayMap = {};
    entries.forEach(e => {
      const k = e.date || todayStr();
      dayMap[k] = (dayMap[k] || 0) + Number(e.value || 0);
    });
    const keys = Object.keys(dayMap).sort();
    return keys.map(k => ({
      date: k,
      value: Number(dayMap[k].toFixed(2)),
      label: parseDateKey(k).getDate() + '.' + String(parseDateKey(k).getMonth() + 1).padStart(2, '0')
    }));
  }

  return entries
    .slice()
    .sort((a, b) => (a.date || '').localeCompare(b.date || '') || a.id - b.id)
    .map(e => {
      const d = parseDateKey(e.date || todayStr());
      return {
        date: e.date,
        value: Number(e.value || 0),
        label: d.getDate() + '.' + String(d.getMonth() + 1).padStart(2, '0')
      };
    });
}

/* --- Главный рендер сферы Замеры --- */
function renderMetricsSphere() {
  const comp = calcBodyComposition();
  const hide = !!(state.settings && state.settings.hideNumbers);

  // 1. Карточка параметров тела и ИМТ
  const bodyCard = document.getElementById('metrics-body-card');
  if (bodyCard) {
    const wTxt = comp.weight ? (hide ? '••• кг' : comp.weight + ' кг') : '—';
    const hTxt = comp.height ? (comp.height + ' см') : '—';
    const bmiTxt = comp.bmi ? (hide ? '•••' : comp.bmi) : '—';
    bodyCard.innerHTML = `
      <div class="home-sec-head" style="margin-bottom:10px">
        <div>
          <div class="item-title" style="font-size:15px">Индекс массы тела (ИМТ)</div>
          <div class="item-sub">Рост ${esc(hTxt)} • Вес ${esc(wTxt)} • Норма воды ~${comp.waterNormMl} мл</div>
        </div>
        ${comp.bmi ? `<span class="sleep-eval-badge ${comp.badgeCls}">${esc(comp.label)} (${esc(String(bmiTxt))})</span>` : `<button class="link-btn" onclick="switchTab('settings')">Заполнить</button>`}
      </div>
    `;
  }

  // 2. Карточки отслеживаемых показателей (сетка 2x2)
  const existingNames = Array.from(new Set((state.metrics || []).map(m => m.name).filter(Boolean)));
  const defaultNames = ['Вес', 'Вода', 'Талия', 'Шаги'];
  const trackNames = Array.from(new Set([...defaultNames, ...existingNames]));
  if (!trackNames.includes(selectedMetricName)) {
    selectedMetricName = trackNames[0] || 'Вес';
  }

  const cardsGrid = document.getElementById('metrics-cards-grid');
  if (cardsGrid) {
    cardsGrid.innerHTML = trackNames.map(name => {
      const meta = getMetricMeta(name);
      const series = getMetricSeries(name);
      const isSelected = (name === selectedMetricName);
      const goalVal = meta.name === 'Вода' && !meta.goal ? comp.waterNormMl : parseFloat(meta.goal);

      let mainVal = '—';
      let subTxt = 'нет записей';
      let pct = 0;

      if (meta.mode === 'daily_sum') {
        const dayEntry = series.find(s => s.date === selectedDate);
        const curSum = dayEntry ? dayEntry.value : 0;
        mainVal = hide ? '•••' : (curSum + ' ' + meta.unit);
        if (goalVal > 0) {
          pct = Math.min(100, Math.round((curSum / goalVal) * 100));
          subTxt = `цель ${goalVal} ${meta.unit} (${pct}%)`;
        } else {
          pct = curSum > 0 ? 100 : 0;
          subTxt = 'сумма за день';
        }
      } else {
        const last = series[series.length - 1];
        const prev = series.length >= 2 ? series[series.length - 2] : null;
        if (last) {
          mainVal = hide ? '•••' : (last.value + ' ' + meta.unit);
          pct = 100;
          if (prev) {
            const diff = Number((last.value - prev.value).toFixed(2));
            const sign = diff > 0 ? '+' : '';
            subTxt = diff === 0 ? 'без изменений' : `${sign}${diff} ${meta.unit} к прошлому`;
          } else {
            subTxt = prettyDate(last.date);
          }
        }
      }

      const quickBtns = meta.quickAdds
        ? `<div class="met-quick-row" onclick="event.stopPropagation()">
            ${meta.quickAdds.map(q => `<button type="button" class="qdate-btn" style="padding:3px 8px;font-size:11px" onclick="quickAddMetricAmount('${esc(meta.name)}', ${q})">+${q}</button>`).join('')}
           </div>`
        : '';

      return `
        <div class="met-card ${isSelected ? 'active' : ''}" onclick="selectMetricTrack('${esc(meta.name)}')">
          <div>
            <div class="bud-top" style="margin-bottom:6px">
              <b style="font-size:14px">${esc(meta.name)}</b>
              <span style="font-size:11px;color:var(--muted)">${esc(meta.unit)}</span>
            </div>
            <div class="mini-track" style="margin-bottom:10px"><div class="mini-fill" style="width:${pct}%;background:var(--mint)"></div></div>
          </div>
          <div>
            <div class="met-val">${esc(mainVal)}</div>
            <div class="item-sub" style="margin-top:2px">${esc(subTxt)}</div>
            ${quickBtns}
          </div>
        </div>
      `;
    }).join('');
  }

  // 3. График динамики и сводка по выбранному показателю
  const chartCard = document.getElementById('metrics-chart-card');
  if (chartCard) {
    const meta = getMetricMeta(selectedMetricName);
    const series = getMetricSeries(selectedMetricName);
    const slice = series.slice(-12);

    if (slice.length) {
      const vals = slice.map(x => x.value);
      const minV = Math.min(...vals);
      const maxV = Math.max(...vals);
      const avgV = Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1));
      const firstV = vals[0];
      const lastV = vals[vals.length - 1];
      const totalDiff = Number((lastV - firstV).toFixed(2));
      const diffSign = totalDiff > 0 ? '+' : '';

      const span = maxV - minV;
      chartCard.innerHTML = `
        <div class="home-sec-head" style="margin-bottom:6px">
          <div>
            <div class="item-title" style="font-size:15px">Динамика: ${esc(meta.name)}</div>
            <div class="item-sub">Последние ${slice.length} ${meta.mode === 'daily_sum' ? 'дн.' : 'замеров'}</div>
          </div>
          <button class="link-btn" onclick="openMetricsModal({ name: '${esc(meta.name)}' })">+ Записать</button>
        </div>

        <div class="bar-chart days-7" style="height:115px">
          ${slice.map(pt => {
            const hPct = span > 0
              ? Math.max(16, Math.round(((pt.value - minV) / span) * 80 + 18))
              : 65;
            return `
              <div class="bc-col">
                <span class="bc-lbl" style="font-size:9px">${hide ? '•' : pt.value}</span>
                <div class="bc-bar-wrap"><div class="bc-bar has" style="height:${hPct}%"></div></div>
                <span class="bc-lbl">${esc(pt.label)}</span>
              </div>
            `;
          }).join('')}
        </div>

        <div class="fin-kpis" style="margin-top:10px">
          <div class="fk-box">
            <span>Изменение</span>
            <b>${hide ? '•••' : (diffSign + totalDiff + ' ' + meta.unit)}</b>
          </div>
          <div class="fk-box">
            <span>Среднее</span>
            <b>${hide ? '•••' : (avgV + ' ' + meta.unit)}</b>
          </div>
          <div class="fk-box">
            <span>Мин / Макс</span>
            <b>${hide ? '•••' : (minV + '–' + maxV)}</b>
          </div>
        </div>
      `;
    } else {
      chartCard.innerHTML = `
        <div class="home-sec-head" style="margin-bottom:4px">
          <div class="item-title" style="font-size:15px">Динамика: ${esc(meta.name)}</div>
          <button class="link-btn" onclick="openMetricsModal({ name: '${esc(meta.name)}' })">+ Записать</button>
        </div>
        <div class="item-sub">Добавьте хотя бы один замер «${esc(meta.name)}», чтобы построить график и статистику.</div>
      `;
    }
  }

  // 4. Лента истории замеров по выбранному показателю
  const mEl = document.getElementById('met-list');
  if (mEl) {
    const filtered = (state.metrics || []).filter(m => String(m.name || '').toLowerCase() === selectedMetricName.toLowerCase());
    mEl.innerHTML = `
      <div class="home-sec-head" style="margin-bottom:6px">
        <div class="item-title" style="font-size:15px">История: ${esc(selectedMetricName)}</div>
        <span class="item-sub">${filtered.length} зап.</span>
      </div>
      ${filtered.length ? filtered.map(m => `
        <div class="item">
          <div class="item-main" style="cursor:pointer" onclick="openEditMetricModal(${m.id})">
            <div class="item-title">${esc(m.name)}: <b>${hide ? '•••' : m.value + ' ' + esc(m.unit)}</b></div>
            <div class="item-sub">${esc(prettyDate(m.date))}${m.note ? ' • ' + esc(m.note) : ''}</div>
          </div>
          <button class="del" onclick="delItem('metrics', ${m.id})">×</button>
        </div>
      `).join('') : `<div class="empty">Записей по «${esc(selectedMetricName)}» пока нет</div>`}
    `;
  }
}