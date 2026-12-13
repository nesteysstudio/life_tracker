let selectedMetricName = 'Вес';
let editingMetricId = null;
let mmMode = 'point'; // 'point' | 'daily_sum'
let mmDrinkType = 'Вода';
let mmHydrationFactor = 1;
let mmBpPeriod = 'morning'; // 'morning' | 'day' | 'evening'

const DRINK_TYPES = [
  { name: 'Вода',           factor: 1.00 },
  { name: 'Чай',            factor: 0.95 },
  { name: 'Кофе',           factor: 0.85 },
  { name: 'Лимонад / Сок',  factor: 0.80 },
  { name: 'Морс / Компот',  factor: 0.90 },
  { name: 'Молоко / Кефир', factor: 0.90 }
];

const DRINK_KEYWORDS = [
  'вода', 'жидкост', 'лимонад', 'чай', 'кофе', 'сок', 'кола',
  'пепси', 'морс', 'компот', 'квас', 'молоко', 'кефир', 'энергетик', 'смузи'
];

const METRIC_PRESETS = [
  { name: 'Вес',         unit: 'кг',        mode: 'point',     defaultGoal: '',      step: '0.1', placeholder: '75.5' },
  { name: 'Жидкости',    unit: 'мл',        mode: 'daily_sum', defaultGoal: '2200',  step: '50',  placeholder: '250', quickAdds: [250, 500] },
  { name: 'Давление',    unit: 'мм рт. ст.',mode: 'point',     defaultGoal: '',      step: '1',   placeholder: '120/80', isBp: true },
  { name: 'Шаги',        unit: 'шаг',       mode: 'daily_sum', defaultGoal: '10000', step: '100', placeholder: '2500', quickAdds: [1000, 3000] },
  { name: 'Талия',       unit: 'см',        mode: 'point',     defaultGoal: '',      step: '0.5', placeholder: '80' },
  { name: 'Бицепс',      unit: 'см',        mode: 'point',     defaultGoal: '',      step: '0.5', placeholder: '36' },
  { name: 'Сахар крови', unit: 'ммоль/л',   mode: 'point',     defaultGoal: '5.5',   step: '0.1', placeholder: '5.2' },
  { name: 'Пульс',       unit: 'уд/мин',    mode: 'point',     defaultGoal: '70',    step: '1',   placeholder: '68' },
  { name: 'Температура', unit: '°C',        mode: 'point',     defaultGoal: '36.6',  step: '0.1', placeholder: '36.6' }
];

const BP_PERIOD_LABELS = {
  morning: '🌅 Утро',
  day: '☀️ День',
  evening: '🌙 Вечер'
};

function isBpMetricName(rawName) {
  const low = String(rawName || '').trim().toLowerCase();
  return low === 'давление' || low === 'ад' || low.includes('давлен');
}

function getBpEval(sys, dia) {
  const s = Number(sys || 0);
  const d = Number(dia || 0);
  if (!s || !d) return { label: 'Нет данных', cls: '' };
  if (s < 90 || d < 60) return { label: 'Пониженное', cls: 'blue' };
  if (s >= 140 || d >= 90) return { label: 'Высокое', cls: 'danger' };
  if (s >= 130 || d >= 85) return { label: 'Повышенное', cls: 'amber' };
  if (s < 120 && d < 80) return { label: 'Оптимальное', cls: 'mint' };
  return { label: 'Норма', cls: 'mint' };
}

function defaultBpPeriodByHour() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 18) return 'day';
  return 'evening';
}

function isDrinkName(rawName) {
  const low = String(rawName || '').trim().toLowerCase();
  if (!low) return false;
  return DRINK_KEYWORDS.some(k => low.includes(k));
}

function migrateLegacyWaterMetrics() {
  if (!Array.isArray(state.metrics)) return;
  let changed = false;
  state.metrics.forEach(m => {
    const low = String(m.name || '').trim().toLowerCase();
    if (low === 'вода') {
      m.name = 'Жидкости';
      m.mode = 'daily_sum';
      if (!m.unit) m.unit = 'мл';
      if (!m.drinkType) m.drinkType = 'Вода';
      changed = true;
    } else if (isDrinkName(low) && low !== 'жидкости') {
      m.drinkType = m.name;
      m.name = 'Жидкости';
      m.mode = 'daily_sum';
      if (!m.unit) m.unit = 'мл';
      changed = true;
    }
  });
  if (state.metricConfigs && state.metricConfigs['Вода']) {
    if (!state.metricConfigs['Жидкости']) {
      state.metricConfigs['Жидкости'] = state.metricConfigs['Вода'];
    }
    delete state.metricConfigs['Вода'];
    changed = true;
  }
  if (changed && typeof DB !== 'undefined') DB.save(state);
}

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
    quickAdds: preset && preset.quickAdds ? preset.quickAdds : null,
    isBp: isBpMetricName(clean)
  };
}

function selectMetricTrack(name) {
  selectedMetricName = name;
  haptic('light');
  renderMetricsSphere();
}

function calcBodyComposition() {
  const h = parseFloat(state.settings && state.settings.height);
  const lastWeightEntry = (state.metrics || []).find(m => String(m.name || '').toLowerCase() === 'вес');
  const w = lastWeightEntry ? parseFloat(lastWeightEntry.value) : parseFloat(state.settings && state.settings.weight);

  const liquidNormMl = (w && w > 20 && w < 300) ? Math.round((w * 30) / 50) * 50 : 2200;

  if (!h || !w || h < 100 || h > 250 || w < 25 || w > 350) {
    return { bmi: null, label: 'Укажите рост и вес', badgeCls: '', liquidNormMl, weight: w || null, height: h || null, normalWeightMin: null, normalWeightMax: null };
  }

  const hm = h / 100;
  const bmi = Number((w / (hm * hm)).toFixed(1));
  const normalWeightMin = Number((18.5 * hm * hm).toFixed(1));
  const normalWeightMax = Number((24.9 * hm * hm).toFixed(1));

  let label = 'Норма';
  let badgeCls = 'mint';
  if (bmi < 18.5) { label = 'Дефицит массы'; badgeCls = 'blue'; }
  else if (bmi >= 25 && bmi < 30) { label = 'Избыток массы'; badgeCls = 'amber'; }
  else if (bmi >= 30) { label = 'Ожирение'; badgeCls = 'danger'; }

  return { bmi, label, badgeCls, liquidNormMl, weight: w, height: h, normalWeightMin, normalWeightMax };
}

function ensureBmiModal() {
  if (document.getElementById('bmi-info-modal')) return;
  const modal = document.createElement('div');
  modal.className = 'modal-bg';
  modal.id = 'bmi-info-modal';
  modal.onclick = function (e) { if (e.target === this) closeBmiInfoModal(); };
  modal.innerHTML = `
    <div class="sheet">
      <div class="sheet-head">
        <div class="sheet-title">Индекс массы тела (ИМТ)</div>
        <button class="del" onclick="closeBmiInfoModal()">×</button>
      </div>
      <div id="bmi-info-body"></div>
    </div>
  `;
  document.body.appendChild(modal);
}

function closeBmiInfoModal() {
  const el = document.getElementById('bmi-info-modal');
  if (el) el.classList.remove('open');
}

function openBmiInfoModal() {
  ensureBmiModal();
  const comp = calcBodyComposition();
  const hide = !!(state.settings && state.settings.hideNumbers);
  const body = document.getElementById('bmi-info-body');
  if (!body) return;

  if (!comp.bmi) {
    body.innerHTML = `
      <div class="advice-box">
        <div class="advice-title">Не хватает роста или веса</div>
        <div class="advice-text">Укажите рост и вес в разделе «Настройки» или запишите первый замер «Вес», чтобы рассчитать ИМТ и увидеть положение на шкале.</div>
      </div>
      <button class="btn-blue" onclick="closeBmiInfoModal(); switchTab('settings')">Открыть настройки</button>
    `;
    document.getElementById('bmi-info-modal').classList.add('open');
    return;
  }

  const clampedBmi = Math.max(15, Math.min(40, comp.bmi));
  let posPct = 0;
  if (clampedBmi < 18.5) {
    posPct = ((clampedBmi - 15) / (18.5 - 15)) * 16;
  } else if (clampedBmi < 25) {
    posPct = 16 + ((clampedBmi - 18.5) / (25 - 18.5)) * 32;
  } else if (clampedBmi < 30) {
    posPct = 48 + ((clampedBmi - 25) / (30 - 25)) * 22;
  } else {
    posPct = 70 + ((clampedBmi - 30) / (40 - 30)) * 30;
  }

  let verdictTitle = '';
  let verdictText = '';
  if (comp.bmi < 18.5) {
    const needKg = comp.normalWeightMin ? Math.max(0.1, Number((comp.normalWeightMin - comp.weight).toFixed(1))) : null;
    verdictTitle = 'Ниже нормы — дефицит массы тела';
    verdictText = needKg
      ? `До нижней границы нормы (${comp.normalWeightMin} кг) не хватает около ${needKg} кг. Обратите внимание на достаток калорий, белка и здоровых жиров в рационе.`
      : 'Значение ниже 18.5 указывает на пониженную массу тела относительно роста.';
  } else if (comp.bmi < 25) {
    verdictTitle = 'В пределах нормы';
    verdictText = `Ваш вес (${comp.weight} кг) попадает в здоровый диапазон для роста ${comp.height} см (${comp.normalWeightMin}–${comp.normalWeightMax} кг).`;
  } else if (comp.bmi < 30) {
    const excessKg = comp.normalWeightMax ? Math.max(0.1, Number((comp.weight - comp.normalWeightMax).toFixed(1))) : null;
    verdictTitle = 'Выше нормы — избыток массы тела';
    verdictText = excessKg
      ? `Выше верхней границы нормы (${comp.normalWeightMax} кг) примерно на ${excessKg} кг. Умеренный дефицит калорий, ежедневная активность и силовые тренировки помогут плавно снизить вес.`
      : 'Показатель между 25 и 29.9 говорит об умеренном превышении массы тела относительно роста.';
  } else {
    verdictTitle = 'Значительно выше нормы (ожирение)';
    verdictText = 'Показатель от 30 и выше повышает нагрузку на суставы и сердечно-сосудистую систему. Лучше снижать вес постепенно и при необходимости обсудить план с врачом.';
  }

  const bmiDisplay = hide ? '•••' : comp.bmi;
  const wDisplay = hide ? '•••' : comp.weight;
  const normRangeDisplay = hide ? '•••' : `${comp.normalWeightMin}–${comp.normalWeightMax} кг`;

  body.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px">
      <div>
        <div class="item-sub">Текущий ИМТ (рост ${comp.height} см • вес ${wDisplay} кг)</div>
        <div style="font-size:28px;font-weight:800;margin-top:2px">${esc(String(bmiDisplay))}</div>
      </div>
      <span class="sleep-eval-badge ${comp.badgeCls}">${esc(comp.label)}</span>
    </div>

    <div class="bmi-box">
      <div class="bmi-bar-track">
        <span style="width:16%;background:#3b82f6"></span>
        <span style="width:32%;background:#74d99f"></span>
        <span style="width:22%;background:#f3a953"></span>
        <span style="width:30%;background:#ef4444"></span>
        <i class="bmi-pin" style="left:${posPct.toFixed(1)}%"></i>
      </div>
      <div class="bmi-nums">
        <span>15</span>
        <span>18.5</span>
        <span>25</span>
        <span>30</span>
        <span>40</span>
      </div>
      <div class="bmi-zones">
        <span style="width:16%;color:#3b82f6">Дефицит</span>
        <span style="width:32%;color:#74d99f">Норма</span>
        <span style="width:22%;color:#f3a953">Избыток</span>
        <span style="width:30%;color:#ef4444">30+</span>
      </div>
    </div>

    <div class="advice-box">
      <div class="advice-title">${esc(verdictTitle)}</div>
      <div class="advice-text">${esc(verdictText)}</div>
    </div>

    <div class="item-sub" style="line-height:1.45;margin-top:8px">
      Нормальный вес для вашего роста: <b>${esc(normRangeDisplay)}</b>. Учитывайте, что ИМТ — общий ориентир: у людей с развитой мышечной массой цифра может быть выше без лишнего жира, поэтому полезно следить ещё и за обхватом талии.
    </div>
  `;

  document.getElementById('bmi-info-modal').classList.add('open');
}

function quickAddMetricAmount(name, addVal) {
  const meta = getMetricMeta(name);
  const val = Number(addVal || 0);
  if (!val) return;

  const isLiquid = meta.name.toLowerCase() === 'жидкости';
  state.metrics.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    date: selectedDate || todayStr(),
    name: meta.name,
    value: val,
    rawValue: val,
    drinkType: isLiquid ? 'Вода' : '',
    unit: meta.unit,
    mode: meta.mode,
    note: isLiquid ? 'Вода' : 'Быстрый ввод',
    source: 'quick'
  });

  selectedMetricName = meta.name;
  haptic('success');
  saveAndRender();
  showToast(`+${val} ${meta.unit} (${meta.name})`);
}

function setMmMode(mode) {
  mmMode = (mode === 'daily_sum') ? 'daily_sum' : 'point';
  const bPt = document.getElementById('mm-mode-point');
  const bSum = document.getElementById('mm-mode-sum');
  if (bPt) bPt.classList.toggle('active', mmMode === 'point');
  if (bSum) bSum.classList.toggle('active', mmMode === 'daily_sum');
}

function setMmBpPeriod(period) {
  mmBpPeriod = period || 'morning';
  ['morning', 'day', 'evening'].forEach(p => {
    const b = document.getElementById('mm-bpp-' + p);
    if (b) b.classList.toggle('active', p === mmBpPeriod);
  });
}

function updateBpLivePreview() {
  const box = document.getElementById('mm-bp-preview');
  if (!box) return;
  const sys = parseInt((document.getElementById('mm-bp-sys') || {}).value, 10) || 0;
  const dia = parseInt((document.getElementById('mm-bp-dia') || {}).value, 10) || 0;
  const pulse = parseInt((document.getElementById('mm-bp-pulse') || {}).value, 10) || 0;
  const ev = getBpEval(sys, dia);
  box.innerHTML = `
    <div>
      <div class="item-sub" style="margin-top:0">Артериальное давление</div>
      <div style="font-size:20px;font-weight:800;color:var(--text)">${sys && dia ? (sys + ' / ' + dia) : '— / —'}${pulse ? (' <span style="font-size:13px;color:var(--blue)">♥ ' + pulse + '</span>') : ''}</div>
    </div>
    <span class="sleep-eval-badge ${ev.cls}">${esc(ev.label)}</span>
  `;
}

function selectMmDrinkType(drinkName) {
  const found = DRINK_TYPES.find(d => d.name === drinkName) || { name: drinkName, factor: 1 };
  mmDrinkType = found.name;
  mmHydrationFactor = found.factor;
  renderDrinkChips();
}

function syncMetricModalSpecialBlocks() {
  renderDrinkChips();

  const curName = String((document.getElementById('mm-name') || {}).value || '').trim();
  const isBp = isBpMetricName(curName);
  const bpWrap = document.getElementById('mm-bp-wrap');
  const valEl = document.getElementById('mm-val');
  const valRow = valEl ? valEl.closest('.row') : null;
  const modeEl = document.getElementById('mm-mode-point');
  const modeField = modeEl ? modeEl.closest('.field') : null;

  if (bpWrap) bpWrap.style.display = isBp ? 'block' : 'none';
  if (valRow) valRow.style.display = isBp ? 'none' : 'flex';
  if (modeField) modeField.style.display = isBp ? 'none' : 'block';

  if (isBp) {
    const unitEl = document.getElementById('mm-unit');
    if (unitEl && !unitEl.value.trim()) unitEl.value = 'мм рт. ст.';
    updateBpLivePreview();
  }
}

function renderDrinkChips() {
  const wrap = document.getElementById('mm-drinks-wrap');
  const box = document.getElementById('mm-drinks-box');
  if (!wrap || !box) return;

  const curName = String(document.getElementById('mm-name').value || '').trim().toLowerCase();
  const show = (curName === 'жидкости' || isDrinkName(curName));
  wrap.style.display = show ? 'block' : 'none';
  if (!show) return;

  box.innerHTML = DRINK_TYPES.map(d => {
    const act = mmDrinkType === d.name;
    const pct = Math.round(d.factor * 100);
    return `<button type="button" class="chip ${act ? 'active' : ''}" onclick="selectMmDrinkType('${esc(d.name)}')">${esc(d.name)} (${pct}%)</button>`;
  }).join('');
}

function applyMetricPreset(presetName) {
  const p = METRIC_PRESETS.find(x => x.name === presetName);
  if (!p) return;
  const meta = getMetricMeta(p.name);
  const comp = calcBodyComposition();
  document.getElementById('mm-name').value = p.name;
  document.getElementById('mm-unit').value = meta.unit || p.unit;
  document.getElementById('mm-goal').value = (p.name === 'Жидкости' && !meta.goal) ? comp.liquidNormMl : (meta.goal || '');
  document.getElementById('mm-val').placeholder = p.placeholder || '0';
  setMmMode(meta.mode || p.mode);
  renderMetricPresetChips(p.name);
  syncMetricModalSpecialBlocks();
}

function renderMetricPresetChips(activeName) {
  const box = document.getElementById('mm-presets-box');
  if (!box) return;
  box.innerHTML = METRIC_PRESETS.map(p => {
    const act = String(activeName || '').toLowerCase() === p.name.toLowerCase();
    const prefix = p.isBp ? '❤️ ' : '';
    return `<button type="button" class="chip ${act ? 'active' : ''}" onclick="applyMetricPreset('${esc(p.name)}')">${prefix}${esc(p.name)}</button>`;
  }).join('');
}

function ensureDrinksBlockInModal() {
  const presetsBox = document.getElementById('mm-presets-box');
  const presetsField = presetsBox ? presetsBox.closest('.field') : null;

  if (!document.getElementById('mm-drinks-wrap') && presetsField) {
    const div = document.createElement('div');
    div.className = 'field';
    div.id = 'mm-drinks-wrap';
    div.style.display = 'none';
    div.innerHTML = `
      <span class="field-lbl">Тип напитка (индекс гидратации)</span>
      <div class="mx-filter-scroll" id="mm-drinks-box" style="margin-bottom:6px"></div>
      <label class="toggle-row" style="padding:2px 0;cursor:pointer">
        <span class="item-sub">Учитывать коэффициент усвоения (лимонад 80%)</span>
        <input id="mm-use-factor" type="checkbox" style="width:20px;height:20px;accent-color:var(--mint)">
      </label>
    `;
    presetsField.insertAdjacentElement('afterend', div);
  }

  if (!document.getElementById('mm-bp-wrap')) {
    const anchor = document.getElementById('mm-drinks-wrap') || presetsField;
    if (anchor) {
      const bpDiv = document.createElement('div');
      bpDiv.id = 'mm-bp-wrap';
      bpDiv.className = 'mp-bp-inputs';
      bpDiv.style.display = 'none';
      bpDiv.innerHTML = `
        <div class="mp-bp-preview" id="mm-bp-preview"></div>
        <div class="row">
          <div style="flex:1"><label class="field-lbl" for="mm-bp-sys">Верхнее</label><input id="mm-bp-sys" type="number" inputmode="numeric" placeholder="120" oninput="updateBpLivePreview()"></div>
          <div style="flex:1"><label class="field-lbl" for="mm-bp-dia">Нижнее</label><input id="mm-bp-dia" type="number" inputmode="numeric" placeholder="80" oninput="updateBpLivePreview()"></div>
          <div style="flex:1"><label class="field-lbl" for="mm-bp-pulse">Пульс (необ.)</label><input id="mm-bp-pulse" type="number" inputmode="numeric" placeholder="70" oninput="updateBpLivePreview()"></div>
        </div>
        <div class="field" style="margin-bottom:6px">
          <span class="field-lbl">Время замера</span>
          <div class="seg col-3" style="margin-bottom:0">
            <button type="button" id="mm-bpp-morning" class="active" onclick="setMmBpPeriod('morning')">🌅 Утро</button>
            <button type="button" id="mm-bpp-day" onclick="setMmBpPeriod('day')">☀️ День</button>
            <button type="button" id="mm-bpp-evening" onclick="setMmBpPeriod('evening')">🌙 Вечер</button>
          </div>
        </div>
      `;
      anchor.insertAdjacentElement('afterend', bpDiv);
    }
  }

  const nameInp = document.getElementById('mm-name');
  if (nameInp && !nameInp.dataset.drinkListener) {
    nameInp.dataset.drinkListener = '1';
    nameInp.addEventListener('input', syncMetricModalSpecialBlocks);
  }
}

function openMetricsModal(opts) {
  ensureDrinksBlockInModal();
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
  document.getElementById('mm-goal').value = (meta.name === 'Жидкости' && !meta.goal) ? comp.liquidNormMl : (meta.goal || '');
  document.getElementById('mm-date').value = o.date || selectedDate || todayStr();
  document.getElementById('mm-note').value = '';

  const bpSys = document.getElementById('mm-bp-sys');
  const bpDia = document.getElementById('mm-bp-dia');
  const bpPulse = document.getElementById('mm-bp-pulse');
  if (bpSys) bpSys.value = '';
  if (bpDia) bpDia.value = '';
  if (bpPulse) bpPulse.value = '';
  setMmBpPeriod(defaultBpPeriodByHour());

  mmDrinkType = 'Вода';
  mmHydrationFactor = 1;
  const uf = document.getElementById('mm-use-factor');
  if (uf) uf.checked = false;

  setMmMode(meta.mode);
  renderMetricPresetChips(meta.name);
  syncMetricModalSpecialBlocks();
  document.getElementById('metrics-modal').classList.add('open');
}

function openEditMetricModal(id) {
  ensureDrinksBlockInModal();
  const m = state.metrics.find(x => x.id === id);
  if (!m) return;
  editingMetricId = id;

  const meta = getMetricMeta(m.name);
  document.getElementById('mm-modal-title').textContent = 'Редактировать замер';
  document.getElementById('mm-submit-btn').textContent = 'Сохранить изменения';
  document.getElementById('mm-name').value = m.name || '';
  document.getElementById('mm-val').value = m.rawValue !== undefined ? m.rawValue : (m.value !== undefined ? m.value : '');
  document.getElementById('mm-unit').value = m.unit || meta.unit || '';
  document.getElementById('mm-goal').value = meta.goal || '';
  document.getElementById('mm-date').value = m.date || selectedDate || todayStr();
  document.getElementById('mm-note').value = m.note || '';

  const bpSys = document.getElementById('mm-bp-sys');
  const bpDia = document.getElementById('mm-bp-dia');
  const bpPulse = document.getElementById('mm-bp-pulse');
  if (bpSys) bpSys.value = m.sys || '';
  if (bpDia) bpDia.value = m.dia || '';
  if (bpPulse) bpPulse.value = m.pulse || '';
  setMmBpPeriod(m.bpPeriod || defaultBpPeriodByHour());

  selectMmDrinkType(m.drinkType || 'Вода');
  const uf = document.getElementById('mm-use-factor');
  if (uf) uf.checked = !!(m.rawValue && m.value !== m.rawValue);

  setMmMode(m.mode || meta.mode);
  renderMetricPresetChips(m.name);
  syncMetricModalSpecialBlocks();
  document.getElementById('metrics-modal').classList.add('open');
}

function closeMetricsModal() {
  editingMetricId = null;
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  document.getElementById('metrics-modal').classList.remove('open');
}

function saveMetricFromModal() {
  let name = document.getElementById('mm-name').value.trim();
  let unit = document.getElementById('mm-unit').value.trim();
  const goalRaw = document.getElementById('mm-goal').value.trim();
  const goal = goalRaw !== '' ? parseFloat(goalRaw) : '';
  const date = document.getElementById('mm-date').value || selectedDate || todayStr();
  let note = document.getElementById('mm-note').value.trim();

  if (!name) {
    showToast('Укажите показатель');
    return;
  }

  // Особая ветка для Артериального давления
  if (isBpMetricName(name)) {
    const sys = parseInt((document.getElementById('mm-bp-sys') || {}).value, 10);
    const dia = parseInt((document.getElementById('mm-bp-dia') || {}).value, 10);
    const pulse = parseInt((document.getElementById('mm-bp-pulse') || {}).value, 10) || 0;

    if (!sys || !dia || sys < 50 || sys > 260 || dia < 30 || dia > 180) {
      showToast('Укажите корректное верхнее и нижнее давление');
      return;
    }

    name = 'Давление';
    unit = 'мм рт. ст.';
    if (!state.metricConfigs || typeof state.metricConfigs !== 'object') state.metricConfigs = {};
    state.metricConfigs[name] = { unit, mode: 'point', goal: '' };
    selectedMetricName = name;

    if (editingMetricId !== null) {
      const item = state.metrics.find(x => x.id === editingMetricId);
      if (item) {
        item.name = name;
        item.value = sys;
        item.rawValue = sys;
        item.sys = sys;
        item.dia = dia;
        item.pulse = pulse;
        item.bpPeriod = mmBpPeriod;
        item.unit = unit;
        item.mode = 'point';
        item.date = date;
        item.note = note;
      }
      closeMetricsModal();
      haptic('success');
      saveAndRender();
      showToast('Замер давления обновлён');
      return;
    }

    state.metrics.unshift({
      id: Date.now() + Math.floor(Math.random() * 1000),
      date,
      name,
      value: sys,
      rawValue: sys,
      sys,
      dia,
      pulse,
      bpPeriod: mmBpPeriod,
      unit,
      mode: 'point',
      note,
      source: 'manual'
    });

    const ev = getBpEval(sys, dia);
    closeMetricsModal();
    haptic('success');
    saveAndRender();
    showToast(`Давление ${sys}/${dia} • ${ev.label}`);
    return;
  }

  const rawVal = parseFloat(document.getElementById('mm-val').value);
  if (isNaN(rawVal)) {
    showToast('Укажите значение');
    return;
  }

  let drinkLabel = '';
  let effectiveMode = mmMode;
  if (name.toLowerCase() === 'жидкости' || isDrinkName(name)) {
    drinkLabel = (name.toLowerCase() !== 'жидкости' && name.toLowerCase() !== 'вода') ? name : mmDrinkType;
    name = 'Жидкости';
    effectiveMode = 'daily_sum';
    if (!unit) unit = 'мл';
  }

  const useFactor = !!(document.getElementById('mm-use-factor') && document.getElementById('mm-use-factor').checked);
  const factorObj = DRINK_TYPES.find(d => d.name === drinkLabel) || { factor: mmHydrationFactor };
  const val = (name === 'Жидкости' && useFactor)
    ? Math.round(rawVal * (factorObj.factor || 1))
    : rawVal;

  if (name === 'Жидкости' && drinkLabel) {
    const prefix = useFactor && val !== rawVal ? `${drinkLabel} (${rawVal} мл)` : drinkLabel;
    if (!note) note = prefix;
    else if (!note.toLowerCase().includes(drinkLabel.toLowerCase())) note = prefix + ' • ' + note;
  }

  if (!state.metricConfigs || typeof state.metricConfigs !== 'object') state.metricConfigs = {};
  state.metricConfigs[name] = {
    unit,
    mode: effectiveMode,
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
      item.rawValue = rawVal;
      item.drinkType = drinkLabel;
      item.unit = unit;
      item.mode = effectiveMode;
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
    rawValue: rawVal,
    drinkType: drinkLabel,
    unit,
    mode: effectiveMode,
    note,
    source: 'manual'
  });

  closeMetricsModal();
  haptic('success');
  saveAndRender();
  showToast(name === 'Жидкости' ? `+${val} мл в Жидкости` : 'Данные сохранены — замер добавлен');
}

function addMetric() {
  let name = document.getElementById('met-name').value.trim();
  const val = parseFloat(document.getElementById('met-val').value);
  let unit = document.getElementById('met-unit').value.trim();
  if (!name || isNaN(val)) {
    showToast('Заполните показатель и значение');
    return;
  }
  let note = '';
  if (isDrinkName(name) && name.toLowerCase() !== 'жидкости') {
    note = name;
    name = 'Жидкости';
    if (!unit) unit = 'мл';
  }
  const meta = getMetricMeta(name);
  state.metrics.unshift({
    id: Date.now(),
    date: selectedDate,
    name,
    value: val,
    rawValue: val,
    unit: unit || meta.unit,
    mode: meta.mode,
    note,
    source: 'manual'
  });
  selectedMetricName = name;
  document.getElementById('met-val').value = '';
  closeModal();
  haptic('success');
  saveAndRender();
  showToast('Данные сохранены — замер добавлен');
}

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
        sys: e.sys || null,
        dia: e.dia || null,
        pulse: e.pulse || null,
        bpPeriod: e.bpPeriod || '',
        label: d.getDate() + '.' + String(d.getMonth() + 1).padStart(2, '0')
      };
    });
}

function renderMetricsSphere() {
  migrateLegacyWaterMetrics();
  const hasPro = typeof LifeMetricsPro !== 'undefined';
  const comp = calcBodyComposition();
  const hide = !!(state.settings && state.settings.hideNumbers);

  const bodyCard = document.getElementById('metrics-body-card');
  if (bodyCard) {
    const wTxt = comp.weight ? (hide ? '••• кг' : comp.weight + ' кг') : '—';
    const hTxt = comp.height ? (comp.height + ' см') : '—';
    const bmiTxt = comp.bmi ? (hide ? '•••' : comp.bmi) : '—';
    bodyCard.innerHTML = `
      <div class="home-sec-head bmi-clickable" style="margin-bottom:4px;cursor:pointer" onclick="openBmiInfoModal()">
        <div>
          <div class="item-title" style="font-size:15px">Индекс массы тела (ИМТ) <span class="bmi-info-hint">шкала и нормы ›</span></div>
          <div class="item-sub">Рост ${esc(hTxt)} • Вес ${esc(wTxt)} • Норма жидкостей ~${comp.liquidNormMl} мл</div>
        </div>
        ${comp.bmi ? `<span class="sleep-eval-badge ${comp.badgeCls}">${esc(comp.label)} (${esc(String(bmiTxt))})</span>` : `<button class="link-btn" onclick="event.stopPropagation(); openBmiInfoModal()">Справка</button>`}
      </div>
    `;
  }

  const proWrap = document.getElementById('metrics-pro-sections-wrap');
  if (proWrap) {
    proWrap.innerHTML = hasPro ? LifeMetricsPro.renderProSections(comp) : '';
  }

  const existingNames = Array.from(new Set((state.metrics || []).map(m => m.name).filter(Boolean)));
  const defaultNames = ['Вес', 'Жидкости', 'Давление', 'Талия', 'Шаги'];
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
      const goalVal = meta.name === 'Жидкости' && !meta.goal ? comp.liquidNormMl : parseFloat(meta.goal);

      let mainVal = '—';
      let subTxt = 'нет записей';
      let pct = 0;
      let barCol = 'var(--mint)';

      if (meta.isBp) {
        const last = series[series.length - 1];
        if (last && last.sys && last.dia) {
          const ev = getBpEval(last.sys, last.dia);
          mainVal = hide ? '•••/•••' : `${last.sys}/${last.dia}`;
          pct = 100;
          barCol = ev.cls === 'danger' ? 'var(--danger)' : (ev.cls === 'amber' ? 'var(--amber)' : (ev.cls === 'blue' ? 'var(--blue)' : 'var(--mint)'));
          subTxt = ev.label + (last.pulse ? ` • ♥ ${last.pulse}` : '');
        }
      } else if (meta.mode === 'daily_sum') {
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
              <b style="font-size:14px">${meta.isBp ? '❤️ ' : ''}${esc(meta.name)}</b>
              <span style="font-size:11px;color:var(--muted)">${esc(meta.unit)}</span>
            </div>
            <div class="mini-track" style="margin-bottom:10px"><div class="mini-fill" style="width:${pct}%;background:${barCol}"></div></div>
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

  const chartCard = document.getElementById('metrics-chart-card');
  if (chartCard) {
    const meta = getMetricMeta(selectedMetricName);
    const series = getMetricSeries(selectedMetricName);
    const slice = series.slice(-12);

    if (slice.length && meta.isBp) {
      const bpSlice = slice.filter(p => p.sys && p.dia);
      const sysVals = bpSlice.map(x => Number(x.sys));
      const diaVals = bpSlice.map(x => Number(x.dia));
      const minV = Math.min(...sysVals);
      const maxV = Math.max(...sysVals);
      const avgSys = Math.round(sysVals.reduce((a, b) => a + b, 0) / sysVals.length);
      const avgDia = Math.round(diaVals.reduce((a, b) => a + b, 0) / diaVals.length);
      const last = bpSlice[bpSlice.length - 1];
      const evLast = getBpEval(last.sys, last.dia);
      const span = maxV - minV;

      chartCard.innerHTML = `
        <div class="home-sec-head" style="margin-bottom:6px">
          <div>
            <div class="item-title" style="font-size:15px">Динамика: ❤️ Давление</div>
            <div class="item-sub">Последние ${bpSlice.length} замеров</div>
          </div>
          <button class="link-btn" onclick="openMetricsModal({ name: 'Давление' })">+ Записать</button>
        </div>

        <div class="bar-chart days-7" style="height:115px">
          ${bpSlice.map(pt => {
            const hPct = span > 0
              ? Math.max(20, Math.round(((pt.sys - minV) / span) * 76 + 20))
              : 65;
            const ev = getBpEval(pt.sys, pt.dia);
            const col = ev.cls === 'danger' ? 'var(--danger)' : (ev.cls === 'amber' ? 'var(--amber)' : (ev.cls === 'blue' ? 'var(--blue)' : 'var(--mint)'));
            return `
              <div class="bc-col">
                <span class="bc-lbl" style="font-size:8.5px">${hide ? '•' : (pt.sys + '/' + pt.dia)}</span>
                <div class="bc-bar-wrap"><div class="bc-bar has" style="height:${hPct}%;background:${col}"></div></div>
                <span class="bc-lbl">${esc(pt.label)}</span>
              </div>
            `;
          }).join('')}
        </div>

        <div class="fin-kpis" style="margin-top:10px">
          <div class="fk-box">
            <span>Последнее</span>
            <b>${hide ? '•••' : (last.sys + '/' + last.dia)}</b>
          </div>
          <div class="fk-box">
            <span>Среднее</span>
            <b>${hide ? '•••' : (avgSys + '/' + avgDia)}</b>
          </div>
          <div class="fk-box">
            <span>Оценка</span>
            <b>${esc(evLast.label)}</b>
          </div>
        </div>
      `;
    } else if (slice.length) {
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

  const mEl = document.getElementById('met-list');
  if (mEl) {
    const filtered = (state.metrics || []).filter(m => String(m.name || '').toLowerCase() === selectedMetricName.toLowerCase());
    mEl.innerHTML = `
      <div class="home-sec-head" style="margin-bottom:6px">
        <div class="item-title" style="font-size:15px">История: ${esc(selectedMetricName)}</div>
        <span class="item-sub">${filtered.length} зап.</span>
      </div>
      ${filtered.length ? filtered.map(m => {
        const isBp = isBpMetricName(m.name) && m.sys && m.dia;
        if (isBp) {
          const ev = getBpEval(m.sys, m.dia);
          const perTxt = BP_PERIOD_LABELS[m.bpPeriod] || '';
          const subParts = [prettyDate(m.date)];
          if (perTxt) subParts.push(perTxt);
          if (m.pulse) subParts.push('♥ ' + m.pulse + ' уд/мин');
          if (m.note) subParts.push(m.note);
          return `
            <div class="item">
              <div class="item-main" style="cursor:pointer" onclick="openEditMetricModal(${m.id})">
                <div class="item-title">
                  ❤️ <b>${hide ? '•••/•••' : (m.sys + '/' + m.dia)}</b>
                  <span class="sleep-eval-badge sm ${ev.cls}" style="margin-left:6px">${esc(ev.label)}</span>
                </div>
                <div class="item-sub">${esc(subParts.join(' • '))}</div>
              </div>
              <button class="del" onclick="delItem('metrics', ${m.id})">×</button>
            </div>
          `;
        }
        return `
          <div class="item">
            <div class="item-main" style="cursor:pointer" onclick="openEditMetricModal(${m.id})">
              <div class="item-title">${esc(m.name)}: <b>${hide ? '•••' : m.value + ' ' + esc(m.unit)}</b></div>
              <div class="item-sub">${esc(prettyDate(m.date))}${m.note ? ' • ' + esc(m.note) : ''}</div>
            </div>
            <button class="del" onclick="delItem('metrics', ${m.id})">×</button>
          </div>
        `;
      }).join('') : `<div class="empty">Записей по «${esc(selectedMetricName)}» пока нет</div>`}
    `;
  }
}
