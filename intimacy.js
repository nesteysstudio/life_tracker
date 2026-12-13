let intEditingId = null;
let intMode = 'partner'; // 'partner' | 'solo'
let intProtection = 'condom';
let intOrgasm = true;
let intRating = 5;
let intPlace = 'Дома';
let intTags = [];

const INT_PROTECTIONS = [
  { id: 'condom',  label: 'Презерватив' },
  { id: 'pill',    label: 'Таблетки / ВМС' },
  { id: 'pullout', label: 'Прерванный' },
  { id: 'none',    label: 'Без защиты' },
  { id: 'na',      label: 'Не требуется' }
];

const INT_PLACES = ['Дома', 'В душе', 'Отель', 'Авто', 'Природа', 'Другое'];

const INT_TAGS = [
  'Нежно', 'Страстно', 'Спонтанно', 'Долго', 'Быстро',
  'Утром', 'Ночью', 'Игрушки', 'Ролевые', 'Романтика'
];

function updateFloatingIntimacyBtn() {
  const wrap = document.getElementById('fab-intimacy-wrap');
  if (!wrap) return;
  wrap.classList.toggle('visible', currentTab === 'spheres' && activeSphere === 'intimacy');
}

function getIntimacyStats() {
  const list = Array.isArray(state.intimacy) ? state.intimacy : [];
  const today = todayStr();
  const monthKey = today.slice(0, 7);
  const yearKey = today.slice(0, 4);

  const mList = list.filter(x => (x.date || '').startsWith(monthKey));
  const yList = list.filter(x => (x.date || '').startsWith(yearKey));

  let daysSince = null;
  if (list.length) {
    const sorted = list.slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    daysSince = Math.max(0, Math.round((parseDateKey(today) - parseDateKey(sorted[0].date)) / 86400000));
  }

  const avgRating = list.length
    ? (list.reduce((a, x) => a + Number(x.rating || 5), 0) / list.length).toFixed(1)
    : '—';

  const durItems = list.filter(x => Number(x.duration || 0) > 0);
  const avgDur = durItems.length
    ? Math.round(durItems.reduce((a, x) => a + Number(x.duration || 0), 0) / durItems.length)
    : 0;

  const partnerItems = list.filter(x => x.mode !== 'solo');
  const protectedCount = partnerItems.filter(x => x.protection === 'condom' || x.protection === 'pill').length;
  const protectedPct = partnerItems.length ? Math.round((protectedCount / partnerItems.length) * 100) : 0;

  return {
    total: list.length,
    monthCount: mList.length,
    yearCount: yList.length,
    daysSince,
    avgRating,
    avgDur,
    partnerCount: partnerItems.length,
    soloCount: list.length - partnerItems.length,
    protectedPct
  };
}

function setIntMode(mode) {
  intMode = mode === 'solo' ? 'solo' : 'partner';
  document.getElementById('int-m-partner').classList.toggle('active', intMode === 'partner');
  document.getElementById('int-m-solo').classList.toggle('active', intMode === 'solo');
  document.getElementById('int-partner-wrap').style.display = intMode === 'partner' ? 'block' : 'none';
  document.getElementById('int-prot-wrap').style.display = intMode === 'partner' ? 'block' : 'none';
  if (intMode === 'solo') intProtection = 'na';
  else if (intProtection === 'na') intProtection = 'condom';
  renderIntProtPicker();
}

function setIntProt(id) {
  intProtection = id;
  renderIntProtPicker();
}

function renderIntProtPicker() {
  const box = document.getElementById('int-prot-picker');
  if (!box) return;
  box.innerHTML = INT_PROTECTIONS.map(p => {
    const on = intProtection === p.id;
    return `<button type="button" class="tag-pick ${on ? 'active' : ''}" style="${on ? 'background:var(--purple-glow);border-color:var(--purple);color:var(--purple)' : ''}" onclick="setIntProt('${p.id}')">${esc(p.label)}</button>`;
  }).join('');
}

function setIntOrgasm(val) {
  intOrgasm = !!val;
  document.getElementById('int-org-yes').classList.toggle('active', intOrgasm);
  document.getElementById('int-org-no').classList.toggle('active', !intOrgasm);
}

function setIntRating(r) {
  intRating = r;
  for (let i = 1; i <= 5; i++) {
    const b = document.getElementById('int-r-' + i);
    if (b) b.classList.toggle('active', i === r);
  }
}

function setIntPlace(p) {
  intPlace = p;
  renderIntPlacePicker();
}

function renderIntPlacePicker() {
  const box = document.getElementById('int-place-picker');
  if (!box) return;
  box.innerHTML = INT_PLACES.map(p => {
    const on = intPlace === p;
    return `<button type="button" class="tag-pick ${on ? 'active' : ''}" style="${on ? 'background:var(--blue-glow);border-color:var(--blue);color:var(--blue)' : ''}" onclick="setIntPlace('${esc(p)}')">${esc(p)}</button>`;
  }).join('');
}

function toggleIntTag(t) {
  const idx = intTags.indexOf(t);
  if (idx >= 0) intTags.splice(idx, 1);
  else intTags.push(t);
  haptic('light');
  renderIntTagsPicker();
}

function renderIntTagsPicker() {
  const box = document.getElementById('int-tags-picker');
  if (!box) return;
  box.innerHTML = INT_TAGS.map(t => {
    const on = intTags.includes(t);
    return `<button type="button" class="tag-pick ${on ? 'active' : ''}" style="${on ? 'background:var(--mint-glow);border-color:var(--mint);color:var(--mint)' : ''}" onclick="toggleIntTag('${esc(t)}')">${esc(t)}</button>`;
  }).join('');
}

function setIntDurQuick(mins) {
  document.getElementById('int-duration').value = mins;
}

function renderIntPartnerChips() {
  const box = document.getElementById('int-partner-chips');
  if (!box) return;
  const names = Array.from(new Set(
    (state.intimacy || []).map(x => String(x.partner || '').trim()).filter(Boolean)
  )).slice(0, 6);
  box.innerHTML = names.map(n =>
    `<button type="button" class="qdate-btn" onclick="document.getElementById('int-partner').value='${esc(n)}'">${esc(n)}</button>`
  ).join('');
}

function openIntimacyModal(opts) {
  const o = opts || {};
  intEditingId = o.editId || null;
  const existing = intEditingId ? (state.intimacy || []).find(x => x.id === intEditingId) : null;

  const titleEl = document.getElementById('int-modal-title');
  const delBtn = document.getElementById('int-delete-btn');

  if (existing) {
    if (titleEl) titleEl.textContent = 'Редактировать запись';
    if (delBtn) delBtn.style.display = 'block';
    document.getElementById('int-date').value = existing.date || todayStr();
    document.getElementById('int-time').value = existing.time || nowTimeStr();
    document.getElementById('int-partner').value = existing.partner || '';
    document.getElementById('int-duration').value = existing.duration || 20;
    document.getElementById('int-note').value = existing.note || '';
    intProtection = existing.protection || 'condom';
    intPlace = existing.place || 'Дома';
    intTags = Array.isArray(existing.tags) ? existing.tags.slice() : [];
    setIntMode(existing.mode || 'partner');
    setIntOrgasm(existing.orgasm !== false);
    setIntRating(existing.rating || 5);
  } else {
    if (titleEl) titleEl.textContent = 'Новая запись';
    if (delBtn) delBtn.style.display = 'none';
    document.getElementById('int-date').value = o.date || selectedDate || todayStr();
    document.getElementById('int-time').value = nowTimeStr();
    document.getElementById('int-partner').value = '';
    document.getElementById('int-duration').value = '20';
    document.getElementById('int-note').value = '';
    intProtection = 'condom';
    intPlace = 'Дома';
    intTags = [];
    setIntMode('partner');
    setIntOrgasm(true);
    setIntRating(5);
  }

  renderIntPartnerChips();
  renderIntProtPicker();
  renderIntPlacePicker();
  renderIntTagsPicker();
  document.getElementById('intimacy-modal').classList.add('open');
}

function closeIntimacyModal() {
  intEditingId = null;
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  document.getElementById('intimacy-modal').classList.remove('open');
}

function saveIntimacyFromModal() {
  const date = document.getElementById('int-date').value || todayStr();
  const time = document.getElementById('int-time').value || nowTimeStr();
  const partner = intMode === 'partner' ? document.getElementById('int-partner').value.trim() : '';
  const duration = Math.max(0, parseInt(document.getElementById('int-duration').value, 10) || 0);
  const note = document.getElementById('int-note').value.trim();

  if (!Array.isArray(state.intimacy)) state.intimacy = [];

  const rec = {
    id: intEditingId || (Date.now() + Math.floor(Math.random() * 1000)),
    date,
    time,
    mode: intMode,
    partner,
    protection: intMode === 'partner' ? intProtection : 'na',
    orgasm: intOrgasm,
    duration,
    rating: intRating,
    place: intPlace,
    tags: intTags.slice(),
    note
  };

  if (intEditingId) {
    const idx = state.intimacy.findIndex(x => x.id === intEditingId);
    if (idx >= 0) state.intimacy[idx] = rec;
    showToast('Запись обновлена');
  } else {
    state.intimacy.unshift(rec);
    showToast('Запись сохранена');
  }

  closeIntimacyModal();
  haptic('success');
  saveAndRender();
}

function deleteIntimacyFromModal() {
  if (!intEditingId) return;
  const id = intEditingId;
  closeIntimacyModal();
  delItem('intimacy', id);
}

function renderIntimacySphere() {
  const list = Array.isArray(state.intimacy) ? state.intimacy : [];
  const st = getIntimacyStats();

  // 1. Герой-карточка
  const heroEl = document.getElementById('int-hero-card');
  if (heroEl) {
    const sinceTxt = st.daysSince === null
      ? 'Пока нет записей'
      : (st.daysSince === 0 ? 'Последний раз: сегодня' : (`Прошло ${st.daysSince} дн. с последнего раза`));
    heroEl.innerHTML = `
      <div class="fin-hero-top">
        <div>
          <div class="item-sub">За текущий месяц</div>
          <div class="fin-flow-val" style="color:var(--purple)">${st.monthCount} <span style="font-size:15px;font-weight:600;color:var(--muted)">раз</span></div>
          <div class="item-sub" style="margin-top:2px">${esc(sinceTxt)}</div>
        </div>
      </div>
      <div class="fin-kpis">
        <div class="fk-box"><span>За год</span><b>${st.yearCount}</b></div>
        <div class="fk-box"><span>Ср. оценка</span><b style="color:var(--amber)">★ ${st.avgRating}</b></div>
        <div class="fk-box"><span>Ср. время</span><b>${st.avgDur ? (st.avgDur + ' мин') : '—'}</b></div>
      </div>
    `;
  }

  // PRO-блоки (тренды 30/90/всё, лучшие сценарии 5★, защита/партнёры и CSV)
  const proWrap = document.getElementById('int-pro-sections-wrap');
  if (proWrap) {
    proWrap.innerHTML = typeof LifeIntimacyPro !== 'undefined' ? LifeIntimacyPro.renderProSections() : '';
  }

  // 2. Статистика и график за 6 месяцев
  const chartEl = document.getElementById('int-stats-card');
  if (chartEl) {
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mk = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      const cnt = list.filter(x => (x.date || '').startsWith(mk)).length;
      months.push({ lbl: MONTHS_NOM[d.getMonth()].slice(0, 3), cnt });
    }
    const maxCnt = Math.max(1, ...months.map(m => m.cnt));

    chartEl.innerHTML = `
      <div class="home-sec-head" style="margin-bottom:6px">
        <div class="item-title" style="font-size:15px">Активность за 6 месяцев</div>
        <span class="item-sub">Защита: <b>${st.protectedPct}%</b></span>
      </div>
      <div class="bar-chart days-7" style="height:96px">
        ${months.map(m => {
          const h = m.cnt > 0 ? Math.max(14, Math.round((m.cnt / maxCnt) * 100)) : 5;
          return `<div class="bc-col">
            <div class="bc-bar-wrap"><div class="bc-bar" style="height:${h}%;background:${m.cnt > 0 ? 'var(--purple)' : 'var(--track)'}"></div></div>
            <span class="bc-lbl">${esc(m.lbl)}</span>
          </div>`;
        }).join('')}
      </div>
      <div class="chart-foot">
        <div>С партнёром: <b style="color:var(--purple)">${st.partnerCount}</b></div>
        <div>Соло: <b style="color:var(--blue)">${st.soloCount}</b></div>
      </div>
    `;
  }

  // 3. Журнал записей
  const listEl = document.getElementById('int-list');
  if (listEl) {
    const sorted = list.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.id - a.id));
    listEl.innerHTML = `
      <div class="home-sec-head" style="margin-bottom:6px">
        <div class="item-title" style="font-size:15px">История</div>
        <span class="item-sub">${sorted.length} шт.</span>
      </div>
      ${sorted.length ? sorted.slice(0, 30).map(item => {
        const protObj = INT_PROTECTIONS.find(p => p.id === item.protection);
        const modeTxt = item.mode === 'solo' ? 'Соло' : (item.partner ? ('С ' + item.partner) : 'С партнёром');
        const tagsHtml = (item.tags || []).length
          ? `<div class="task-tags-row" style="margin-top:5px">${item.tags.map(t => `<span class="badge" style="color:var(--purple);margin-right:0">${esc(t)}</span>`).join('')}</div>`
          : '';
        return `
          <div class="item" style="cursor:pointer" onclick="openIntimacyModal({ editId: ${item.id} })">
            <div class="item-main">
              <div class="item-title" style="font-size:14px">
                ${esc(modeTxt)} • ★ ${item.rating || 5}
                <span class="item-sub" style="margin-left:4px">${esc(prettyDate(item.date))}${item.time ? ' ' + esc(item.time) : ''}</span>
              </div>
              <div class="item-sub">
                ${item.duration ? (item.duration + ' мин • ') : ''}${esc(item.place || 'Дома')}${item.mode !== 'solo' && protObj ? (' • ' + esc(protObj.label)) : ''}${item.orgasm ? ' • ✓' : ''}
              </div>
              ${item.note ? `<div class="item-sub" style="color:var(--text-soft);margin-top:3px">${esc(item.note)}</div>` : ''}
              ${tagsHtml}
            </div>
            <span class="sphere-arr">›</span>
          </div>
        `;
      }).join('') : '<div class="empty">Записей пока нет.</div>'}
    `;
  }
}
