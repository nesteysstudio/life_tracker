const SPHERE_ICONS = {
  finance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>',
  auto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9L18 10l-2-4H8L6 10l-2.5 1.1C2.7 11.3 2 12.1 2 13v3c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/></svg>',
  sleep: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
  metrics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>',
  nutrition: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>',
  sport: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5h11"/><path d="M6.5 17.5h11"/><path d="M4 9v6"/><path d="M20 9v6"/><path d="M2 10.5v3"/><path d="M22 10.5v3"/></svg>',
  mood: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>',
  health: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 2a2 2 0 0 0-2 2v5H4a2 2 0 0 0-2 2v2c0 1.1.9 2 2 2h5v5c0 1.1.9 2 2 2h2a2 2 0 0 0 2-2v-5h5a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2h-5V4a2 2 0 0 0-2-2h-2z"/></svg>',
  antihabits: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  cycle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',
  intimacy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>'
};

let calExpanded = false;
let calViewYear = new Date().getFullYear();
let calViewMonth = new Date().getMonth();
let calStripInitialScrolled = false;
let noteEditingId = null;

function getDaySleepHours(dateKey) {
  const list = (state.sleep || []).filter(s => s.date === dateKey);
  if (!list.length) return 0;
  return Number(list.reduce((a, s) => a + Number(s.hours || 0), 0).toFixed(1));
}

function getThemePreset(themeId) {
  if (typeof LifeThemes !== 'undefined') return LifeThemes.getById(themeId);
  return THEME_PRESETS.find(p => p.id === themeId) || THEME_PRESETS[0];
}

function applyTheme(theme) {
  const preset = getThemePreset(theme);
  document.documentElement.setAttribute('data-theme', preset.id);
  if (typeof LifeThemes !== 'undefined') {
    LifeThemes.applyAccent(state.settings && state.settings.accentColor);
    LifeThemes.syncFestiveDecor(preset.id);
  }
  renderThemePicker();
  if (tg) {
    const hex = preset.colors[0] || (preset.mode === 'light' ? '#f2f4f8' : '#0c0e14');
    try { tg.setHeaderColor(hex); tg.setBackgroundColor(hex); } catch (e) {}
  }
}

function setTheme(theme) {
  if (typeof LifeThemes !== 'undefined') return LifeThemes.selectTheme(theme);
  const preset = getThemePreset(theme);
  state.settings.theme = preset.id;
  applyTheme(preset.id);
  haptic('light');
  saveAndRender();
  showToast(`Тема «${preset.name}» выбрана`);
}

function renderThemePicker() {
  if (typeof LifeThemes !== 'undefined') {
    LifeThemes.renderPicker();
    return;
  }
  const box = document.getElementById('theme-presets-list');
  if (!box) return;
  const curId = (state.settings && state.settings.theme) || 'dark';
  box.innerHTML = THEME_PRESETS.map(p => {
    const active = p.id === curId;
    const modeLbl = p.mode === 'light' ? 'Светлая' : 'Тёмная';
    return `
      <button type="button" class="theme-card ${active ? 'active' : ''}" onclick="setTheme('${p.id}')">
        <div class="theme-card-top">
          <div>
            <div class="theme-card-name">${esc(p.name)} <span class="theme-mode-pill">${modeLbl}</span></div>
            <div class="item-sub" style="margin-top:2px">${esc(p.desc)}</div>
          </div>
          <span class="theme-check">${active ? '✓' : ''}</span>
        </div>
        <div class="theme-swatches">
          ${p.colors.map(c => `<i style="background:${c}"></i>`).join('')}
        </div>
      </button>
    `;
  }).join('');
}

function openSettingsSub(subId) {
  activeSettingsSub = subId || null;
  const hub = document.getElementById('settings-hub');
  if (hub) hub.style.display = activeSettingsSub ? 'none' : 'block';

  document.querySelectorAll('.settings-sub').forEach(el => { el.style.display = 'none'; });

  if (!activeSettingsSub) {
    renderSettingsSummary();
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }

  const target = document.getElementById('settings-sub-' + activeSettingsSub);
  if (target) target.style.display = 'block';
  if (activeSettingsSub === 'appearance') renderThemePicker();
  if (activeSettingsSub === 'modules') renderSettingsModules();
  if (activeSettingsSub === 'security') fillSecuritySub();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function renderSettingsSummary() {
  const premSub = document.getElementById('set-sum-premium');
  const premBadge = document.getElementById('set-prem-badge');
  if (typeof LifePremium !== 'undefined') {
    const active = LifePremium.isActive();
    if (premSub) premSub.textContent = LifePremium.getStatusText();
    if (premBadge) {
      premBadge.textContent = active ? 'PRO' : '3 ДНЯ';
      premBadge.classList.toggle('active', active);
    }
  }

  const tSub = document.getElementById('set-sum-appearance');
  if (tSub) {
    if (typeof LifeThemes !== 'undefined' && typeof LifeThemes.getSummaryText === 'function') {
      tSub.textContent = LifeThemes.getSummaryText();
    } else {
      const curTheme = getThemePreset(state.settings.theme);
      const snowTxt = (state.settings.snow !== false) ? 'снег вкл.' : 'снег выкл.';
      tSub.textContent = `${curTheme.name} • ${snowTxt}`;
    }
  }

  const visibleMods = MODULES_CATALOG.filter(m => isModuleAvailable(m));
  const enabledCount = visibleMods.filter(m => isModuleEnabled(m.id)).length;
  const mSub = document.getElementById('set-sum-modules');
  if (mSub) mSub.textContent = `Включено ${enabledCount} из ${visibleMods.length}`;

  const sSub = document.getElementById('set-sum-security');
  if (sSub) {
    const parts = [];
    parts.push(state.settings.pinEnabled ? 'PIN включён' : 'PIN выкл.');
    if (state.settings.pinEnabled && state.settings.bioEnabled) parts.push('Биометрия');
    if (state.settings.hideNumbers) parts.push('Скрытие сумм');
    if (state.settings.adultMode) parts.push('18+');
    sSub.textContent = parts.join(' • ');
  }

  const aSub = document.getElementById('set-sum-about');
  if (aSub) aSub.textContent = `v${APP_VERSION} • @${DEV_USERNAME}`;
}

function fillSecuritySub() {
  const swPin = document.getElementById('sw-pin');
  if (swPin) swPin.classList.toggle('on', !!state.settings.pinEnabled);

  const bioRow = document.getElementById('bio-setting-row');
  if (bioRow) bioRow.style.display = state.settings.pinEnabled ? 'flex' : 'none';
  const swBio = document.getElementById('sw-bio');
  if (swBio) swBio.classList.toggle('on', !!state.settings.bioEnabled);

  const swPriv = document.getElementById('sw-privacy');
  if (swPriv) swPriv.classList.toggle('on', !!state.settings.hideNumbers);

  const swAdult = document.getElementById('sw-adult');
  if (swAdult) swAdult.classList.toggle('on', !!state.settings.adultMode);
}

function toggleModule(id) {
  if (!state.settings.enabledModules) state.settings.enabledModules = Object.assign({}, DEFAULT_MODULES);
  const nextVal = !isModuleEnabled(id);
  state.settings.enabledModules[id] = nextVal;
  haptic('light');
  saveAndRender();
  renderSettingsModules();
  renderSettingsSummary();
  const mod = MODULES_CATALOG.find(m => m.id === id);
  showToast((mod ? mod.title : 'Модуль') + (nextVal ? ': включён' : ': скрыт'));
}

function togglePrivacy() {
  state.settings.hideNumbers = !state.settings.hideNumbers;
  const sw = document.getElementById('sw-privacy');
  if (sw) sw.classList.toggle('on', state.settings.hideNumbers);
  saveAndRender();
  renderSettingsSummary();
  showToast(state.settings.hideNumbers ? 'Суммы скрыты' : 'Суммы показаны');
}

function toggleAdultMode() {
  if (state.settings.adultMode) {
    state.settings.adultMode = false;
    if (activeSphere === 'intimacy') activeSphere = null;
    haptic('light');
    saveAndRender();
    fillSecuritySub();
    renderSettingsSummary();
    showToast('Режим 18+ выключен');
    return;
  }

  const age = parseInt(state.settings.age, 10);
  if (age && age < 18) {
    alert('Данный функционал доступен только людям, достигшим 18-летнего возраста.');
    return;
  }

  if (!confirm('Данный функционал доступен только людям, достигшим 18-летнего возраста. Подтвердить?')) {
    return;
  }

  state.settings.adultMode = true;
  haptic('success');
  saveAndRender();
  fillSecuritySub();
  renderSettingsSummary();
  showToast('Режим 18+ включён');
}

function selectDate(key) {
  selectedDate = key;
  const d = parseDateKey(key);
  calViewYear = d.getFullYear();
  calViewMonth = d.getMonth();
  haptic('light');
  render();
}

function toggleFullCalendar() {
  calExpanded = !calExpanded;
  const d = parseDateKey(selectedDate);
  calViewYear = d.getFullYear();
  calViewMonth = d.getMonth();
  haptic('light');
  renderFullCalendar();
}

function shiftCalMonth(delta) {
  calViewMonth += delta;
  if (calViewMonth < 0) { calViewMonth = 11; calViewYear -= 1; }
  else if (calViewMonth > 11) { calViewMonth = 0; calViewYear += 1; }
  renderFullCalendar();
}

function renderFullCalendar() {
  const wrap = document.getElementById('full-cal-wrap');
  const btn = document.getElementById('btn-toggle-cal');
  if (btn) btn.classList.toggle('active', calExpanded);
  if (!wrap) return;

  if (!calExpanded) {
    wrap.style.display = 'none';
    return;
  }
  wrap.style.display = 'block';

  const firstDay = new Date(calViewYear, calViewMonth, 1);
  const daysInMonth = new Date(calViewYear, calViewMonth + 1, 0).getDate();
  const startOffset = (firstDay.getDay() + 6) % 7;
  const today = todayStr();

  let cells = '';
  for (let i = 0; i < startOffset; i++) {
    cells += '<div class="fcal-cell empty-cell"></div>';
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const key = formatDateKey(new Date(calViewYear, calViewMonth, day));
    const ahStatus = (isModuleEnabled('antihabits') && typeof getDayAntihabitStatus === 'function')
      ? getDayAntihabitStatus(key)
      : null;
    const statusCls = ahStatus === 'clean' ? 'ah-clean' : (ahStatus === 'relapse' ? 'ah-relapse' : '');
    const isPer = isModuleEnabled('cycle') && typeof isPeriodDay === 'function' && isPeriodDay(key);
    const isSel = key === selectedDate;
    const isToday = key === today;
    const hasTasks = (state.tasks || []).some(t => t.date === key);
    const hasNotes = (state.notes || []).some(n => n.date === key);

    cells += `
      <button type="button" class="fcal-cell ${statusCls} ${isPer ? 'cyc-mark' : ''} ${isSel ? 'active' : ''} ${isToday ? 'is-today' : ''}" onclick="selectDate('${key}')">
        <span>${day}</span>
        <span class="fcal-dots">
          ${hasTasks ? '<i style="background:var(--mint)"></i>' : ''}
          ${hasNotes ? '<i style="background:var(--blue)"></i>' : ''}
          ${isPer ? '<i style="background:#f43f5e"></i>' : ''}
        </span>
      </button>
    `;
  }

  wrap.innerHTML = `
    <div class="fcal-head">
      <button type="button" class="qdate-btn" onclick="shiftCalMonth(-1)">‹</button>
      <div class="item-title" style="font-size:15px">${esc(MONTHS_NOM[calViewMonth])} ${calViewYear}</div>
      <button type="button" class="qdate-btn" onclick="shiftCalMonth(1)">›</button>
    </div>
    <div class="fcal-wds">
      <span>ПН</span><span>ВТ</span><span>СР</span><span>ЧТ</span><span>ПТ</span><span>СБ</span><span>ВС</span>
    </div>
    <div class="fcal-grid">${cells}</div>
  `;
}

function openNoteModal(opts) {
  const o = opts || {};
  noteEditingId = o.editId || null;
  const existing = noteEditingId ? (state.notes || []).find(n => n.id === noteEditingId) : null;

  const titleEl = document.getElementById('nm-note-title');
  const delBtn = document.getElementById('note-delete-btn');
  if (existing) {
    if (titleEl) titleEl.textContent = 'Редактировать заметку';
    if (delBtn) delBtn.style.display = 'block';
    document.getElementById('note-text').value = existing.text || '';
    document.getElementById('note-date').value = existing.date || selectedDate || todayStr();
  } else {
    if (titleEl) titleEl.textContent = 'Новая заметка';
    if (delBtn) delBtn.style.display = 'none';
    document.getElementById('note-text').value = '';
    document.getElementById('note-date').value = o.date || selectedDate || todayStr();
  }
  document.getElementById('note-modal').classList.add('open');
}

function closeNoteModal() {
  noteEditingId = null;
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  document.getElementById('note-modal').classList.remove('open');
}

function saveNoteFromModal() {
  const text = document.getElementById('note-text').value.trim();
  const date = document.getElementById('note-date').value || selectedDate || todayStr();
  if (!text) return showToast('Напишите текст заметки');

  if (!Array.isArray(state.notes)) state.notes = [];
  if (noteEditingId) {
    const idx = state.notes.findIndex(n => n.id === noteEditingId);
    if (idx >= 0) state.notes[idx] = Object.assign({}, state.notes[idx], { text, date });
    showToast('Заметка обновлена');
  } else {
    state.notes.unshift({
      id: Date.now() + Math.floor(Math.random() * 1000),
      date,
      time: nowTimeStr(),
      text
    });
    showToast('Заметка сохранена');
  }

  closeNoteModal();
  haptic('success');
  saveAndRender();
}

function deleteNoteFromModal() {
  if (!noteEditingId) return;
  const id = noteEditingId;
  closeNoteModal();
  delItem('notes', id);
}

function syncFloatingActionButtons() {
  if (typeof updateFloatingTaskBtn === 'function') updateFloatingTaskBtn();
  if (typeof updateFloatingFinBtn === 'function') updateFloatingFinBtn();
  if (typeof updateFloatingAutoBtn === 'function') updateFloatingAutoBtn();
  if (typeof updateFloatingSleepBtn === 'function') updateFloatingSleepBtn();
  if (typeof updateFloatingMetricsBtn === 'function') updateFloatingMetricsBtn();
  if (typeof updateFloatingNutritionBtn === 'function') updateFloatingNutritionBtn();
  if (typeof updateFloatingSportBtn === 'function') updateFloatingSportBtn();
  if (typeof updateFloatingMoodBtn === 'function') updateFloatingMoodBtn();
  if (typeof updateFloatingHealthBtn === 'function') updateFloatingHealthBtn();
  if (typeof updateFloatingAntihabitsBtn === 'function') updateFloatingAntihabitsBtn();
  if (typeof updateFloatingIntimacyBtn === 'function') updateFloatingIntimacyBtn();
}

function openSphere(sphereId) {
  activeSphere = sphereId || null;
  const hub = document.getElementById('spheres-hub');
  if (hub) hub.style.display = activeSphere ? 'none' : 'block';

  document.querySelectorAll('.sphere-sub').forEach(el => { el.style.display = 'none'; });

  if (!activeSphere) {
    renderSpheresHub();
    syncFloatingActionButtons();
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }

  const readyIds = ['finance', 'auto', 'sleep', 'metrics', 'nutrition', 'sport', 'mood', 'health', 'antihabits', 'cycle', 'intimacy'];
  if (readyIds.includes(activeSphere)) {
    const subEl = document.getElementById('sphere-sub-' + activeSphere);
    if (subEl) subEl.style.display = 'block';
    if (activeSphere === 'finance' && typeof renderFinanceList === 'function') renderFinanceList();
    if (activeSphere === 'auto' && typeof renderAutoSphere === 'function') renderAutoSphere();
    if (activeSphere === 'sleep' && typeof renderSleepSphere === 'function') renderSleepSphere();
    if (activeSphere === 'metrics' && typeof renderMetricsSphere === 'function') renderMetricsSphere();
    if (activeSphere === 'nutrition' && typeof renderNutritionSphere === 'function') renderNutritionSphere();
    if (activeSphere === 'sport' && typeof renderSportSphere === 'function') renderSportSphere();
    if (activeSphere === 'mood' && typeof renderMoodSphere === 'function') renderMoodSphere();
    if (activeSphere === 'health' && typeof renderHealthSphere === 'function') renderHealthSphere();
    if (activeSphere === 'antihabits' && typeof renderAntihabitsSphere === 'function') renderAntihabitsSphere();
    if (activeSphere === 'cycle' && typeof renderCycleSphere === 'function') renderCycleSphere();
    if (activeSphere === 'intimacy' && typeof renderIntimacySphere === 'function') renderIntimacySphere();
  }
  syncFloatingActionButtons();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function switchTab(tab, sub) {
  currentTab = tab;
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  const target = document.getElementById('view-' + tab);
  if (target) target.classList.add('active');
  const navBtn = document.querySelector('.nav-btn[data-tab="' + tab + '"]');
  if (navBtn) navBtn.classList.add('active');

  if (tab === 'tasks' && sub) setTasksMode(sub);
  if (tab === 'spheres') openSphere(sub || null);
  if (tab === 'settings') {
    fillSettingsForm();
    openSettingsSub(sub || null);
  }

  syncFloatingActionButtons();
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function setAnalysisPeriod(days) {
  analysisPeriod = days;
  const b7 = document.getElementById('an-p7');
  const b30 = document.getElementById('an-p30');
  if (b7) b7.classList.toggle('active', days === 7);
  if (b30) b30.classList.toggle('active', days === 30);
  if (typeof renderAnalysis === 'function') renderAnalysis();
}

function openQuickModal(type) {
  if (type === 'task') return openTaskModal({ date: selectedDate });
  if (type === 'finance') return openFinanceModal({ date: selectedDate });
  if (type === 'sleep' && typeof openSleepModal === 'function') return openSleepModal(selectedDate);
  if (type === 'metric' && typeof openMetricsModal === 'function') return openMetricsModal({ date: selectedDate });
  if (type === 'nutrition' && typeof openNutritionModal === 'function') return openNutritionModal({ date: selectedDate });
  if (type === 'sport' && typeof openSportModal === 'function') return openSportModal({ date: selectedDate });
  if (type === 'mood' && typeof openMoodModal === 'function') return openMoodModal({ date: selectedDate });
  if (type === 'health' && typeof openHealthModal === 'function') return openHealthModal({ date: selectedDate });
  if (type === 'antihabits' && typeof openAntihabitModal === 'function') return openAntihabitModal();
  if (type === 'intimacy' && typeof openIntimacyModal === 'function') return openIntimacyModal({ date: selectedDate });
  setFormType('metric');
  const lbl = document.getElementById('modal-date-lbl');
  if (lbl) lbl.textContent = 'Дата: ' + prettyDate(selectedDate);
  document.getElementById('quick-modal').classList.add('open');
}

function closeModal() {
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  const qm = document.getElementById('quick-modal');
  if (qm) qm.classList.remove('open');
}

function setFormType(type) {
  const f = document.getElementById('form-metric');
  if (f) f.style.display = 'block';
}

function renderSettingsModules() {
  const box = document.getElementById('settings-modules-list');
  if (!box) return;
  const visibleMods = MODULES_CATALOG.filter(m => isModuleAvailable(m));
  box.innerHTML = visibleMods.map(mod => {
    const on = isModuleEnabled(mod.id);
    return `
      <div class="toggle-row" style="padding:10px 0;border-bottom:1px solid var(--border)">
        <div style="padding-right:10px">
          <div class="item-title" style="font-size:14px">${esc(mod.title)}</div>
          <div class="item-sub">${esc(mod.subtitle)}</div>
        </div>
        <button class="switch ${on ? 'on' : ''}" onclick="toggleModule('${mod.id}')"></button>
      </div>
    `;
  }).join('');
}

function fillSettingsForm() {
  document.getElementById('set-name').value = state.settings.name || '';
  document.getElementById('set-gender').value = state.settings.gender || '';
  document.getElementById('set-age').value = state.settings.age || '';
  document.getElementById('set-height').value = state.settings.height || '';
  document.getElementById('set-weight').value = state.settings.weight || '';

  const swSnow = document.getElementById('sw-snow');
  if (swSnow) swSnow.classList.toggle('on', state.settings.snow !== false);

  const norm = getHealthySleepNorm(state.settings.age);
  const hintEl = document.getElementById('settings-sleep-hint');
  if (hintEl) hintEl.textContent = 'Норма здорового сна (' + norm.group + '): ' + norm.label;

  renderThemePicker();
  renderSettingsModules();
  fillSecuritySub();
  renderSettingsSummary();
  if (typeof LifeThemes === 'undefined' || !LifeThemes.isPreviewing()) {
    applyTheme(state.settings.theme);
  }
}

function saveSettings() {
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  state.settings.name = document.getElementById('set-name').value.trim();
  state.settings.gender = document.getElementById('set-gender').value;
  const age = parseInt(document.getElementById('set-age').value, 10);
  const height = parseFloat(document.getElementById('set-height').value);
  const weight = parseFloat(document.getElementById('set-weight').value);
  state.settings.age = (age > 0 && age < 120) ? age : '';
  state.settings.height = (height > 0 && height < 260) ? height : '';
  state.settings.weight = (weight > 0 && weight < 400) ? weight : '';

  if (state.settings.age && state.settings.age < 18 && state.settings.adultMode) {
    state.settings.adultMode = false;
  }

  fillSettingsForm();
  haptic('success');
  saveAndRender();
  showToast('Данные сохранены');

  const btn = document.getElementById('btn-save-settings');
  if (btn) {
    btn.textContent = '✓ Данные сохранены';
    setTimeout(() => { btn.textContent = 'Сохранить профиль'; }, 1800);
  }
}

/* === РЕЗЕРВНОЕ КОПИРОВАНИЕ (ФАЙЛ .JSON + ТЕКСТ) === */
function copyBackup() {
  const json = JSON.stringify(state);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(json).then(() => showToast('Бэкап скопирован')).catch(() => {
      document.getElementById('backup-input').value = json;
      showToast('Бэкап вставлен в поле ниже');
    });
  } else {
    document.getElementById('backup-input').value = json;
    showToast('Бэкап вставлен в поле ниже');
  }
}

async function downloadBackupFile() {
  const fileName = `life_tracker_backup_${todayStr()}.json`;
  const json = JSON.stringify(state, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });

  // На мобильных (iOS / Android) сначала пробуем системное меню «Поделиться» файлом (удобно кинуть себе в Избранное Telegram)
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  if (isMobile && typeof File !== 'undefined' && navigator.share && navigator.canShare) {
    try {
      const file = new File([blob], fileName, { type: 'application/json' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Резервная копия Life Tracker'
        });
        haptic('success');
        showToast('Файл бэкапа отправлен');
        return;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }

  // На ПК и если системный Share недоступен — стандартное скачивание файла
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
    haptic('success');
    showToast(`Файл ${fileName} сохранён`);
  } catch (e) {
    copyBackup();
  }
}

function triggerBackupFileSelect() {
  const inp = document.getElementById('backup-file-input');
  if (!inp) return;
  inp.value = '';
  inp.click();
}

function importBackupFile(inputEl) {
  const file = inputEl && inputEl.files && inputEl.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || ''));
      if (!parsed || !Array.isArray(parsed.tasks) || !Array.isArray(parsed.finances)) {
        showToast('Это не файл бэкапа Life Tracker');
        return;
      }
      if (!confirm(`Восстановить все записи из файла «${file.name}»? Текущие данные на этом устройстве будут заменены.`)) {
        return;
      }
      applyBackupData(parsed);
      haptic('success');
      showToast('Данные из файла восстановлены');
    } catch (e) {
      showToast('Ошибка чтения файла JSON');
    } finally {
      inputEl.value = '';
    }
  };
  reader.onerror = () => {
    showToast('Не удалось прочитать файл');
    inputEl.value = '';
  };
  reader.readAsText(file, 'utf-8');
}

function applyBackupData(parsed) {
  state = Object.assign({
    tasks: [], notes: [], habits: [], finances: [], finGoals: [], finRecurring: [], finDebts: [],
    customExpenseCats: [], salaryBreakdowns: {},
    customWallets: [], finCategoryLimits: {}, finTemplates: [],
    customTaskTags: [], habitFreezes: {},
    autoProfile: { name: 'Мой автомобиль', fuelType: 'АИ-95', odometer: 0 },
    autoCars: [], autoActiveCarId: 'default', autoPassports: {}, autoParts: {}, autoTires: {}, autoDocs: [],
    autoLogs: [], autoReminders: [], autoRemindersInit: false,
    sleep: [], sleepCustomFactors: [], sleepRitualLogs: {}, sleepGoal: { targetHours: 0, targetBedTime: '' },
    metrics: [], metricConfigs: {}, nutrition: [], customFoods: [], nutritionRecipes: [],
    workouts: [], customExercises: [], sportTemplates: [], sportPrograms: [],
    moods: [], customMoodTags: [], moodGratitude: {},
    healthLogs: [], healthSickMode: { active: false, startedAt: '', days: {} },
    healthMeds: [], healthMedLogs: {}, healthKit: [], healthVisits: [],
    antihabits: [], ahProAnchors: [], ahProReward: { title: '', target: 0 }, ahProSosWins: 0,
    cycle: [], intimacy: [],
    premium: null
  }, parsed);
  state.tasks = (state.tasks || []).map(migrateTask);
  state.finances = (state.finances || []).map(migrateFinance);
  migrateLegacyAutoLogs();
  if (typeof migrateLegacyWaterMetrics === 'function') migrateLegacyWaterMetrics();
  if (typeof ensurePremiumState === 'function') ensurePremiumState();
  if (typeof LifeFinancePro !== 'undefined') LifeFinancePro.ensureState();
  if (typeof LifeTasksPro !== 'undefined') LifeTasksPro.ensureState();
  if (typeof LifeAutoPro !== 'undefined') LifeAutoPro.ensureState();
  if (typeof LifeSleepPro !== 'undefined') LifeSleepPro.ensureState();
  if (typeof LifeMetricsPro !== 'undefined') LifeMetricsPro.ensureState();
  if (typeof LifeNutritionPro !== 'undefined') LifeNutritionPro.ensureState();
  if (typeof LifeSportPro !== 'undefined') LifeSportPro.ensureState();
  if (typeof LifeMoodPro !== 'undefined') LifeMoodPro.ensureState();
  if (typeof LifeHealthPro !== 'undefined') LifeHealthPro.ensureState();
  if (typeof LifeAntihabitsPro !== 'undefined') LifeAntihabitsPro.ensureState();
  state.settings = Object.assign({}, DEFAULT_SETTINGS, parsed.settings || {});
  state.settings.enabledModules = Object.assign({}, DEFAULT_MODULES, (parsed.settings && parsedOrEmpty(parsed.settings.enabledModules)) || {});
  if (typeof LifeThemes !== 'undefined') LifeThemes.enforceAccess(true);
  applyTheme(state.settings.theme);
  if (typeof syncSnow === 'function') syncSnow();
  saveAndRender();
  fillSettingsForm();
}

function restoreBackup() {
  const raw = document.getElementById('backup-input').value.trim();
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.tasks) || !Array.isArray(parsed.finances)) return showToast('Неверный формат копии');
    applyBackupData(parsed);
    document.getElementById('backup-input').value = '';
    haptic('success');
    showToast('Данные восстановлены');
  } catch (e) { showToast('Ошибка чтения JSON'); }
}

function clearAllData() {
  if (!confirm('Удалить все записи, заметки, финансы, авто, сон, замеры, питание, спорт, состояние, здоровье, цикл и антипривычки?')) return;
  state.tasks = []; state.notes = []; state.habits = []; state.finances = []; state.finGoals = [];
  state.finRecurring = []; state.finDebts = []; state.customExpenseCats = []; state.salaryBreakdowns = {};
  state.customWallets = []; state.finCategoryLimits = {}; state.finTemplates = [];
  state.customTaskTags = []; state.habitFreezes = {};
  state.autoCars = []; state.autoActiveCarId = 'default'; state.autoPassports = {};
  state.autoParts = {}; state.autoTires = {}; state.autoDocs = [];
  state.autoLogs = []; state.autoReminders = []; state.autoRemindersInit = false;
  state.sleep = []; state.sleepCustomFactors = []; state.sleepRitualLogs = {};
  state.sleepGoal = { targetHours: 0, targetBedTime: '' };
  delete state.sleepRituals;
  if (typeof LifeSleepPro !== 'undefined') LifeSleepPro.ensureState();
  state.metrics = []; state.metricConfigs = {};
  state.nutrition = []; state.customFoods = []; state.nutritionRecipes = [];
  state.workouts = []; state.customExercises = []; state.sportTemplates = [];
  delete state.sportPrograms;
  if (typeof LifeSportPro !== 'undefined') LifeSportPro.ensureState();
  state.moods = []; state.customMoodTags = []; state.moodGratitude = {};
  state.healthLogs = []; state.healthSickMode = { active: false, startedAt: '', days: {} };
  state.healthMeds = []; state.healthMedLogs = {}; state.healthKit = []; state.healthVisits = [];
  state.antihabits = []; state.ahProAnchors = []; state.ahProReward = { title: '', target: 0 }; state.ahProSosWins = 0;
  state.cycle = []; state.intimacy = [];
  saveAndRender();
  showToast('Все записи очищены');
}

function calcDayScore(dateKey) {
  const parts = [];
  const dTasks = state.tasks.filter(t => t.date === dateKey);
  if (dTasks.length > 0) parts.push((dTasks.filter(t => t.done).length / dTasks.length) * 100);

  const isSickDay = typeof LifeHealthPro !== 'undefined' && LifeHealthPro.isSickDay(dateKey);
  const schedHabits = state.habits.filter(h => isHabitScheduled(h, dateKey));
  if (schedHabits.length > 0 && !isSickDay) {
    const doneH = schedHabits.filter(h => h.logs && h.logs[dateKey]).length;
    parts.push((doneH / schedHabits.length) * 100);
  }

  const sHours = getDaySleepHours(dateKey);
  if (sHours > 0) {
    const norm = typeof LifeSleepPro !== 'undefined'
      ? LifeSleepPro.getEffectiveNorm()
      : getHealthySleepNorm(state.settings.age);
    parts.push(sHours >= norm.min ? 100 : Math.round((sHours / norm.min) * 100));
  }
  return parts.length ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length) : 0;
}

function getCalendarDotColors(dateKey) {
  const resolveTag = (id) => (typeof tpResolveTag === 'function' ? tpResolveTag(id) : getTagById(id));
  const dayTasks = state.tasks.filter(t => t.date === dateKey);
  const hasNote = (state.notes || []).some(n => n.date === dateKey);
  const isPer = isModuleEnabled('cycle') && typeof isPeriodDay === 'function' && isPeriodDay(dateKey);
  if (!dayTasks.length && !hasNote && !isPer) return [null, null, null];
  const uniqueTags = [];
  let hasUntagged = false;
  dayTasks.forEach(t => {
    const tags = Array.isArray(t.tags) ? t.tags : [];
    if (!tags.length) hasUntagged = true;
    tags.forEach(id => { if (!uniqueTags.includes(id)) uniqueTags.push(id); });
  });
  const colors = [];
  if (isPer) colors.push('#f43f5e');
  if (uniqueTags.includes('important') && colors.length < 3) {
    const imp = resolveTag('important');
    colors.push(imp ? imp.color : '#ef4444');
  }
  uniqueTags.forEach(id => {
    if (id === 'important' || colors.length >= 3) return;
    const tag = resolveTag(id);
    if (tag) colors.push(tag.color);
  });
  if (hasUntagged && colors.length < 3) colors.push('var(--text-soft)');
  if (hasNote && colors.length < 3) colors.push('var(--blue)');
  while (colors.length < 3) colors.push(null);
  return colors.slice(0, 3);
}

function renderHomeTiles() {
  const grid = document.getElementById('home-tiles-grid');
  if (!grid) return;

  const monthKey = selectedDate.slice(0, 7);
  const last7 = getLastNDays(7);
  const tiles = [];

  const dTasks = state.tasks.filter(t => t.date === selectedDate);
  const dDone = dTasks.filter(t => t.done).length;
  const tPct = dTasks.length ? Math.round((dDone / dTasks.length) * 100) : 0;
  const impActive = state.tasks.filter(t => !t.done && Array.isArray(t.tags) && t.tags.includes('important')).length;
  const schedH = state.habits.filter(hb => isHabitScheduled(hb, selectedDate));
  const doneH = schedH.filter(hb => hb.logs && hb.logs[selectedDate]).length;

  tiles.push(`
    <div class="tile mint" onclick="switchTab('tasks')">
      <div>
        <div class="tile-head">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
          <span>Задачи</span>
        </div>
        <div class="mini-track"><div class="mini-fill" style="width:${tPct}%"></div></div>
      </div>
      <div>
        <div class="tile-row"><div class="tile-num">${dDone}</div><div class="tile-pct">${tPct}%</div></div>
        <div class="tile-of">из ${dTasks.length} задач</div>
        <div class="tile-foot">${impActive ? ('важных активных: ' + impActive) : ('привычки ' + doneH + '/' + schedH.length)}</div>
      </div>
    </div>
  `);

  const dExp = state.finances.filter(f => f.type === 'expense' && f.date === selectedDate);
  const mExp = state.finances.filter(f => f.type === 'expense' && (f.date || '').startsWith(monthKey));
  const mInc = state.finances.filter(f => f.type === 'income' && (f.date || '').startsWith(monthKey));
  const dSpent = dExp.reduce((a, f) => a + f.amount, 0);
  const mSpent = mExp.reduce((a, f) => a + f.amount, 0);
  const mEarned = mInc.reduce((a, f) => a + f.amount, 0);

  if (isModuleEnabled('finance')) {
    const ratio = mEarned > 0 ? Math.min(100, Math.round((mSpent / mEarned) * 100)) : (dSpent > 0 ? 25 : 0);
    tiles.push(`
      <div class="tile amber" onclick="switchTab('spheres', 'finance')">
        <div>
          <div class="tile-head">${SPHERE_ICONS.finance}<span>Финансы</span></div>
          <div class="mini-track"><div class="mini-fill" style="width:${ratio}%"></div></div>
        </div>
        <div>
          <div class="tile-row"><div class="tile-num">${fmtMoney(dSpent)}</div><div class="tile-pct">${mEarned > 0 ? ratio + '%' : ''}</div></div>
          <div class="tile-of">расход за день</div>
          <div class="tile-foot">поток: ${fmtMoney(mEarned - mSpent)}</div>
        </div>
      </div>
    `);
  }

  if (isModuleEnabled('sleep')) {
    const sHours = getDaySleepHours(selectedDate);
    const sleepNorm = typeof LifeSleepPro !== 'undefined'
      ? LifeSleepPro.getEffectiveNorm()
      : getHealthySleepNorm(state.settings.age);
    const sPct = sHours > 0 ? (sHours >= sleepNorm.min ? 100 : Math.round((sHours / sleepNorm.min) * 100)) : 0;
    const s7Totals = last7.map(k => getDaySleepHours(k)).filter(h => h > 0);
    const s7Avg = s7Totals.length ? (s7Totals.reduce((a, h) => a + h, 0) / s7Totals.length).toFixed(1) : null;
    tiles.push(`
      <div class="tile blue" onclick="switchTab('spheres', 'sleep')">
        <div>
          <div class="tile-head">${SPHERE_ICONS.sleep}<span>Сон</span></div>
          <div class="mini-track"><div class="mini-fill" style="width:${sPct}%"></div></div>
        </div>
        <div>
          <div class="tile-row"><div class="tile-num">${sHours > 0 ? sHours + ' ч' : '—'}</div><div class="tile-pct">${sHours > 0 ? (sHours > sleepNorm.max ? 'выше' : sPct + '%') : '0%'}</div></div>
          <div class="tile-of">норма ${esc(sleepNorm.label)}</div>
          <div class="tile-foot">${s7Avg ? 'ср. ' + s7Avg + ' ч за 7 дн.' : 'нет записей за 7 дн.'}</div>
        </div>
      </div>
    `);
  }

  if (isModuleEnabled('auto')) {
    const mCar = (state.autoLogs || []).filter(l => (l.date || '').startsWith(monthKey)).reduce((a, l) => a + Number(l.amount || 0), 0);
    const carShare = mSpent > 0 ? Math.round((mCar / mSpent) * 100) : 0;
    const aStats = typeof computeAutoStats === 'function' ? computeAutoStats() : { avgConsumption: null };
    const activeCarOdo = typeof LifeAutoPro !== 'undefined'
      ? Number((LifeAutoPro.getActiveCar() || {}).odometer || 0)
      : Number((state.autoProfile && state.autoProfile.odometer) || 0);
    tiles.push(`
      <div class="tile purple" onclick="switchTab('spheres', 'auto')">
        <div>
          <div class="tile-head">${SPHERE_ICONS.auto}<span>Авто</span></div>
          <div class="mini-track"><div class="mini-fill" style="width:${carShare}%"></div></div>
        </div>
        <div>
          <div class="tile-row"><div class="tile-num">${fmtMoney(mCar)}</div><div class="tile-pct">${carShare}%</div></div>
          <div class="tile-of">за этот месяц</div>
          <div class="tile-foot">${aStats.avgConsumption ? ('расход ' + aStats.avgConsumption + ' л/100') : ('пробег ' + activeCarOdo.toLocaleString('ru-RU') + ' км')}</div>
        </div>
      </div>
    `);
  }

  if (isModuleEnabled('metrics')) {
    const dMet = state.metrics.find(m => m.date === selectedDate) || state.metrics[0];
    let lbl = dMet ? dMet.name : 'Замеры';
    let num = dMet ? (state.settings.hideNumbers ? '•••' : (dMet.sys && dMet.dia ? (dMet.sys + '/' + dMet.dia) : dMet.value)) : '—';
    let unit = dMet ? (dMet.unit || '') : '';
    let pctTxt = '';
    let barPct = dMet ? 100 : 0;

    if (dMet && String(dMet.name || '').toLowerCase() === 'жидкости') {
      const dayLiquids = state.metrics
        .filter(m => String(m.name || '').toLowerCase() === 'жидкости' && m.date === selectedDate)
        .reduce((a, m) => a + Number(m.value || 0), 0);
      const comp = typeof calcBodyComposition === 'function' ? calcBodyComposition() : { liquidNormMl: 2200 };
      const goal = (state.metricConfigs && state.metricConfigs['Жидкости'] && state.metricConfigs['Жидкости'].goal) || comp.liquidNormMl || 2200;
      lbl = 'Жидкости';
      unit = dMet.unit || 'мл';
      num = state.settings.hideNumbers ? '•••' : dayLiquids;
      barPct = goal > 0 ? Math.min(100, Math.round((dayLiquids / goal) * 100)) : 100;
      pctTxt = goal > 0 ? barPct + '%' : '';
    } else if (dMet && dMet.sys && dMet.dia) {
      unit = '';
      if (typeof getBpEval === 'function') pctTxt = getBpEval(dMet.sys, dMet.dia).label;
    }

    tiles.push(`
      <div class="tile mint" onclick="switchTab('spheres', 'metrics')">
        <div>
          <div class="tile-head">${SPHERE_ICONS.metrics}<span>${esc(lbl)}</span></div>
          <div class="mini-track"><div class="mini-fill" style="width:${barPct}%"></div></div>
        </div>
        <div>
          <div class="tile-row"><div class="tile-num">${esc(String(num))}</div><div class="tile-pct">${esc(pctTxt || unit)}</div></div>
          <div class="tile-of">${esc(pctTxt && unit ? (unit + ' за день') : (dMet ? prettyDate(dMet.date) : 'ручной ввод'))}</div>
          <div class="tile-foot">всего записей: ${state.metrics.length}</div>
        </div>
      </div>
    `);
  }

  if (isModuleEnabled('nutrition') && typeof getDayNutritionSummary === 'function' && typeof calcNutritionTargets === 'function') {
    const nSum = getDayNutritionSummary(selectedDate);
    const nTgt = calcNutritionTargets();
    const nPct = nTgt.kcal > 0 ? Math.min(100, Math.round((nSum.kcal / nTgt.kcal) * 100)) : 0;
    tiles.push(`
      <div class="tile amber" onclick="switchTab('spheres', 'nutrition')">
        <div>
          <div class="tile-head">${SPHERE_ICONS.nutrition}<span>Питание</span></div>
          <div class="mini-track"><div class="mini-fill" style="width:${nPct}%"></div></div>
        </div>
        <div>
          <div class="tile-row"><div class="tile-num">${Math.round(nSum.kcal)}</div><div class="tile-pct">${nPct}%</div></div>
          <div class="tile-of">из ${nTgt.kcal} ккал</div>
          <div class="tile-foot">Б ${Math.round(nSum.p)} • Ж ${Math.round(nSum.f)} • У ${Math.round(nSum.c)}</div>
        </div>
      </div>
    `);
  }

  if (isModuleEnabled('sport') && typeof getDaySportSummary === 'function' && typeof getWeekSportSummary === 'function') {
    const spDay = getDaySportSummary(selectedDate);
    const spWeek = getWeekSportSummary();
    const wGoal = (state.settings && state.settings.sportWeeklyGoal) || 3;
    const wPct = Math.min(100, Math.round((spWeek.activeDays / wGoal) * 100));
    tiles.push(`
      <div class="tile mint" onclick="switchTab('spheres', 'sport')">
        <div>
          <div class="tile-head">${SPHERE_ICONS.sport}<span>Спорт</span></div>
          <div class="mini-track"><div class="mini-fill" style="width:${wPct}%"></div></div>
        </div>
        <div>
          <div class="tile-row"><div class="tile-num">${spDay.kcal > 0 ? ('−' + spDay.kcal) : '0'}</div><div class="tile-pct">ккал</div></div>
          <div class="tile-of">${spDay.minutes > 0 ? (spDay.minutes + ' мин за день') : 'нет нагрузки'}</div>
          <div class="tile-foot">неделя: ${spWeek.activeDays}/${wGoal} дн.</div>
        </div>
      </div>
    `);
  }

  if (isModuleEnabled('mood') && typeof getDayMoodSummary === 'function' && typeof getMoodMeta === 'function') {
    const mDay = getDayMoodSummary(selectedDate);
    const mMeta = mDay.count ? getMoodMeta(mDay.mood) : { icon: '🫥', label: 'Нет отметки' };
    const mPct = mDay.count ? Math.round((mDay.score / 5) * 100) : 0;
    const m7 = last7.map(k => getDayMoodSummary(k)).filter(x => x.count > 0);
    const m7Avg = m7.length ? (m7.reduce((a, x) => a + x.score, 0) / m7.length).toFixed(1) : null;
    tiles.push(`
      <div class="tile blue" onclick="switchTab('spheres', 'mood')">
        <div>
          <div class="tile-head">${SPHERE_ICONS.mood}<span>Состояние</span></div>
          <div class="mini-track"><div class="mini-fill" style="width:${mPct}%"></div></div>
        </div>
        <div>
          <div class="tile-row"><div class="tile-num">${mDay.count ? (mMeta.icon + ' ' + mDay.score) : '—'}</div><div class="tile-pct">${mDay.count ? '/ 5' : ''}</div></div>
          <div class="tile-of">${mDay.count ? ('энергия ' + mDay.energy + ' • стресс ' + mDay.stress) : 'нет отметки'}</div>
          <div class="tile-foot">${m7Avg ? ('ср. ' + m7Avg + ' / 5 за 7 дн.') : 'отметьте состояние'}</div>
        </div>
      </div>
    `);
  }

  if (isModuleEnabled('health') && typeof getHealthSummary === 'function') {
    const hSum = getHealthSummary();
    const hPct = hSum.medsTotal > 0 ? Math.round((hSum.medsDone / hSum.medsTotal) * 100) : (hSum.sickModeOn ? 40 : 100);
    const hNum = hSum.sickModeOn
      ? ('🤒 ' + hSum.sickDayNum + 'д')
      : (hSum.latestTemp ? (hSum.latestTemp + '°') : '💚 Ок');
    tiles.push(`
      <div class="tile pink" onclick="switchTab('spheres', 'health')">
        <div>
          <div class="tile-head">${SPHERE_ICONS.health}<span>Здоровье</span></div>
          <div class="mini-track"><div class="mini-fill" style="width:${hPct}%"></div></div>
        </div>
        <div>
          <div class="tile-row"><div class="tile-num">${esc(hNum)}</div><div class="tile-pct">${hSum.medsTotal > 0 ? (hSum.medsDone + '/' + hSum.medsTotal) : ''}</div></div>
          <div class="tile-of">${hSum.sickModeOn ? 'режим болезни' : (hSum.medsTotal > 0 ? 'приём лекарств' : 'самочувствие')}</div>
          <div class="tile-foot">в году: ${hSum.yearSickDays} больн. дн.</div>
        </div>
      </div>
    `);
  }

  if (isModuleEnabled('antihabits') && typeof getAntihabitsSummary === 'function') {
    const ahSum = getAntihabitsSummary();
    const ahPct = ahSum.count > 0 ? Math.round((ahSum.cleanToday / ahSum.count) * 100) : 0;
    tiles.push(`
      <div class="tile purple" onclick="switchTab('spheres', 'antihabits')">
        <div>
          <div class="tile-head">${SPHERE_ICONS.antihabits}<span>Антипривычки</span></div>
          <div class="mini-track"><div class="mini-fill" style="width:${ahPct}%"></div></div>
        </div>
        <div>
          <div class="tile-row"><div class="tile-num">${ahSum.count ? (ahSum.maxStreak + ' дн.') : '—'}</div><div class="tile-pct">${ahSum.count ? (ahSum.cleanToday + '/' + ahSum.count) : ''}</div></div>
          <div class="tile-of">${ahSum.count ? 'чистых подряд' : 'не настроено'}</div>
          <div class="tile-foot">${ahSum.totalSaved > 0 ? ('сэкономлено ' + fmtMoney(ahSum.totalSaved)) : ('рекорд: ' + ahSum.bestEver + ' дн.')}</div>
        </div>
      </div>
    `);
  }

  if (isModuleEnabled('cycle') && typeof calcCycleStats === 'function') {
    const cSt = calcCycleStats();
    const cPct = cSt.currentCycleDay ? Math.min(100, Math.round((cSt.currentCycleDay / cSt.avgCycleLen) * 100)) : 0;
    tiles.push(`
      <div class="tile pink" onclick="switchTab('spheres', 'cycle')">
        <div>
          <div class="tile-head">${SPHERE_ICONS.cycle}<span>Цикл</span></div>
          <div class="mini-track"><div class="mini-fill" style="width:${cPct}%"></div></div>
        </div>
        <div>
          <div class="tile-row"><div class="tile-num">${cSt.isPeriodToday ? '🩸' : (cSt.currentCycleDay ? ('День ' + cSt.currentCycleDay) : '—')}</div><div class="tile-pct">${cSt.currentCycleDay ? ('/' + cSt.avgCycleLen) : ''}</div></div>
          <div class="tile-of">${cSt.isPeriodToday ? 'идут месячные' : (cSt.daysUntilNext !== null ? ('до след. ~' + cSt.daysUntilNext + ' дн.') : 'нет записей')}</div>
          <div class="tile-foot">ср. цикл: ${cSt.avgCycleLen} дн.</div>
        </div>
      </div>
    `);
  }

  grid.innerHTML = tiles.join('');
}

function renderSpheresHub() {
  const grid = document.getElementById('spheres-grid');
  if (!grid) return;
  const monthKey = selectedDate.slice(0, 7);
  const mExp = state.finances.filter(f => f.type === 'expense' && (f.date || '').startsWith(monthKey));
  const mInc = state.finances.filter(f => f.type === 'income' && (f.date || '').startsWith(monthKey));
  const mSpent = mExp.reduce((a, f) => a + f.amount, 0);
  const mEarned = mInc.reduce((a, f) => a + f.amount, 0);
  const mCar = (state.autoLogs || []).filter(l => (l.date || '').startsWith(monthKey)).reduce((a, l) => a + Number(l.amount || 0), 0);
  const lastSleep = state.sleep[0];
  const lastMet = state.metrics[0];

  const activeMods = MODULES_CATALOG.filter(m => isModuleEnabled(m.id));
  if (!activeMods.length) {
    grid.innerHTML = '<div class="empty" style="grid-column:1/-1">Все модули отключены. Включите нужные в Настройках.</div>';
    return;
  }

  grid.innerHTML = activeMods.map(mod => {
    let valHtml = '';
    if (mod.id === 'finance') valHtml = fmtMoney(mEarned - mSpent) + ' <small>остаток мес.</small>';
    else if (mod.id === 'auto') valHtml = fmtMoney(mCar) + ' <small>за месяц</small>';
    else if (mod.id === 'sleep') {
      const sHrs = lastSleep ? getDaySleepHours(lastSleep.date) : 0;
      valHtml = lastSleep ? (sHrs + ' ч <small>' + prettyDate(lastSleep.date) + '</small>') : 'Нет записей';
    }
    else if (mod.id === 'metrics') {
      if (lastMet && String(lastMet.name || '').toLowerCase() === 'жидкости') {
        const dayLiquids = (state.metrics || [])
          .filter(m => String(m.name || '').toLowerCase() === 'жидкости' && m.date === selectedDate)
          .reduce((a, m) => a + Number(m.value || 0), 0);
        valHtml = 'Жидкости: ' + (state.settings.hideNumbers ? '•••' : (dayLiquids + ' ' + (lastMet.unit || 'мл')));
      } else if (lastMet && lastMet.sys && lastMet.dia) {
        valHtml = 'АД: ' + (state.settings.hideNumbers ? '•••/•••' : (lastMet.sys + '/' + lastMet.dia));
      } else {
        valHtml = lastMet
          ? (lastMet.name + ': ' + (state.settings.hideNumbers ? '•••' : lastMet.value + ' ' + (lastMet.unit || '')))
          : 'Нет замеров';
      }
    }
    else if (mod.id === 'nutrition' && typeof getDayNutritionSummary === 'function' && typeof calcNutritionTargets === 'function') {
      const nSum = getDayNutritionSummary(selectedDate);
      const nTgt = calcNutritionTargets();
      valHtml = Math.round(nSum.kcal) + ' <small>/ ' + nTgt.kcal + ' ккал</small>';
    }
    else if (mod.id === 'sport' && typeof getDaySportSummary === 'function' && typeof getWeekSportSummary === 'function') {
      const spDay = getDaySportSummary(selectedDate);
      const spWeek = getWeekSportSummary();
      const wGoal = (state.settings && state.settings.sportWeeklyGoal) || 3;
      valHtml = spDay.kcal > 0
        ? ('−' + spDay.kcal + ' ккал <small>нед. ' + spWeek.activeDays + '/' + wGoal + '</small>')
        : (spWeek.activeDays + ' / ' + wGoal + ' <small>дн. за 7 дн.</small>');
    }
    else if (mod.id === 'mood' && typeof getDayMoodSummary === 'function' && typeof getMoodMeta === 'function') {
      const mDay = getDayMoodSummary(selectedDate);
      if (mDay.count) {
        const mMeta = getMoodMeta(mDay.mood);
        valHtml = mMeta.icon + ' ' + mDay.score + '/5 <small>энергия ' + mDay.energy + '</small>';
      } else {
        valHtml = 'Нет отметки';
      }
    }
    else if (mod.id === 'health' && typeof getHealthSummary === 'function') {
      const hSum = getHealthSummary();
      if (hSum.sickModeOn) valHtml = `🤒 День ${hSum.sickDayNum} <small>режим болезни</small>`;
      else if (hSum.medsTotal > 0) valHtml = `💊 ${hSum.medsDone}/${hSum.medsTotal} <small>на день</small>`;
      else if (hSum.latestTemp) valHtml = `${hSum.latestTemp}° <small>${prettyDate(hSum.latestTempDate)}</small>`;
      else valHtml = '💚 В норме';
    }
    else if (mod.id === 'antihabits' && typeof getAntihabitsSummary === 'function') {
      const ahSum = getAntihabitsSummary();
      valHtml = ahSum.count
        ? (ahSum.maxStreak + ' дн. <small>' + (ahSum.totalSaved > 0 ? fmtMoney(ahSum.totalSaved) : ('рекорд ' + ahSum.bestEver)) + '</small>')
        : 'Нет активных';
    }
    else if (mod.id === 'cycle' && typeof calcCycleStats === 'function') {
      const cSt = calcCycleStats();
      valHtml = cSt.isPeriodToday
        ? '🩸 Месячные'
        : (cSt.currentCycleDay ? ('День ' + cSt.currentCycleDay + ' <small>след. ~' + cSt.daysUntilNext + ' дн.</small>') : 'Нет записей');
    }
    else if (mod.id === 'intimacy' && typeof getIntimacyStats === 'function') {
      const iSt = getIntimacyStats();
      valHtml = iSt.monthCount + ' <small>за месяц</small>';
    }
    else valHtml = '<span class="soon-pill">Следующее обновление</span>';

    return `
      <div class="sphere-card ${mod.color}" onclick="openSphere('${mod.id}')">
        <div class="sphere-top">
          <div class="sphere-ico">${SPHERE_ICONS[mod.id] || ''}</div>
          ${mod.ready ? '<span class="sphere-arr">›</span>' : ''}
        </div>
        <div>
          <div class="sphere-name">${esc(mod.title)}</div>
          <div class="sphere-sub">${esc(mod.subtitle)}</div>
          <div class="sphere-val">${valHtml}</div>
        </div>
      </div>
    `;
  }).join('');
}

function renderDashboard() {
  const h = new Date().getHours();
  document.getElementById('greet-time').textContent = h < 6 ? 'Доброй ночи,' : h < 12 ? 'Доброе утро,' : h < 18 ? 'Добрый день,' : 'Добрый вечер,';
  const tgUser = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
  const baseName = state.settings.name || (tgUser && tgUser.first_name) || 'Дисциплина';
  document.getElementById('greet-name').textContent = (typeof LifeThemes !== 'undefined' && typeof LifeThemes.formatDisplayName === 'function')
    ? LifeThemes.formatDisplayName(baseName)
    : baseName;

  const today = todayStr();
  document.getElementById('day-label').textContent = selectedDate === today ? 'Сегодня:' : 'Выбранный день:';
  document.getElementById('day-date').textContent = prettyDate(selectedDate);
  document.getElementById('btn-back-today').style.display = selectedDate === today ? 'none' : 'inline-block';

  const stripEl = document.getElementById('cal-strip');
  if (stripEl) {
    const stripDates = [];
    for (let i = -30; i <= 14; i++) stripDates.push(shiftDateKey(today, i));

    stripEl.innerHTML = stripDates.map(key => {
      const d = parseDateKey(key);
      const dotColors = getCalendarDotColors(key);
      const ahStatus = (isModuleEnabled('antihabits') && typeof getDayAntihabitStatus === 'function')
        ? getDayAntihabitStatus(key)
        : null;
      const statusCls = ahStatus === 'clean' ? 'ah-clean' : (ahStatus === 'relapse' ? 'ah-relapse' : '');
      const isPer = isModuleEnabled('cycle') && typeof isPeriodDay === 'function' && isPeriodDay(key);
      return `<button class="cal-day ${statusCls} ${isPer ? 'cyc-mark' : ''} ${key === selectedDate ? 'active' : ''}" data-date="${key}" onclick="selectDate('${key}')">
        <span class="cal-wd">${WEEKDAYS[d.getDay()]}</span>
        <span class="cal-num">${d.getDate()}</span>
        <span class="cal-dots">${dotColors.map(c => `<span class="dot" ${c ? `style="background:${c}"` : ''}></span>`).join('')}</span>
      </button>`;
    }).join('');

    if (!calStripInitialScrolled) {
      calStripInitialScrolled = true;
      requestAnimationFrame(() => {
        const todayBtn = stripEl.querySelector(`[data-date="${today}"]`);
        if (todayBtn) stripEl.scrollLeft = Math.max(0, todayBtn.offsetLeft - stripEl.offsetLeft);
      });
    }
  }

  renderFullCalendar();

  const dayScore = calcDayScore(selectedDate);
  const last7 = getLastNDays(7);
  const avg7Score = Math.round(last7.reduce((acc, k) => acc + calcDayScore(k), 0) / 7);
  document.getElementById('prog-pct').textContent = dayScore + '%';
  document.getElementById('prog-bar').style.width = dayScore + '%';
  document.getElementById('prog-done').textContent = dayScore + '%';
  document.getElementById('prog-avg').textContent = avg7Score + '%';

  const homeDayBox = document.getElementById('home-day-log');
  if (homeDayBox) {
    const dTasks = (state.tasks || []).filter(t => t.date === selectedDate).sort((a, b) => Number(a.done) - Number(b.done));
    const dNotes = (state.notes || []).filter(n => n.date === selectedDate);

    const tasksHtml = dTasks.map(t => `
      <div class="home-hab-row" style="cursor:default">
        <div class="item-main" style="cursor:pointer" onclick="openTaskModal({ editId: ${t.id} })">
          <div class="home-hab-title ${t.done ? 'done' : ''}" style="font-size:14px">${esc(t.title)}</div>
          ${t.timeMode === 'time' && t.timeValue ? `<div class="item-sub" style="margin-top:1px">🕒 ${esc(t.timeValue)}</div>` : ''}
        </div>
        <button type="button" class="check-right sm ${t.done ? 'checked' : ''}" onclick="toggleTask(${t.id})">${t.done ? '✓' : ''}</button>
      </div>
    `).join('');

    const notesHtml = dNotes.map(n => `
      <div class="home-note-row" onclick="openNoteModal({ editId: ${n.id} })">
        <div class="item-main">
          <div class="item-title" style="font-size:13.5px;font-weight:500;line-height:1.35">📝 ${esc(n.text)}</div>
          ${n.time ? `<div class="item-sub" style="margin-top:2px">${esc(n.time)}</div>` : ''}
        </div>
      </div>
    `).join('');

    homeDayBox.innerHTML = (tasksHtml || notesHtml)
      ? (tasksHtml + notesHtml)
      : `<div class="home-hab-empty"><span>Задач и заметок на этот день нет</span></div>`;
  }

  const schedH = state.habits.filter(hb => isHabitScheduled(hb, selectedDate));
  const doneH = schedH.filter(hb => hb.logs && hb.logs[selectedDate]).length;
  const homeHabCount = document.getElementById('home-habits-count');
  const homeHabList = document.getElementById('home-habits-list');
  if (homeHabCount) homeHabCount.textContent = schedH.length ? (doneH + ' / ' + schedH.length) : '';
  if (homeHabList) {
    homeHabList.innerHTML = schedH.length ? schedH.map(hb => {
      const done = !!(hb.logs && hb.logs[selectedDate]);
      const streak = getHabitStreak(hb);
      return `<div class="home-hab-row" onclick="toggleHabitLog(${hb.id}, '${selectedDate}')"><span class="check ${done ? 'checked' : ''}">${done ? '✓' : ''}</span><span class="home-hab-title ${done ? 'done' : ''}">${esc(hb.title)}</span><span class="streak-pill ${streak > 0 ? 'hot' : ''}">🔥 ${streak}</span></div>`;
    }).join('') : `<div class="home-hab-empty"><span>Привычек на этот день нет</span><button onclick="switchTab('tasks', 'habits')">+ Добавить</button></div>`;
  }
  renderHomeTiles();
}

function render() {
  try { renderDashboard(); } catch (e) { console.error(e); }
  try { if (typeof renderTasksSection === 'function') renderTasksSection(); } catch (e) { console.error(e); }
  try { renderSpheresHub(); } catch (e) { console.error(e); }
  try { if (typeof renderFinanceList === 'function') renderFinanceList(); } catch (e) { console.error(e); }
  try { if (typeof renderAutoSphere === 'function') renderAutoSphere(); } catch (e) { console.error(e); }
  try { if (typeof renderSleepSphere === 'function') renderSleepSphere(); } catch (e) { console.error(e); }
  try { if (typeof renderMetricsSphere === 'function') renderMetricsSphere(); } catch (e) { console.error(e); }
  try { if (typeof renderNutritionSphere === 'function') renderNutritionSphere(); } catch (e) { console.error(e); }
  try { if (typeof renderSportSphere === 'function') renderSportSphere(); } catch (e) { console.error(e); }
  try { if (typeof renderMoodSphere === 'function') renderMoodSphere(); } catch (e) { console.error(e); }
  try { if (typeof renderHealthSphere === 'function') renderHealthSphere(); } catch (e) { console.error(e); }
  try { if (typeof renderAntihabitsSphere === 'function') renderAntihabitsSphere(); } catch (e) { console.error(e); }
  try { if (typeof renderCycleSphere === 'function') renderCycleSphere(); } catch (e) { console.error(e); }
  try { if (typeof renderIntimacySphere === 'function') renderIntimacySphere(); } catch (e) { console.error(e); }
  try { if (typeof renderAnalysis === 'function') renderAnalysis(); } catch (e) { console.error(e); }
  try {
    if (typeof LifeThemes !== 'undefined') {
      if (typeof LifeThemes.isPreviewing === 'function' && LifeThemes.isPreviewing()) {
        LifeThemes.updatePreviewBanner();
        LifeThemes.syncFestiveDecor(LifeThemes.getActiveThemeId());
      } else {
        LifeThemes.enforceAccess(true);
        applyTheme(state.settings.theme);
      }
    }
  } catch (e) { console.error(e); }
  try { if (currentTab === 'settings') renderSettingsSummary(); } catch (e) { console.error(e); }
  try {
    const dm = document.getElementById('date-tasks-modal');
    if (dm && dm.classList.contains('open') && typeof renderDateTasksModal === 'function') renderDateTasksModal();
  } catch (e) { console.error(e); }
}

function parsedOrEmpty(obj) {
  return (obj && typeof obj === 'object') ? obj : {};
}

document.getElementById('app-version').textContent = 'v' + APP_VERSION;
document.getElementById('dev-username').textContent = '@' + DEV_USERNAME;

DB.load(saved => {
  if (saved) {
    state = Object.assign({
      tasks: [], notes: [], habits: [], finances: [], finGoals: [], finRecurring: [], finDebts: [],
      customExpenseCats: [], salaryBreakdowns: {},
      customWallets: [], finCategoryLimits: {}, finTemplates: [],
      customTaskTags: [], habitFreezes: {},
      autoProfile: { name: 'Мой автомобиль', fuelType: 'АИ-95', odometer: 0 },
      autoCars: [], autoActiveCarId: 'default', autoPassports: {}, autoParts: {}, autoTires: {}, autoDocs: [],
      autoLogs: [], autoReminders: [], autoRemindersInit: false,
      sleep: [], sleepCustomFactors: [], sleepRitualLogs: {}, sleepGoal: { targetHours: 0, targetBedTime: '' },
      metrics: [], metricConfigs: {}, nutrition: [], customFoods: [], nutritionRecipes: [],
      workouts: [], customExercises: [], sportTemplates: [], sportPrograms: [],
      moods: [], customMoodTags: [], moodGratitude: {},
      healthLogs: [], healthSickMode: { active: false, startedAt: '', days: {} },
      healthMeds: [], healthMedLogs: {}, healthKit: [], healthVisits: [],
      antihabits: [], ahProAnchors: [], ahProReward: { title: '', target: 0 }, ahProSosWins: 0,
      cycle: [], intimacy: [],
      premium: null
    }, saved);
    state.tasks = (state.tasks || []).map(migrateTask);
    state.finances = (state.finances || []).map(migrateFinance);
    migrateLegacyAutoLogs();
    if (typeof migrateLegacyWaterMetrics === 'function') migrateLegacyWaterMetrics();
    state.settings = Object.assign({}, DEFAULT_SETTINGS, saved.settings || {});
    state.settings.enabledModules = Object.assign({}, DEFAULT_MODULES, (saved.settings && parsedOrEmpty(saved.settings.enabledModules)) || {});
  }
  if (typeof ensurePremiumState === 'function') ensurePremiumState();
  if (typeof LifeFinancePro !== 'undefined') LifeFinancePro.ensureState();
  if (typeof LifeTasksPro !== 'undefined') {
    LifeTasksPro.ensureState();
    LifeTasksPro.ensureModals();
  }
  if (typeof LifeAutoPro !== 'undefined') LifeAutoPro.ensureState();
  if (typeof LifeSleepPro !== 'undefined') {
    LifeSleepPro.ensureState();
    LifeSleepPro.ensureModals();
  }
  if (typeof LifeMetricsPro !== 'undefined') LifeMetricsPro.ensureState();
  if (typeof LifeNutritionPro !== 'undefined') LifeNutritionPro.ensureState();
  if (typeof LifeSportPro !== 'undefined') LifeSportPro.ensureState();
  if (typeof LifeMoodPro !== 'undefined') LifeMoodPro.ensureState();
  if (typeof LifeHealthPro !== 'undefined') LifeHealthPro.ensureState();
  if (typeof LifeAntihabitsPro !== 'undefined') LifeAntihabitsPro.ensureState();
  if (typeof LifeThemes !== 'undefined') LifeThemes.enforceAccess(false);
  applyTheme(state.settings.theme);
  if (typeof syncSnow === 'function') syncSnow();
  if (typeof initAppLock === 'function') initAppLock();
  syncFloatingActionButtons();
  render();
});
