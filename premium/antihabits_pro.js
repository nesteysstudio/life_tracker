/* === АНТИПРИВЫЧКИ PRO: SOS-ТАЙМЕР ТЯГИ, ЯКОРЬ МОТИВАЦИИ, КОПИЛКА И НАГРАДА, КАРТА РИСКОВ, ВЕХИ, CSV (ПАПКА premium/) === */

const AHP_MILESTONES = [
  { days: 3,   label: '3 дня' },
  { days: 7,   label: '1 неделя' },
  { days: 14,  label: '2 недели' },
  { days: 30,  label: '1 месяц' },
  { days: 90,  label: '3 месяца' },
  { days: 180, label: 'Полгода' },
  { days: 365, label: '1 год' }
];

const LifeAntihabitsPro = {
  sos: {
    running: false,
    remainingSec: 180,
    durationSec: 180,
    timerId: null
  },

  isProActive() {
    return typeof LifePremium !== 'undefined' && LifePremium.isActive();
  },

  requirePro(featureName) {
    if (this.isProActive()) return true;
    if (typeof showToast === 'function') showToast(`${featureName} — доступно в Premium`);
    if (typeof openPremiumModal === 'function') openPremiumModal();
    return false;
  },

  ensureState() {
    if (typeof state === 'undefined' || !state) return;
    if (!Array.isArray(state.antihabits)) state.antihabits = [];
    if (!Array.isArray(state.ahProAnchors)) state.ahProAnchors = [];
    if (!state.ahProReward || typeof state.ahProReward !== 'object') {
      state.ahProReward = { title: '', target: 0 };
    }
    if (typeof state.ahProSosWins !== 'number') state.ahProSosWins = 0;
  },

  /* =========================================================
     1. SOS-РЕЖИМ «НАКРЫЛО / ХОЧУ СОРВАТЬСЯ» + ЯКОРЬ МОТИВАЦИИ
     ========================================================= */
  formatClock(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  },

  openSosModal() {
    if (!this.requirePro('SOS-режим от срыва')) return;
    this.ensureModals();
    this.ensureState();
    this.renderSosModalBody();
    document.getElementById('ahp-sos-modal').classList.add('open');
  },

  closeSosModal() {
    this.stopSosTimer(false);
    const el = document.getElementById('ahp-sos-modal');
    if (el) el.classList.remove('open');
  },

  startSosTimer(minutes) {
    this.stopSosTimer(false);
    const sec = Math.max(60, Math.round(minutes * 60));
    this.sos = {
      running: true,
      remainingSec: sec,
      durationSec: sec,
      timerId: setInterval(() => this.tickSosTimer(), 1000)
    };
    haptic('light');
    this.updateSosClockUI();
  },

  stopSosTimer(updateUi) {
    if (this.sos.timerId) clearInterval(this.sos.timerId);
    this.sos.timerId = null;
    this.sos.running = false;
    if (updateUi) this.updateSosClockUI();
  },

  tickSosTimer() {
    if (!this.sos.running) return;
    this.sos.remainingSec -= 1;
    if (this.sos.remainingSec <= 0) {
      this.sos.remainingSec = 0;
      this.stopSosTimer(false);
      haptic('success');
      showToast('🌊 Пик тяги прошёл! Нажмите «Отбил тягу!»');
    }
    this.updateSosClockUI();
  },

  updateSosClockUI() {
    const clockEl = document.getElementById('ahp-sos-clock');
    const stEl = document.getElementById('ahp-sos-status');
    if (clockEl) {
      clockEl.textContent = this.formatClock(this.sos.remainingSec);
      clockEl.classList.toggle('calm', this.sos.remainingSec === 0);
    }
    if (stEl) {
      if (this.sos.remainingSec === 0) stEl.textContent = 'Волна спала — ты справился!';
      else if (this.sos.running) stEl.textContent = 'Дыши ровно, не принимай решений пока идёт таймер';
      else stEl.textContent = 'Пик тяги длится 3–5 минут. Запусти таймер и пережди волну';
    }
  },

  recordSosVictory() {
    this.ensureState();
    state.ahProSosWins = Number(state.ahProSosWins || 0) + 1;
    this.closeSosModal();
    haptic('success');
    saveAndRender();
    showToast(`🛡️ Отбил тягу! Всего побед: ${state.ahProSosWins}`);
  },

  renderSosModalBody() {
    this.ensureState();
    const ancBox = document.getElementById('ahp-sos-anchors');
    if (ancBox) {
      const list = state.ahProAnchors || [];
      ancBox.innerHTML = list.length
        ? list.map((a, i) => `<div class="ahp-anchor-item"><span>${i + 1}. ${esc(a)}</span></div>`).join('')
        : '<div class="item-sub" style="margin-bottom:8px">Добавьте свои причины в блоке «Якорь мотивации», чтобы видеть их здесь в трудный момент.</div>';
    }
    this.updateSosClockUI();
  },

  /* =========================================================
     2. ЛИЧНЫЙ «ЯКОРЬ МОТИВАЦИИ»
     ========================================================= */
  openAnchorsModal() {
    if (!this.requirePro('Якорь мотивации')) return;
    this.ensureModals();
    this.ensureState();
    document.getElementById('ahp-anchor-input').value = '';
    this.renderAnchorsModalList();
    document.getElementById('ahp-anchors-modal').classList.add('open');
  },

  addAnchorFromModal() {
    this.ensureState();
    const inp = document.getElementById('ahp-anchor-input');
    const txt = (inp ? inp.value : '').trim();
    if (!txt) return showToast('Напишите причину');
    if (state.ahProAnchors.length >= 5) return showToast('Максимум 5 причин');
    state.ahProAnchors.push(txt.slice(0, 100));
    if (inp) inp.value = '';
    haptic('success');
    saveAndRender();
    this.renderAnchorsModalList();
    showToast('Причина добавлена');
  },

  removeAnchor(idx) {
    this.ensureState();
    state.ahProAnchors.splice(idx, 1);
    haptic('light');
    saveAndRender();
    this.renderAnchorsModalList();
  },

  renderAnchorsModalList() {
    const box = document.getElementById('ahp-anchors-list');
    if (!box) return;
    const list = state.ahProAnchors || [];
    box.innerHTML = list.length ? list.map((txt, idx) => `
      <div class="ahp-anchor-item">
        <span>${idx + 1}. ${esc(txt)}</span>
        <button type="button" class="del" onclick="LifeAntihabitsPro.removeAnchor(${idx})">×</button>
      </div>
    `).join('') : '<div class="item-sub">Пока пусто. Например: «Хочу больше энергии утром», «Экономлю на отпуск».</div>';
  },

  /* =========================================================
     3. КОПИЛКА И «НАГРАДА ЗА ЧИСТЫЕ ДНИ»
     ========================================================= */
  openRewardModal() {
    if (!this.requirePro('Награда за чистые дни')) return;
    this.ensureModals();
    this.ensureState();
    document.getElementById('ahp-rew-title').value = (state.ahProReward && state.ahProReward.title) || '';
    document.getElementById('ahp-rew-target').value = (state.ahProReward && state.ahProReward.target) || '';
    document.getElementById('ahp-reward-modal').classList.add('open');
  },

  saveRewardFromModal() {
    this.ensureState();
    const title = document.getElementById('ahp-rew-title').value.trim().slice(0, 40);
    const target = Math.max(0, parseFloat(document.getElementById('ahp-rew-target').value) || 0);
    state.ahProReward = { title, target };
    document.getElementById('ahp-reward-modal').classList.remove('open');
    haptic('success');
    saveAndRender();
    showToast(title && target > 0 ? `Награда «${title}» сохранена` : 'Награда очищена');
  },

  renderSavingsAndRewardCard(sum) {
    this.ensureState();
    const dailyTotal = (state.antihabits || []).reduce((a, ah) => a + Math.max(0, Number(ah.dailyCost || 0)), 0);
    const monthProj = Math.round(dailyTotal * 30);
    const yearProj = Math.round(dailyTotal * 365);

    const rew = state.ahProReward || { title: '', target: 0 };
    let rewHtml = '';
    if (rew.title && rew.target > 0) {
      const pct = Math.min(100, Math.round((sum.totalSaved / rew.target) * 100));
      const left = Math.max(0, rew.target - sum.totalSaved);
      const daysLeft = dailyTotal > 0 ? Math.ceil(left / dailyTotal) : null;
      rewHtml = `
        <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border)">
          <div class="bud-top" style="margin-bottom:5px">
            <span>🎁 ${esc(rew.title)}</span>
            <b>${fmtMoney(sum.totalSaved)} / ${fmtMoney(rew.target)} (${pct}%)</b>
          </div>
          <div class="mini-track" style="margin-bottom:4px"><div class="mini-fill" style="width:${pct}%;background:var(--mint)"></div></div>
          <div class="item-sub">${left === 0 ? '🎉 Награда заработана!' : ('Осталось ' + fmtMoney(left) + (daysLeft ? (' • ~' + daysLeft + ' дн.') : ''))}</div>
        </div>
      `;
    } else {
      rewHtml = `<div class="item-sub" style="margin-top:8px">Задайте конкретную награду (напр. кроссовки или наушники) — копилка покажет, сколько дней до неё осталось.</div>`;
    }

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:4px">
          <div class="item-title" style="font-size:15px">💰 Копилка и награда</div>
          <button type="button" class="link-btn" onclick="LifeAntihabitsPro.openRewardModal()">${rew.title ? 'Изменить' : '+ Награда'}</button>
        </div>
        <div class="ahp-grid-3">
          <div class="ahp-kpi-box">
            <div class="ahp-kpi-lbl">В месяц</div>
            <div class="ahp-kpi-val mint">${fmtMoney(monthProj)}</div>
            <div class="ahp-kpi-sub">прогноз 30д</div>
          </div>
          <div class="ahp-kpi-box">
            <div class="ahp-kpi-lbl">В год</div>
            <div class="ahp-kpi-val purple">${fmtMoney(yearProj)}</div>
            <div class="ahp-kpi-sub">прогноз 365д</div>
          </div>
          <div class="ahp-kpi-box">
            <div class="ahp-kpi-lbl">Отбито тяг</div>
            <div class="ahp-kpi-val amber">${state.ahProSosWins || 0}</div>
            <div class="ahp-kpi-sub">через SOS</div>
          </div>
        </div>
        ${rewHtml}
      </div>
    `;
  },

  /* =========================================================
     4. ВЕХИ И ДОСТИЖЕНИЯ (MILESTONES)
     ========================================================= */
  renderMilestonesCard(sum) {
    const cur = Number(sum.maxStreak || 0);
    const best = Number(sum.bestEver || 0);
    const next = AHP_MILESTONES.find(m => m.days > cur) || null;
    const prevDays = next
      ? (AHP_MILESTONES.filter(m => m.days <= cur).slice(-1)[0] || { days: 0 }).days
      : 365;
    const pct = next
      ? Math.max(0, Math.min(100, Math.round(((cur - prevDays) / Math.max(1, next.days - prevDays)) * 100)))
      : 100;

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:4px">
          <div>
            <div class="item-title" style="font-size:15px">🏅 Вехи и достижения</div>
            <div class="item-sub">${next ? ('До «' + next.label + '» осталось ' + (next.days - cur) + ' дн.') : 'Максимальная веха 1 год пройдена!'}</div>
          </div>
          <span class="item-sub"><b>${pct}%</b></span>
        </div>
        <div class="mini-track" style="margin-bottom:4px"><div class="mini-fill" style="width:${pct}%;background:var(--purple)"></div></div>
        <div class="ahp-miles-row">
          ${AHP_MILESTONES.map(m => {
            const done = best >= m.days;
            const isNext = next && next.days === m.days;
            return `<span class="ahp-mile-pill ${done ? 'done' : (isNext ? 'next' : '')}">${done ? '✓ ' : ''}${esc(m.label)}</span>`;
          }).join('')}
        </div>
      </div>
    `;
  },

  /* =========================================================
     5. КАРТА РИСКОВ: ОПАСНЫЕ ДНИ НЕДЕЛИ
     ========================================================= */
  renderRiskMapCard() {
    const allRelapses = [];
    (state.antihabits || []).forEach(ah => {
      (ah.relapses || []).forEach(r => { if (r && r.date) allRelapses.push(r); });
    });

    if (!allRelapses.length) {
      return `
        <div class="card">
          <div class="item-title" style="font-size:15px;margin-bottom:4px">⚠️ Карта рисков (дни недели)</div>
          <div class="item-sub">Срывов пока нет — отличный результат! Если они появятся, здесь покажем самые опасные дни недели.</div>
        </div>
      `;
    }

    // Порядок Пн..Вс (getDay(): 1,2,3,4,5,6,0)
    const order = [1, 2, 3, 4, 5, 6, 0];
    const counts = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    allRelapses.forEach(r => {
      const wd = parseDateKey(r.date).getDay();
      counts[wd] = (counts[wd] || 0) + 1;
    });

    const maxCnt = Math.max(...Object.values(counts), 1);
    const peakDays = order.filter(wd => counts[wd] === maxCnt && maxCnt > 0).map(wd => WEEKDAYS[wd]);

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:2px">
          <div>
            <div class="item-title" style="font-size:15px">⚠️ Карта рисков по дням недели</div>
            <div class="item-sub">Пик срывов: <b style="color:var(--danger)">${esc(peakDays.join(', '))}</b> (${maxCnt}×)</div>
          </div>
        </div>
        <div class="ahp-risk-bars">
          ${order.map(wd => {
            const c = counts[wd] || 0;
            const hPct = c > 0 ? Math.max(18, Math.round((c / maxCnt) * 100)) : 8;
            const cls = c === maxCnt && c > 0 ? 'peak' : (c > 0 ? 'hit' : '');
            return `
              <div class="ahp-rbar-col">
                <span class="ahp-rbar-val">${c > 0 ? c : ''}</span>
                <div class="ahp-rbar-fill ${cls}" style="height:${hPct}%"></div>
                <span class="ahp-rbar-lbl">${WEEKDAYS[wd]}</span>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  },

  /* =========================================================
     6. ЭКСПОРТ ЖУРНАЛА В CSV
     ========================================================= */
  openExportModal() {
    if (!this.requirePro('Экспорт антипривычек в CSV')) return;
    this.ensureModals();
    document.getElementById('ahp-export-modal').classList.add('open');
  },

  buildCsv() {
    const escCsv = v => {
      const s = String(v === undefined || v === null ? '' : v);
      return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };

    const lines = [
      ['Антипривычка', 'Старт', 'Текущая серия (дн)', 'Рекорд (дн)', 'Чистых дней', 'Срывов', 'Сэкономлено (₽)'].join(';')
    ];
    (state.antihabits || []).forEach(ah => {
      const st = calcAntihabitStats(ah);
      lines.push([
        escCsv(ah.title || ''),
        escCsv(ah.startDate || ''),
        escCsv(st.currentStreak),
        escCsv(st.bestStreak),
        escCsv(st.totalCleanDays),
        escCsv(st.totalRelapses),
        escCsv(st.savedMoney)
      ].join(';'));
    });

    lines.push('');
    lines.push(['Дата срыва', 'Антипривычка', 'Триггер', 'Заметка'].join(';'));
    (state.antihabits || []).forEach(ah => {
      (ah.relapses || []).forEach(r => {
        lines.push([
          escCsv(r.date || ''),
          escCsv(ah.title || ''),
          escCsv(r.trigger || ''),
          escCsv(r.note || '')
        ].join(';'));
      });
    });

    return '\uFEFF' + lines.join('\r\n');
  },

  downloadCsv() {
    const csv = this.buildCsv();
    const fileName = 'life_tracker_antihabits.csv';
    try {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      showToast(`Файл ${fileName} скачан`);
    } catch (e) {
      this.copyCsv();
    }
  },

  copyCsv() {
    const csv = this.buildCsv().replace(/^\uFEFF/, '');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(csv)
        .then(() => showToast('CSV скопирован в буфер обмена'))
        .catch(() => showToast('Не удалось скопировать CSV'));
    } else {
      showToast('Буфер обмена недоступен');
    }
  },

  /* =========================================================
     ОБЩИЙ РЕНДЕР ВСЕХ PRO-БЛОКОВ В СФЕРЕ АНТИПРИВЫЧКИ
     ========================================================= */
  renderProSections(sum) {
    this.ensureState();
    if (!this.isProActive()) {
      return `
        <button type="button" class="ahp-teaser" onclick="LifeAntihabitsPro.requirePro('Антипривычки PRO')">
          <div>
            <div class="item-title" style="font-size:14px">🛡️ Антипривычки PRO: SOS-таймер, награда и риски <span class="ahp-pro-pill">PRO</span></div>
            <div class="item-sub">Волна тяги 3/5 мин, якорь мотивации, вехи, карта дней риска и CSV</div>
          </div>
          <span class="set-menu-arr">🔒</span>
        </button>
      `;
    }

    return `
      <div class="ahp-top-actions">
        <button type="button" class="ahp-sos-btn" onclick="LifeAntihabitsPro.openSosModal()">🆘 Накрыло (SOS)</button>
        <button type="button" class="qdate-btn" onclick="LifeAntihabitsPro.openAnchorsModal()">⚓ Якорь (${(state.ahProAnchors || []).length})</button>
        <button type="button" class="qdate-btn" style="color:var(--mint);border-color:var(--mint)" onclick="LifeAntihabitsPro.openExportModal()">📥 CSV</button>
      </div>
      ${this.renderSavingsAndRewardCard(sum)}
      ${this.renderMilestonesCard(sum)}
      ${this.renderRiskMapCard()}
    `;
  },

  /* =========================================================
     ДИНАМИЧЕСКИЕ МОДАЛКИ PRO
     ========================================================= */
  ensureModals() {
    if (document.getElementById('ahp-sos-modal')) return;
    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <!-- SOS-модалка -->
      <div class="modal-bg" id="ahp-sos-modal" onclick="if(event.target===this) LifeAntihabitsPro.closeSosModal()">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">🆘 Переждать волну тяги</div>
            <button type="button" class="del" onclick="LifeAntihabitsPro.closeSosModal()">×</button>
          </div>
          <div class="ahp-sos-timer-box">
            <div class="item-sub" id="ahp-sos-status" style="margin:0">Пик тяги длится 3–5 минут</div>
            <div class="ahp-sos-clock" id="ahp-sos-clock">03:00</div>
            <div class="row" style="margin-top:8px;margin-bottom:0">
              <button type="button" class="qdate-btn" style="flex:1" onclick="LifeAntihabitsPro.startSosTimer(3)">Старт 3 мин</button>
              <button type="button" class="qdate-btn" style="flex:1" onclick="LifeAntihabitsPro.startSosTimer(5)">Старт 5 мин</button>
            </div>
          </div>

          <div class="ahp-sos-steps">
            <b>Пока идёт таймер:</b><br>
            1. Выпей стакан холодной воды.<br>
            2. Смени комнату или выйди на воздух на 2 минуты.<br>
            3. Сделай 5 медленных глубоких выдохов.
          </div>

          <span class="field-lbl">⚓ Зачем я держусь</span>
          <div id="ahp-sos-anchors" style="margin-bottom:12px"></div>

          <button type="button" class="btn-blue" onclick="LifeAntihabitsPro.recordSosVictory()">🛡️ Отбил тягу!</button>
        </div>
      </div>

      <!-- Якорь мотивации -->
      <div class="modal-bg" id="ahp-anchors-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">⚓ Мой якорь мотивации</div>
            <button type="button" class="del" onclick="document.getElementById('ahp-anchors-modal').classList.remove('open')">×</button>
          </div>
          <div class="item-sub" style="margin-bottom:10px">Эти причины автоматически появятся в SOS-окне, когда захочется сорваться.</div>
          <div class="row" style="margin-bottom:12px">
            <input id="ahp-anchor-input" type="text" placeholder="Зачем я держусь?" onkeydown="if(event.key==='Enter') LifeAntihabitsPro.addAnchorFromModal()">
            <button type="button" class="qdate-btn active" onclick="LifeAntihabitsPro.addAnchorFromModal()">+ Добавить</button>
          </div>
          <div id="ahp-anchors-list"></div>
        </div>
      </div>

      <!-- Награда за чистые дни -->
      <div class="modal-bg" id="ahp-reward-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">🎁 Награда за чистые дни</div>
            <button type="button" class="del" onclick="document.getElementById('ahp-reward-modal').classList.remove('open')">×</button>
          </div>
          <div class="field">
            <label class="field-lbl" for="ahp-rew-title">На что копим экономией?</label>
            <input id="ahp-rew-title" type="text" placeholder="Напр. Новые кроссовки, Наушники">
          </div>
          <div class="field">
            <label class="field-lbl" for="ahp-rew-target">Стоимость награды, ₽</label>
            <input id="ahp-rew-target" type="number" inputmode="decimal" placeholder="12000">
          </div>
          <button type="button" class="btn-blue" onclick="LifeAntihabitsPro.saveRewardFromModal()">Сохранить награду</button>
        </div>
      </div>

      <!-- Экспорт CSV -->
      <div class="modal-bg" id="ahp-export-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">📥 Экспорт антипривычек (CSV)</div>
            <button type="button" class="del" onclick="document.getElementById('ahp-export-modal').classList.remove('open')">×</button>
          </div>
          <div class="item-sub" style="margin-bottom:12px">Сводка по сериям, экономии и полная история срывов (UTF-8 для Excel и Google Таблиц).</div>
          <div class="row" style="margin-bottom:0">
            <button type="button" class="btn-blue" style="flex:1;margin-bottom:0" onclick="LifeAntihabitsPro.downloadCsv()">Скачать .csv</button>
            <button type="button" class="btn-ghost" style="flex:1;margin-bottom:0" onclick="LifeAntihabitsPro.copyCsv()">Скопировать</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
  }
};
