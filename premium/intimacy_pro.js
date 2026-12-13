/* === СЕКС (18+) PRO: ТРЕНДЫ 30/90/ВСЁ, ЛУЧШИЕ СЦЕНАРИИ 5★, ЗАЩИТА И ПАРТНЁРЫ, CSV === */

const LifeIntimacyPro = {
  rangeDays: 90, // 30 | 90 | 0 (всё время)

  isProActive() {
    return typeof LifePremium !== 'undefined' && LifePremium.isActive();
  },

  requirePro(featureName) {
    if (this.isProActive()) return true;
    if (typeof showToast === 'function') showToast(`${featureName} — доступно в Premium`);
    if (typeof openPremiumModal === 'function') openPremiumModal();
    return false;
  },

  setRange(days) {
    this.rangeDays = days;
    if (typeof renderIntimacySphere === 'function') renderIntimacySphere();
  },

  getScopedList() {
    const all = Array.isArray(state.intimacy) ? state.intimacy : [];
    if (!this.rangeDays) return all;
    const cutoff = shiftDateKey(todayStr(), -this.rangeDays);
    return all.filter(x => (x.date || '') >= cutoff);
  },

  renderTrendsCard(list) {
    const count = list.length;
    const orgCount = list.filter(x => x.orgasm !== false).length;
    const orgPct = count ? Math.round((orgCount / count) * 100) : 0;
    const avgRating = count ? (list.reduce((a, x) => a + Number(x.rating || 5), 0) / count).toFixed(1) : '—';
    const durItems = list.filter(x => Number(x.duration || 0) > 0);
    const avgDur = durItems.length ? Math.round(durItems.reduce((a, x) => a + Number(x.duration || 0), 0) / durItems.length) : 0;

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:4px">
          <div class="item-title" style="font-size:15px">📈 Аналитика и тренды</div>
          <div class="seg col-3" style="width:auto;margin:0">
            <button type="button" style="padding:4px 7px;font-size:11px" class="${this.rangeDays === 30 ? 'active' : ''}" onclick="LifeIntimacyPro.setRange(30)">30д</button>
            <button type="button" style="padding:4px 7px;font-size:11px" class="${this.rangeDays === 90 ? 'active' : ''}" onclick="LifeIntimacyPro.setRange(90)">90д</button>
            <button type="button" style="padding:4px 7px;font-size:11px" class="${this.rangeDays === 0 ? 'active' : ''}" onclick="LifeIntimacyPro.setRange(0)">Всё</button>
          </div>
        </div>
        <div class="inp-grid-3">
          <div class="inp-kpi-box">
            <div class="inp-kpi-lbl">Записей</div>
            <div class="inp-kpi-val purple">${count}</div>
            <div class="inp-kpi-sub">ср. ${avgDur ? (avgDur + ' мин') : '—'}</div>
          </div>
          <div class="inp-kpi-box">
            <div class="inp-kpi-lbl">Оргазм</div>
            <div class="inp-kpi-val mint">${orgPct}%</div>
            <div class="inp-kpi-sub">${orgCount} из ${count}</div>
          </div>
          <div class="inp-kpi-box">
            <div class="inp-kpi-lbl">Рейтинг</div>
            <div class="inp-kpi-val amber">★ ${avgRating}</div>
            <div class="inp-kpi-sub">из 5.0</div>
          </div>
        </div>
      </div>
    `;
  },

  renderBestScenariosCard(list) {
    if (list.length < 2) {
      return `
        <div class="card">
          <div class="item-title" style="font-size:15px;margin-bottom:4px">🔥 Лучшие сценарии (5★)</div>
          <div class="item-sub">Добавьте минимум 2 записи с тегами и местами — покажем, что даёт максимальную оценку.</div>
        </div>
      `;
    }

    const best = list.filter(x => Number(x.rating || 0) >= 5);
    const src = best.length ? best : list;

    const countTop = (arr) => {
      const m = new Map();
      arr.forEach(v => { if (v) m.set(v, (m.get(v) || 0) + 1); });
      return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
    };

    const topPlaces = countTop(src.map(x => x.place)).slice(0, 3);
    const topTags = countTop(src.reduce((a, x) => a.concat(x.tags || []), [])).slice(0, 5);
    const topDays = countTop(list.map(x => x.date ? WEEKDAYS[parseDateKey(x.date).getDay()] : '')).slice(0, 2);

    return `
      <div class="card">
        <div class="item-title" style="font-size:15px;margin-bottom:6px">🔥 Карта лучших сценариев</div>
        <div class="inp-row-stat">
          <span class="item-sub" style="margin:0">Топ места (5★)</span>
          <b>${topPlaces.length ? esc(topPlaces.map(x => x[0]).join(', ')) : '—'}</b>
        </div>
        <div class="inp-row-stat">
          <span class="item-sub" style="margin:0">Пиковые дни недели</span>
          <b>${topDays.length ? esc(topDays.map(x => `${x[0]} (${x[1]}×)`).join(', ')) : '—'}</b>
        </div>
        ${topTags.length ? `
          <div style="margin-top:8px">
            <div class="item-sub" style="margin-bottom:5px">Теги на 5★</div>
            <div class="sp-muscle-pills">
              ${topTags.map(([t, c]) => `<span class="sp-mpill hit">${esc(t)} · ${c}</span>`).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;
  },

  renderPartnersAndProtectionCard(list) {
    const partnerRecs = list.filter(x => x.mode !== 'solo');
    if (!partnerRecs.length) return '';

    const pMap = new Map();
    partnerRecs.forEach(x => {
      const n = String(x.partner || '').trim();
      if (!n) return;
      const cur = pMap.get(n) || { count: 0, sumR: 0 };
      cur.count += 1;
      cur.sumR += Number(x.rating || 5);
      pMap.set(n, cur);
    });
    const partners = Array.from(pMap.entries()).sort((a, b) => b[1].count - a[1].count).slice(0, 5);

    const protMap = new Map();
    partnerRecs.forEach(x => {
      const pObj = typeof INT_PROTECTIONS !== 'undefined' ? INT_PROTECTIONS.find(p => p.id === x.protection) : null;
      const lbl = pObj ? pObj.label : (x.protection || 'Другое');
      protMap.set(lbl, (protMap.get(lbl) || 0) + 1);
    });
    const prots = Array.from(protMap.entries()).sort((a, b) => b[1] - a[1]);

    return `
      <div class="card">
        <div class="item-title" style="font-size:15px;margin-bottom:6px">🛡️ Защита и формат</div>
        ${prots.map(([lbl, cnt]) => `
          <div class="inp-row-stat">
            <span>${esc(lbl)}</span>
            <b>${cnt}× (${Math.round((cnt / partnerRecs.length) * 100)}%)</b>
          </div>
        `).join('')}
        ${partners.length ? `
          <div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border)">
            <div class="item-sub" style="margin-bottom:4px">По партнёрам</div>
            ${partners.map(([name, info]) => `
              <div class="inp-row-stat">
                <span>${esc(name)}</span>
                <b>${info.count}× • ★ ${(info.sumR / info.count).toFixed(1)}</b>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;
  },

  downloadCsv() {
    if (!this.requirePro('Экспорт в CSV')) return;
    const escCsv = v => {
      const s = String(v === undefined || v === null ? '' : v);
      return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const rows = (state.intimacy || []).slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    const lines = [['Дата', 'Время', 'Формат', 'Партнёр', 'Защита', 'Оргазм', 'Мин', 'Оценка', 'Место', 'Теги', 'Заметка'].join(';')];
    rows.forEach(x => {
      const pObj = typeof INT_PROTECTIONS !== 'undefined' ? INT_PROTECTIONS.find(p => p.id === x.protection) : null;
      lines.push([
        escCsv(x.date || ''),
        escCsv(x.time || ''),
        escCsv(x.mode === 'solo' ? 'Соло' : 'С партнёром'),
        escCsv(x.partner || ''),
        escCsv(pObj ? pObj.label : (x.protection || '')),
        escCsv(x.orgasm !== false ? 'Да' : 'Нет'),
        escCsv(x.duration || 0),
        escCsv(x.rating || 5),
        escCsv(x.place || ''),
        escCsv(Array.isArray(x.tags) ? x.tags.join(', ') : ''),
        escCsv(x.note || '')
      ].join(';'));
    });
    const csv = '\uFEFF' + lines.join('\r\n');
    try {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'life_tracker_intimacy.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      showToast('Файл life_tracker_intimacy.csv скачан');
    } catch (e) {
      showToast('Не удалось скачать CSV');
    }
  },

  renderProSections() {
    if (!this.isProActive()) {
      return `
        <button type="button" class="inp-teaser" onclick="LifeIntimacyPro.requirePro('Секс PRO')">
          <div>
            <div class="item-title" style="font-size:14px">💜 Секс PRO: тренды, сценарии 5★ и CSV <span class="inp-pro-pill">PRO</span></div>
            <div class="item-sub">Аналитика за 30/90д, топ-места и теги, сводка по защите и экспорт</div>
          </div>
          <span class="set-menu-arr">🔒</span>
        </button>
      `;
    }

    const list = this.getScopedList();
    return `
      <div style="margin-bottom:10px">
        <button type="button" class="qdate-btn" style="width:100%;color:var(--mint);border-color:var(--mint);padding:8px" onclick="LifeIntimacyPro.downloadCsv()">📥 Экспорт журнала в CSV</button>
      </div>
      ${this.renderTrendsCard(list)}
      ${this.renderBestScenariosCard(list)}
      ${this.renderPartnersAndProtectionCard(list)}
    `;
  }
};
