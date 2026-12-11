/* === ЗАЩИТА ВХОДА (PIN + FaceID / TouchID) === */
let lockBuffer = '';
let isAppUnlocked = false;

function initAppLock() {
  const s = state.settings || {};
  const screen = document.getElementById('lock-screen');
  if (!screen) return;

  if (!s.pinEnabled || !s.pinCode || isAppUnlocked) {
    screen.classList.remove('open');
    return;
  }

  lockBuffer = '';
  renderLockDots();
  const errEl = document.getElementById('lock-err');
  if (errEl) errEl.textContent = '';

  const bioBtn = document.getElementById('lock-bio-btn');
  const hasBio = !!(tg && tg.BiometricManager && s.bioEnabled);
  if (bioBtn) bioBtn.style.display = hasBio ? 'flex' : 'none';

  screen.classList.add('open');

  if (hasBio) {
    setTimeout(() => tryBiometricUnlock(true), 250);
  }
}

function renderLockDots() {
  const box = document.getElementById('lock-dots');
  if (!box) return;
  let html = '';
  for (let i = 0; i < 4; i++) {
    html += `<span class="lock-dot ${i < lockBuffer.length ? 'filled' : ''}"></span>`;
  }
  box.innerHTML = html;
}

function lockKeyPress(digit) {
  if (lockBuffer.length >= 4) return;
  lockBuffer += String(digit);
  haptic('light');
  renderLockDots();

  if (lockBuffer.length === 4) {
    const target = String((state.settings && state.settings.pinCode) || '');
    if (lockBuffer === target) {
      isAppUnlocked = true;
      haptic('success');
      const screen = document.getElementById('lock-screen');
      if (screen) screen.classList.remove('open');
    } else {
      haptic('light');
      const errEl = document.getElementById('lock-err');
      if (errEl) errEl.textContent = 'Неверный PIN-код';
      setTimeout(() => {
        lockBuffer = '';
        renderLockDots();
      }, 350);
    }
  }
}

function lockBackspace() {
  if (!lockBuffer.length) return;
  lockBuffer = lockBuffer.slice(0, -1);
  haptic('light');
  renderLockDots();
}

function tryBiometricUnlock(isAuto) {
  const bm = tg && tg.BiometricManager;
  if (!bm) {
    if (!isAuto) showToast('Биометрия недоступна на этом устройстве');
    return;
  }
  const runAuth = () => {
    if (!bm.isBiometricAvailable) {
      if (!isAuto) showToast('FaceID / TouchID не поддерживается');
      return;
    }
    bm.authenticate({ reason: 'Вход в Life Tracker' }, ok => {
      if (ok) {
        isAppUnlocked = true;
        haptic('success');
        const screen = document.getElementById('lock-screen');
        if (screen) screen.classList.remove('open');
      }
    });
  };
  if (!bm.isInited) {
    bm.init(() => runAuth());
  } else {
    runAuth();
  }
}

function togglePinLock() {
  if (state.settings.pinEnabled) {
    if (!confirm('Отключить защиту PIN-кодом?')) return;
    state.settings.pinEnabled = false;
    state.settings.pinCode = '';
    state.settings.bioEnabled = false;
    haptic('light');
    saveAndRender();
    if (typeof fillSettingsForm === 'function') fillSettingsForm();
    showToast('PIN-код отключён');
    return;
  }
  const inp = document.getElementById('pin-setup-input');
  if (inp) inp.value = '';
  document.getElementById('pin-setup-modal').classList.add('open');
}

function closePinSetupModal() {
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  document.getElementById('pin-setup-modal').classList.remove('open');
}

function savePinSetup() {
  const val = String(document.getElementById('pin-setup-input').value || '').replace(/\D/g, '');
  if (val.length !== 4) {
    showToast('Введите ровно 4 цифры');
    return;
  }
  state.settings.pinCode = val;
  state.settings.pinEnabled = true;
  isAppUnlocked = true;
  closePinSetupModal();
  haptic('success');
  saveAndRender();
  if (typeof fillSettingsForm === 'function') fillSettingsForm();
  showToast('PIN-код установлен');
}

function toggleBiometricSetting() {
  if (!state.settings.pinEnabled) {
    showToast('Сначала включите PIN-код');
    return;
  }
  if (state.settings.bioEnabled) {
    state.settings.bioEnabled = false;
    haptic('light');
    saveAndRender();
    if (typeof fillSettingsForm === 'function') fillSettingsForm();
    showToast('Биометрия отключена');
    return;
  }
  const bm = tg && tg.BiometricManager;
  if (!bm) {
    showToast('Биометрия доступна только в приложении Telegram');
    return;
  }
  const enableBio = () => {
    if (!bm.isBiometricAvailable) {
      showToast('FaceID / TouchID не поддерживается');
      return;
    }
    const finish = () => {
      state.settings.bioEnabled = true;
      haptic('success');
      saveAndRender();
      if (typeof fillSettingsForm === 'function') fillSettingsForm();
      showToast('FaceID / TouchID включён');
    };
    if (!bm.isAccessGranted) {
      bm.requestAccess({ reason: 'Быстрый вход в Life Tracker' }, granted => {
        if (granted) finish();
        else showToast('Доступ к биометрии отклонён');
      });
    } else {
      finish();
    }
  };
  if (!bm.isInited) bm.init(() => enableBio());
  else enableBio();
}

/* === ИТОГ ДНЯ ЗА 30 СЕКУНД === */
let dcSteps = [];
let dcIdx = 0;
let dcData = {};

function openDailyCheckin() {
  const dateKey = selectedDate || todayStr();
  dcSteps = [];
  if (isModuleEnabled('sleep')) dcSteps.push('sleep');
  if (isModuleEnabled('mood')) dcSteps.push('mood');
  if (isModuleEnabled('antihabits') && Array.isArray(state.antihabits) && state.antihabits.length) {
    dcSteps.push('antihabits');
  }
  dcSteps.push('note');

  const exSleep = (state.sleep || []).find(s => s.date === dateKey);
  const exMood = (state.moods || []).find(m => m.date === dateKey);

  const ahMap = {};
  (state.antihabits || []).forEach(ah => {
    const hadRelapse = (ah.relapses || []).some(r => r.date === dateKey);
    ahMap[ah.id] = hadRelapse ? 'relapse' : 'clean';
  });

  dcData = {
    date: dateKey,
    sleepHours: exSleep ? exSleep.hours : 7.5,
    sleepQuality: exSleep ? (exSleep.quality || 'Нормально') : 'Нормально',
    sleepChanged: !!exSleep,
    mood: exMood ? exMood.mood : 4,
    energy: exMood ? exMood.energy : 4,
    stress: exMood ? exMood.stress : 2,
    moodChanged: !!exMood,
    ahMap,
    note: ''
  };

  dcIdx = 0;
  renderDailyCheckinStep();
  document.getElementById('daily-checkin-modal').classList.add('open');
}

function closeDailyCheckin() {
  if (document.activeElement) { try { document.activeElement.blur(); } catch (e) {} }
  document.getElementById('daily-checkin-modal').classList.remove('open');
}

function setDcSleepHours(h) {
  dcData.sleepHours = h;
  dcData.sleepChanged = true;
  haptic('light');
  renderDailyCheckinStep();
}

function setDcSleepQual(q) {
  dcData.sleepQuality = q;
  dcData.sleepChanged = true;
  haptic('light');
  renderDailyCheckinStep();
}

function setDcMoodField(field, val) {
  dcData[field] = val;
  dcData.moodChanged = true;
  haptic('light');
  renderDailyCheckinStep();
}

function toggleDcAntihabit(ahId, status) {
  dcData.ahMap[ahId] = status;
  haptic('light');
  renderDailyCheckinStep();
}

function dcPrev() {
  if (dcIdx > 0) {
    dcIdx--;
    renderDailyCheckinStep();
  }
}

function dcNext() {
  if (dcSteps[dcIdx] === 'note') {
    const ta = document.getElementById('dc-note-input');
    if (ta) dcData.note = ta.value.trim();
  }
  if (dcIdx < dcSteps.length - 1) {
    dcIdx++;
    renderDailyCheckinStep();
  } else {
    dcFinish();
  }
}

function renderDailyCheckinStep() {
  const step = dcSteps[dcIdx];
  const stepEl = document.getElementById('dc-step-lbl');
  const bodyEl = document.getElementById('dc-body');
  const prevBtn = document.getElementById('dc-prev-btn');
  const nextBtn = document.getElementById('dc-next-btn');

  if (stepEl) stepEl.textContent = `Шаг ${dcIdx + 1} из ${dcSteps.length} • ${prettyDate(dcData.date)}`;
  if (prevBtn) prevBtn.style.display = dcIdx > 0 ? 'block' : 'none';
  if (nextBtn) nextBtn.textContent = dcIdx === dcSteps.length - 1 ? 'Сохранить итог ✓' : 'Далее →';

  if (!bodyEl) return;

  if (step === 'sleep') {
    const presets = [5, 6, 7, 7.5, 8, 9];
    const quals = ['Бодро', 'Нормально', 'Разбито'];
    bodyEl.innerHTML = `
      <div class="item-title" style="font-size:17px;margin-bottom:4px">🌙 Сколько вы спали?</div>
      <div class="item-sub" style="margin-bottom:12px">Выберите продолжительность и самочувствие</div>
      <div class="tag-picker">
        ${presets.map(h => `<button type="button" class="tag-pick ${dcData.sleepHours === h ? 'active' : ''}" style="${dcData.sleepHours === h ? 'background:var(--blue-glow);border-color:var(--blue);color:var(--blue)' : ''}" onclick="setDcSleepHours(${h})">${h} ч</button>`).join('')}
      </div>
      <span class="field-lbl">Самочувствие утром</span>
      <div class="seg col-3">
        ${quals.map(q => `<button type="button" class="${dcData.sleepQuality === q ? 'active' : ''}" onclick="setDcSleepQual('${q}')">${q}</button>`).join('')}
      </div>
    `;
  } else if (step === 'mood') {
    const emojis = ['😫', '😕', '😐', '🙂', '🤩'];
    bodyEl.innerHTML = `
      <div class="item-title" style="font-size:17px;margin-bottom:10px">🧠 Как прошло состояние?</div>
      <div class="field">
        <span class="field-lbl">Настроение</span>
        <div class="mood-scale">
          ${[1,2,3,4,5].map(v => `<button type="button" class="${dcData.mood === v ? 'active' : ''}" onclick="setDcMoodField('mood', ${v})"><span>${emojis[v-1]}</span><small>${v}</small></button>`).join('')}
        </div>
      </div>
      <div class="field">
        <span class="field-lbl">Энергия (1–5)</span>
        <div class="mood-scale">
          ${[1,2,3,4,5].map(v => `<button type="button" class="${dcData.energy === v ? 'active' : ''}" onclick="setDcMoodField('energy', ${v})">${v}</button>`).join('')}
        </div>
      </div>
      <div class="field">
        <span class="field-lbl">Стресс (1–5)</span>
        <div class="mood-scale stress">
          ${[1,2,3,4,5].map(v => `<button type="button" class="${dcData.stress === v ? 'active' : ''}" onclick="setDcMoodField('stress', ${v})">${v}</button>`).join('')}
        </div>
      </div>
    `;
  } else if (step === 'antihabits') {
    bodyEl.innerHTML = `
      <div class="item-title" style="font-size:17px;margin-bottom:4px">🛡️ Антипривычки</div>
      <div class="item-sub" style="margin-bottom:12px">День прошёл чисто?</div>
      ${(state.antihabits || []).map(ah => {
        const st = dcData.ahMap[ah.id] || 'clean';
        return `
          <div class="item">
            <div class="item-main"><div class="item-title" style="font-size:14px">${ah.icon || '🛡️'} ${esc(ah.title)}</div></div>
            <div style="display:flex;gap:6px">
              <button type="button" class="qdate-btn" style="${st === 'clean' ? 'background:var(--mint-glow);border-color:var(--mint);color:var(--mint)' : ''}" onclick="toggleDcAntihabit(${ah.id}, 'clean')">Чисто</button>
              <button type="button" class="qdate-btn" style="${st === 'relapse' ? 'background:var(--danger-soft);border-color:var(--danger);color:var(--danger)' : ''}" onclick="toggleDcAntihabit(${ah.id}, 'relapse')">Срыв</button>
            </div>
          </div>
        `;
      }).join('')}
    `;
  } else if (step === 'note') {
    bodyEl.innerHTML = `
      <div class="item-title" style="font-size:17px;margin-bottom:4px">📝 Главная мысль дня</div>
      <div class="item-sub" style="margin-bottom:10px">Сохранится в заметки за ${esc(prettyDate(dcData.date))} (можно оставить пустым)</div>
      <textarea id="dc-note-input" rows="4" placeholder="Что сегодня порадовало или запомнилось?">${esc(dcData.note)}</textarea>
    `;
  }
}

function dcFinish() {
  const dateKey = dcData.date;

  // 1. Сон
  if (dcSteps.includes('sleep') && dcData.sleepChanged) {
    if (!Array.isArray(state.sleep)) state.sleep = [];
    state.sleep = state.sleep.filter(s => s.date !== dateKey);
    state.sleep.unshift({
      id: Date.now() + 1,
      date: dateKey,
      hours: Number(dcData.sleepHours || 7.5),
      quality: dcData.sleepQuality || 'Нормально',
      bedTime: '',
      wakeTime: '',
      note: 'Итог дня'
    });
  }

  // 2. Состояние
  if (dcSteps.includes('mood') && dcData.moodChanged) {
    if (!Array.isArray(state.moods)) state.moods = [];
    state.moods.unshift({
      id: Date.now() + 2,
      date: dateKey,
      time: nowTimeStr(),
      mood: dcData.mood,
      energy: dcData.energy,
      stress: dcData.stress,
      tags: [],
      note: 'Итог дня'
    });
  }

  // 3. Антипривычки
  if (dcSteps.includes('antihabits')) {
    (state.antihabits || []).forEach(ah => {
      if (!Array.isArray(ah.relapses)) ah.relapses = [];
      const want = dcData.ahMap[ah.id];
      const hasRel = ah.relapses.some(r => r.date === dateKey);
      if (want === 'relapse' && !hasRel) {
        ah.relapses.unshift({ id: Date.now() + Math.floor(Math.random() * 999), date: dateKey, trigger: 'Итог дня', note: '' });
      } else if (want === 'clean' && hasRel) {
        ah.relapses = ah.relapses.filter(r => r.date !== dateKey);
      }
    });
  }

  // 4. Заметка
  if (dcData.note) {
    if (!Array.isArray(state.notes)) state.notes = [];
    state.notes.unshift({
      id: Date.now() + 4,
      date: dateKey,
      time: nowTimeStr(),
      text: dcData.note
    });
  }

  closeDailyCheckin();
  haptic('success');
  saveAndRender();
  showToast('Итог дня сохранён');
}