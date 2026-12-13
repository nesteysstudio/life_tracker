/* === ПИТАНИЕ PRO: КОПИРОВАНИЕ ДНЯ/ПРИЁМА, РЕЦЕПТЫ, КАЛОРИЙНАЯ КОПИЛКА, ДОБОР БЖУ, РАСПРЕДЕЛЕНИЕ, CSV (ПАПКА premium/) === */

const NP_MEAL_COLORS = {
  breakfast: '#74d99f',
  lunch:     '#f3a953',
  dinner:    '#3b82f6',
  snack:     '#a855f7'
};

const LifeNutritionPro = {
  bankDays: 7,             // 7 | 30
  draftIngredients: [],    // для конструктора рецептов
  recipeSearchHits: [],
  suggCache: [],

  isProActive() {
    return typeof LifePremium !== 'undefined' && LifePremium.isActive();
  },

  requirePro(featureName) {
    if (this.isProActive()) return true;
    if (typeof showToast === 'function') showToast(`${featureName} — доступно в Premium`);
    if (typeof openPremiumModal === 'function') openPremiumModal();
    return false;
  },

  escJs(s) {
    return String(s || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  },

  ensureState() {
    if (typeof state === 'undefined' || !state) return;
    if (!Array.isArray(state.nutrition)) state.nutrition = [];
    if (!Array.isArray(state.customFoods)) state.customFoods = [];
    if (!Array.isArray(state.nutritionRecipes)) state.nutritionRecipes = [];
  },

  getCurrentWeightKg() {
    const lastW = (state.metrics || []).find(m => String(m.name || '').toLowerCase() === 'вес');
    const w = lastW ? parseFloat(lastW.value) : parseFloat(state.settings && state.settings.weight);
    return (w && w > 25 && w < 300) ? w : null;
  },

  /* =========================================================
     1. КОПИРОВАНИЕ ВЧЕРАШНЕГО ДНЯ ИЛИ ПРИЁМА ПИЩИ В 1 ТАП
     ========================================================= */
  getYesterdayKey() {
    return shiftDateKey(selectedDate || todayStr(), -1);
  },

  hasYesterdayMeal(mealId) {
    if (!this.isProActive()) return false;
    const prevKey = this.getYesterdayKey();
    return (state.nutrition || []).some(n => n.date === prevKey && n.meal === mealId);
  },

  copyYesterdayMeal(mealId) {
    if (!this.requirePro('Копирование приёма пищи')) return;
    this.ensureState();
    const prevKey = this.getYesterdayKey();
    const targetKey = selectedDate || todayStr();
    const src = (state.nutrition || []).filter(n => n.date === prevKey && n.meal === mealId);
    if (!src.length) return showToast('Вчера в этом приёме пищи записей не было');

    src.forEach((it, idx) => {
      state.nutrition.unshift({
        id: Date.now() + idx + Math.floor(Math.random() * 1000),
        date: targetKey,
        meal: it.meal,
        name: it.name,
        amount: it.amount,
        unit: it.unit,
        kcal: it.kcal,
        p: it.p,
        f: it.f,
        c: it.c
      });
    });

    haptic('success');
    saveAndRender();
    showToast(`Скопировано позиций: ${src.length}`);
  },

  copyYesterdayDay() {
    if (!this.requirePro('Копирование вчерашнего дня')) return;
    this.ensureState();
    const prevKey = this.getYesterdayKey();
    const targetKey = selectedDate || todayStr();
    const src = (state.nutrition || []).filter(n => n.date === prevKey);
    if (!src.length) return showToast('За предыдущий день записей нет');

    const already = (state.nutrition || []).some(n => n.date === targetKey);
    if (already && !confirm(`Добавить ${src.length} записей из ${prettyDate(prevKey)} к текущему дню?`)) {
      return;
    }

    src.forEach((it, idx) => {
      state.nutrition.unshift({
        id: Date.now() + idx + Math.floor(Math.random() * 1000),
        date: targetKey,
        meal: it.meal,
        name: it.name,
        amount: it.amount,
        unit: it.unit,
        kcal: it.kcal,
        p: it.p,
        f: it.f,
        c: it.c
      });
    });

    haptic('success');
    saveAndRender();
    showToast(`Вчерашний день скопирован (+${src.length} поз.)`);
  },

  /* =========================================================
     2. КОНСТРУКТОР СВОИХ БЛЮД И РЕЦЕПТОВ
     ========================================================= */
  openRecipesModal() {
    if (!this.requirePro('Конструктор рецептов')) return;
    if (typeof ensureFoodDbLoaded === 'function') ensureFoodDbLoaded();
    this.ensureModals();
    this.ensureState();
    this.draftIngredients = [];
    this.recipeSearchHits = [];
    document.getElementById('npr-name').value = '';
    document.getElementById('npr-servings').value = '2';
    document.getElementById('npr-yield').value = '';
    document.getElementById('npr-search').value = '';
    this.renderRecipeBuilderState();
    this.renderSavedRecipesList();
    document.getElementById('np-recipes-modal').classList.add('open');
  },

  searchRecipeIngredient() {
    const inp = document.getElementById('npr-search');
    const box = document.getElementById('npr-search-res');
    if (!inp || !box) return;
    const rawQ = inp.value.trim();
    const q = typeof normFoodText === 'function' ? normFoodText(rawQ) : rawQ.toLowerCase();
    if (q.length < 2) {
      box.style.display = 'none';
      this.recipeSearchHits = [];
      return;
    }

    const catalog = typeof getLocalFoodCatalog === 'function' ? getLocalFoodCatalog() : [];
    const words = q.split(/\s+/).filter(Boolean);
    const hits = [];
    for (let i = 0; i < catalog.length && hits.length < 10; i++) {
      const it = catalog[i];
      const hay = it._blob || String(it.name || '').toLowerCase();
      if (words.every(w => hay.includes(w))) hits.push(it);
    }
    this.recipeSearchHits = hits;
    box.style.display = 'block';
    box.innerHTML = hits.length ? hits.map((it, idx) => `
      <div class="item" style="padding:6px 0;cursor:pointer" onclick="LifeNutritionPro.pickRecipeIngredient(${idx})">
        <div class="item-main">
          <div class="item-title" style="font-size:13px">${esc(it.name)}</div>
          <div class="item-sub">${it.kcal} ккал / 100 ${esc(it.unit)} • Б ${it.p} Ж ${it.f} У ${it.c}</div>
        </div>
        <span style="color:var(--mint);font-weight:800;font-size:16px">+</span>
      </div>
    `).join('') : '<div class="item-sub" style="padding:6px 0">Ничего не найдено в базе</div>';
  },

  pickRecipeIngredient(idx) {
    const item = this.recipeSearchHits[idx];
    if (!item) return;
    const rawAmt = prompt(`Сколько «${item.name}» добавить в рецепт (${item.unit})?`, String(item.defPortion || 100));
    if (rawAmt === null) return;
    const amt = parseFloat(rawAmt.replace(',', '.'));
    if (!amt || amt <= 0) return showToast('Укажите корректный вес');

    this.draftIngredients.push({
      name: item.name,
      amount: amt,
      unit: item.unit || 'г',
      kcal100: Number(item.kcal || 0),
      p100: Number(item.p || 0),
      f100: Number(item.f || 0),
      c100: Number(item.c || 0)
    });

    const inp = document.getElementById('npr-search');
    const box = document.getElementById('npr-search-res');
    if (inp) inp.value = '';
    if (box) box.style.display = 'none';
    this.renderRecipeBuilderState();
  },

  removeDraftIngredient(idx) {
    this.draftIngredients.splice(idx, 1);
    this.renderRecipeBuilderState();
  },

  calcDraftRecipeTotals() {
    let rawWeight = 0, kcal = 0, p = 0, f = 0, c = 0;
    this.draftIngredients.forEach(ing => {
      const mult = ing.amount / 100;
      rawWeight += ing.amount;
      kcal += ing.kcal100 * mult;
      p += ing.p100 * mult;
      f += ing.f100 * mult;
      c += ing.c100 * mult;
    });
    const yieldInp = parseFloat((document.getElementById('npr-yield') || {}).value);
    const totalWeight = (yieldInp && yieldInp > 0) ? yieldInp : Math.max(1, Math.round(rawWeight));
    const servings = Math.max(1, parseInt((document.getElementById('npr-servings') || {}).value, 10) || 1);
    const k100 = totalWeight > 0 ? Math.round((kcal / totalWeight) * 100) : 0;
    const p100 = totalWeight > 0 ? Number(((p / totalWeight) * 100).toFixed(1)) : 0;
    const f100 = totalWeight > 0 ? Number(((f / totalWeight) * 100).toFixed(1)) : 0;
    const c100 = totalWeight > 0 ? Number(((c / totalWeight) * 100).toFixed(1)) : 0;

    return {
      rawWeight: Math.round(rawWeight),
      totalWeight: Math.round(totalWeight),
      servings,
      servWeight: Math.round(totalWeight / servings),
      kcalTotal: Math.round(kcal),
      kcal100: k100, p100, f100, c100,
      kcalServ: Math.round(kcal / servings),
      pServ: Number((p / servings).toFixed(1)),
      fServ: Number((f / servings).toFixed(1)),
      cServ: Number((c / servings).toFixed(1))
    };
  },

  renderRecipeBuilderState() {
    const listBox = document.getElementById('npr-ing-list');
    const prevBox = document.getElementById('npr-preview');
    if (listBox) {
      listBox.innerHTML = this.draftIngredients.length ? this.draftIngredients.map((ing, idx) => `
        <div class="np-ing-row">
          <span><b>${esc(ing.name)}</b> • ${ing.amount} ${esc(ing.unit)} (${Math.round(ing.kcal100 * ing.amount / 100)} ккал)</span>
          <button type="button" class="del" onclick="LifeNutritionPro.removeDraftIngredient(${idx})">×</button>
        </div>
      `).join('') : '<div class="item-sub" style="margin-bottom:8px">Найдите ингредиенты выше — соберём КБЖУ автоматически.</div>';
    }
    if (prevBox) {
      if (!this.draftIngredients.length) {
        prevBox.innerHTML = '';
      } else {
        const t = this.calcDraftRecipeTotals();
        prevBox.innerHTML = `
          <div class="np-grid-2" style="margin-bottom:10px">
            <div class="np-kpi-box">
              <div class="np-kpi-lbl">На 100 г готового</div>
              <div class="np-kpi-val mint">${t.kcal100} ккал</div>
              <div class="np-kpi-sub">Б ${t.p100} • Ж ${t.f100} • У ${t.c100}</div>
            </div>
            <div class="np-kpi-box">
              <div class="np-kpi-lbl">1 порция (~${t.servWeight} г)</div>
              <div class="np-kpi-val amber">${t.kcalServ} ккал</div>
              <div class="np-kpi-sub">Б ${t.pServ} • Ж ${t.fServ} • У ${t.cServ}</div>
            </div>
          </div>
        `;
      }
    }
  },

  saveRecipeFromModal() {
    this.ensureState();
    const name = document.getElementById('npr-name').value.trim().slice(0, 42);
    if (!name) return showToast('Введите название блюда');
    if (!this.draftIngredients.length) return showToast('Добавьте хотя бы один ингредиент');

    const t = this.calcDraftRecipeTotals();
    const recipe = {
      id: Date.now(),
      name,
      servings: t.servings,
      totalWeight: t.totalWeight,
      servWeight: t.servWeight,
      ingredients: this.draftIngredients.slice(),
      kcal100: t.kcal100, p100: t.p100, f100: t.f100, c100: t.c100,
      kcalServ: t.kcalServ, pServ: t.pServ, fServ: t.fServ, cServ: t.cServ
    };

    state.nutritionRecipes.unshift(recipe);

    // Также добавляем в «Мою базу еды», чтобы искалось в обычном поиске
    state.customFoods = state.customFoods.filter(x => (typeof normFoodText === 'function' ? normFoodText(x.name) : x.name.toLowerCase()) !== (typeof normFoodText === 'function' ? normFoodText(name) : name.toLowerCase()));
    state.customFoods.unshift({
      name,
      kcal: t.kcal100,
      p: t.p100,
      f: t.f100,
      c: t.c100,
      defPortion: t.servWeight,
      unit: 'г',
      portionLabel: `1 порция (${t.servWeight} г)`,
      isLiquid: false
    });
    if (typeof foodSearchIndexCache !== 'undefined') foodSearchIndexCache = null;

    this.draftIngredients = [];
    document.getElementById('npr-name').value = '';
    document.getElementById('npr-yield').value = '';
    haptic('success');
    saveAndRender();
    this.renderRecipeBuilderState();
    this.renderSavedRecipesList();
    showToast(`Рецепт «${name}» сохранён`);
  },

  addRecipeToDiary(recipeId) {
    if (!this.requirePro('Конструктор рецептов')) return;
    this.ensureState();
    const r = (state.nutritionRecipes || []).find(x => x.id === recipeId);
    if (!r) return;
    const h = new Date().getHours();
    const meal = h < 11 ? 'breakfast' : (h < 16 ? 'lunch' : (h < 21 ? 'dinner' : 'snack'));
    state.nutrition.unshift({
      id: Date.now() + Math.floor(Math.random() * 1000),
      date: selectedDate || todayStr(),
      meal,
      name: r.name,
      amount: r.servWeight || 200,
      unit: 'г',
      kcal: r.kcalServ,
      p: r.pServ,
      f: r.fServ,
      c: r.cServ
    });
    haptic('success');
    saveAndRender();
    showToast(`+${r.name} (1 порция, ${r.kcalServ} ккал)`);
  },

  deleteRecipe(recipeId) {
    this.ensureState();
    state.nutritionRecipes = (state.nutritionRecipes || []).filter(x => x.id !== recipeId);
    haptic('light');
    saveAndRender();
    this.renderSavedRecipesList();
  },

  renderSavedRecipesList() {
    const box = document.getElementById('npr-saved-list');
    if (!box) return;
    const list = state.nutritionRecipes || [];
    box.innerHTML = list.length ? list.map(r => `
      <div class="np-recipe-card">
        <div class="item" style="padding:0;border:none">
          <div class="item-main">
            <div class="item-title" style="font-size:14px">🍽 ${esc(r.name)}</div>
            <div class="item-sub">1 порция (${r.servWeight} г): <b>${r.kcalServ} ккал</b> • Б ${r.pServ} Ж ${r.fServ} У ${r.cServ}</div>
          </div>
          <div style="display:flex;align-items:center;gap:4px">
            <button type="button" class="qdate-btn active" onclick="LifeNutritionPro.addRecipeToDiary(${r.id})">+ 1 порц.</button>
            <button type="button" class="del" onclick="LifeNutritionPro.deleteRecipe(${r.id})">×</button>
          </div>
        </div>
      </div>
    `).join('') : '<div class="item-sub" style="padding:6px 0">Сохранённых рецептов пока нет</div>';
  },

  /* =========================================================
     3. НЕДЕЛЬНЫЙ БАЛАНС, КАЛОРИЙНАЯ КОПИЛКА (7 / 30 ДН.) И БЕЛОК Г/КГ
     ========================================================= */
  setBankDays(n) {
    this.bankDays = n;
    if (typeof renderNutritionSphere === 'function') renderNutritionSphere();
  },

  renderCalorieBankCard(targets) {
    const keys = getLastNDays(this.bankDays).reverse();
    const includeBurned = !!(state.settings && state.settings.nutritionIncludeBurned);
    const weightKg = this.getCurrentWeightKg();

    let loggedDays = 0;
    let totalKcal = 0;
    let totalGoal = 0;
    let totalP = 0;

    const bars = keys.map(k => {
      const s = getDayNutritionSummary(k);
      const sp = (includeBurned && typeof getDaySportSummary === 'function') ? getDaySportSummary(k).kcal : 0;
      const goal = targets.kcal + sp;
      const kVal = Math.round(s.kcal);
      if (kVal > 0) {
        loggedDays++;
        totalKcal += kVal;
        totalGoal += goal;
        totalP += s.p;
      }
      const d = parseDateKey(k);
      return {
        date: k,
        lbl: this.bankDays === 7 ? WEEKDAYS[d.getDay()] : (d.getDate() % 5 === 0 ? String(d.getDate()) : ''),
        kcal: kVal,
        goal
      };
    });

    const bankBalance = totalGoal - totalKcal; // > 0 = запас в копилке, < 0 = перебор
    const avgKcal = loggedDays > 0 ? Math.round(totalKcal / loggedDays) : 0;
    const avgP = loggedDays > 0 ? (totalP / loggedDays) : 0;
    const proteinPerKg = (weightKg && loggedDays > 0) ? Number((avgP / weightKg).toFixed(2)) : null;

    const maxK = Math.max(targets.kcal * 1.15, ...bars.map(b => b.kcal), 1);

    const bankCls = loggedDays === 0 ? '' : (bankBalance < -300 ? 'danger' : (bankBalance >= 0 ? 'mint' : 'amber'));
    const bankTxt = loggedDays === 0 ? '—' : ((bankBalance >= 0 ? '+' : '−') + Math.abs(bankBalance) + ' ккал');
    const bankSub = loggedDays === 0 ? 'нет записей' : (bankBalance >= 0 ? 'запас в копилке' : 'перебор за период');

    let protCls = 'blue';
    let protSub = weightKg ? `вес ${weightKg} кг • ср. ${Math.round(avgP)} г` : 'укажите вес в Настройках';
    if (proteinPerKg !== null) {
      if (proteinPerKg >= 1.4 && proteinPerKg <= 2.2) { protCls = 'mint'; protSub = `оптимум (${Math.round(avgP)} г/день)`; }
      else if (proteinPerKg < 1.2) { protCls = 'amber'; protSub = `маловато (${Math.round(avgP)} г/день)`; }
    }

    return `
      <div class="card">
        <div class="home-sec-head" style="margin-bottom:4px">
          <div class="item-title" style="font-size:15px">🏦 Калорийная копилка</div>
          <div class="seg" style="width:auto;margin:0">
            <button type="button" style="padding:4px 9px;font-size:11.5px" class="${this.bankDays === 7 ? 'active' : ''}" onclick="LifeNutritionPro.setBankDays(7)">7 дн.</button>
            <button type="button" style="padding:4px 9px;font-size:11.5px" class="${this.bankDays === 30 ? 'active' : ''}" onclick="LifeNutritionPro.setBankDays(30)">30 дн.</button>
          </div>
        </div>

        <div class="np-grid-3">
          <div class="np-kpi-box">
            <div class="np-kpi-lbl">Копилка</div>
            <div class="np-kpi-val ${bankCls}" style="font-size:13.5px">${bankTxt}</div>
            <div class="np-kpi-sub">${esc(bankSub)}</div>
          </div>
          <div class="np-kpi-box">
            <div class="np-kpi-lbl">Ср. ккал / дн</div>
            <div class="np-kpi-val">${avgKcal > 0 ? avgKcal : '—'}</div>
            <div class="np-kpi-sub">${loggedDays} из ${this.bankDays} дн.</div>
          </div>
          <div class="np-kpi-box">
            <div class="np-kpi-lbl">Белок / кг</div>
            <div class="np-kpi-val ${protCls}">${proteinPerKg !== null ? (proteinPerKg + ' г') : '—'}</div>
            <div class="np-kpi-sub">${esc(protSub)}</div>
          </div>
        </div>

        <div class="np-bar-chart">
          ${bars.map(b => {
            const hPct = b.kcal > 0 ? Math.max(10, Math.round((b.kcal / maxK) * 100)) : 6;
            const cls = b.kcal === 0 ? '' : (b.kcal > b.goal * 1.05 ? 'over' : (b.kcal >= b.goal * 0.8 ? 'ok' : 'low'));
            return `
              <div class="np-bar-col" title="${esc(prettyDate(b.date))}: ${b.kcal} / ${b.goal} ккал">
                <div class="np-bar-fill ${cls}" style="height:${hPct}%"></div>
                <span class="np-bar-lbl">${esc(b.lbl)}</span>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  },

  /* =========================================================
     4. ПОДСКАЗКА «ЧЕМ ДОБРАТЬ БЖУ»
     ========================================================= */
  addSuggestedFood(idx) {
    if (!this.requirePro('Подбор продуктов')) return;
    const s = this.suggCache[idx];
    if (!s) return;
    const h = new Date().getHours();
    const meal = h < 11 ? 'breakfast' : (h < 16 ? 'lunch' : (h < 21 ? 'dinner' : 'snack'));
    state.nutrition.unshift({
      id: Date.now() + Math.floor(Math.random() * 1000),
      date: selectedDate || todayStr(),
      meal,
      name: s.name,
      amount: s.portion,
      unit: s.unit,
      kcal: s.kcal,
      p: s.p,
      f: s.f,
      c: s.c
    });
    haptic('success');
    saveAndRender();
    showToast(`Добавлено: ${s.name} (${s.portion} ${s.unit}, +${s.kcal} ккал)`);
  },

  renderMacroHelperCard(targets, sum, effectiveGoal) {
    const remKcal = effectiveGoal - Math.round(sum.kcal);
    const remP = Math.max(0, Math.round(targets.p - sum.p));
    const remF = Math.max(0, Math.round(targets.f - sum.f));
    const remC = Math.max(0, Math.round(targets.c - sum.c));

    if (remKcal <= 60) {
      return `
        <div class="card">
          <div class="item-title" style="font-size:15px;margin-bottom:4px">🧩 Чем добрать БЖУ</div>
          <div class="item-sub">${remKcal < -50 ? 'Дневная норма калорий уже закрыта с перебором — лучше сделать упор на воду или лёгкие овощи.' : 'Дневная норма калорий практически закрыта. Отличная точность!'}</div>
        </div>
      `;
    }

    let focus = 'p';
    let focusLabel = `Не хватает белка: ~${remP} г (осталось ${remKcal} ккал)`;
    if (remP >= 15) {
      focus = 'p';
      focusLabel = `Приоритет — белок (осталось ${remP} г • лимит ${remKcal} ккал)`;
    } else if (remC >= 25) {
      focus = 'c';
      focusLabel = `Приоритет — углеводы (осталось ${remC} г • лимит ${remKcal} ккал)`;
    } else if (remF >= 12) {
      focus = 'f';
      focusLabel = `Приоритет — полезные жиры (осталось ${remF} г • лимит ${remKcal} ккал)`;
    } else {
      focus = 'p';
      focusLabel = `Осталось ${remKcal} ккал — можно закрыть лёгким белковым перекусом`;
    }

    const catalog = typeof getLocalFoodCatalog === 'function' ? getLocalFoodCatalog() : [];
    const recentNames = new Set((state.nutrition || []).slice(0, 40).map(x => typeof normFoodText === 'function' ? normFoodText(x.name) : String(x.name || '').toLowerCase()));

    const scored = [];
    for (let i = 0; i < catalog.length; i++) {
      const it = catalog[i];
      if (!it || it.kcal < 25 || it.isLiquid) continue;
      let density = 0;
      if (focus === 'p') density = (it.p * 4) / Math.max(1, it.kcal);
      else if (focus === 'c') density = (it.c * 4) / Math.max(1, it.kcal);
      else density = (it.f * 9) / Math.max(1, it.kcal);

      if (focus === 'p' && it.p < 12) continue;
      if (focus === 'c' && it.c < 20) continue;
      if (focus === 'f' && it.f < 12) continue;

      const isRecent = recentNames.has(it._raw || String(it.name || '').toLowerCase());
      const score = density + (isRecent ? 0.35 : 0) + (it.source === 'mine' ? 0.25 : 0);

      // Подбираем порцию под остаток макроса и остаток калорий
      const targetMacroVal = focus === 'p' ? remP : (focus === 'c' ? remC : remF);
      const per100Macro = focus === 'p' ? it.p : (focus === 'c' ? it.c : it.f);
      let rawGrams = per100Macro > 0 ? (targetMacroVal / per100Macro) * 100 : (it.defPortion || 100);
      const maxByKcal = (remKcal / Math.max(1, it.kcal)) * 100;
      rawGrams = Math.min(rawGrams, maxByKcal, 250);
      const portion = Math.max(30, Math.round(rawGrams / 10) * 10);
      const mult = portion / 100;
      const kcal = Math.round(it.kcal * mult);
      if (kcal > remKcal + 40) continue;

      scored.push({
        score,
        name: it.name,
        portion,
        unit: it.unit || 'г',
        kcal,
        p: Number((it.p * mult).toFixed(1)),
        f: Number((it.f * mult).toFixed(1)),
        c: Number((it.c * mult).toFixed(1))
      });
    }

    scored.sort((a, b) => b.score - a.score);
    const seen = new Set();
    const picks = [];
    for (let i = 0; i < scored.length && picks.length < 3; i++) {
      const k = scored[i].name.toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        picks.push(scored[i]);
      }
    }
    this.suggCache = picks;

    return `
      <div class="card">
        <div class="item-title" style="font-size:15px;margin-bottom:2px">🧩 Чем добрать БЖУ</div>
        <div class="item-sub" style="margin-bottom:6px">${esc(focusLabel)}</div>
        ${picks.length ? picks.map((pk, idx) => `
          <div class="np-sugg-row">
            <div class="item-main">
              <div class="item-title" style="font-size:13.5px">${esc(pk.name)} <span class="item-sub">• ${pk.portion} ${esc(pk.unit)}</span></div>
              <div class="item-sub">${pk.kcal} ккал • Б ${pk.p} / Ж ${pk.f} / У ${pk.c}</div>
            </div>
            <button type="button" class="qdate-btn active" onclick="LifeNutritionPro.addSuggestedFood(${idx})">+ Взять</button>
          </div>
        `).join('') : '<div class="item-sub">База продуктов ещё подгружается или нет подходящих позиций под остаток калорий.</div>'}
      </div>
    `;
  },

  /* =========================================================
     5. УМНОЕ РАСПРЕДЕЛЕНИЕ КАЛОРИЙ ПО ПРИЁМАМ ПИЩИ
     ========================================================= */
  renderMealDistributionCard(sum) {
    const total = Math.round(sum.kcal);
    if (total <= 0) return '';

    const dayItems = (state.nutrition || []).filter(n => n.date === selectedDate);
    const parts = NUT_MEALS.map(m => {
      const kcal = Math.round(dayItems.filter(n => n.meal === m.id).reduce((a, x) => a + Number(x.kcal || 0), 0));
      const pct = Math.round((kcal / total) * 100);
      return { id: m.id, title: m.title, icon: m.icon, kcal, pct, color: NP_MEAL_COLORS[m.id] || '#74d99f' };
    });

    const dinnerPct = (parts.find(p => p.id === 'dinner') || { pct: 0 }).pct;
    const hint = dinnerPct >= 50
      ? '⚠️ Больше половины калорий приходится на ужин — попробуйте перенести часть на завтрак или обед.'
      : '';

    return `
      <div class="card">
        <div class="item-title" style="font-size:15px;margin-bottom:2px">🍽 Распределение по приёмам</div>
        <div class="np-dist-bar">
          ${parts.filter(p => p.pct > 0).map(p => `<div class="np-dist-seg" style="width:${p.pct}%;background:${p.color}"></div>`).join('')}
        </div>
        <div class="np-dist-legend">
          ${parts.map(p => `
            <div class="np-dist-item">
              <span><i class="np-dist-dot" style="background:${p.color}"></i>${esc(p.title)}</span>
              <b>${p.pct}% <span style="color:var(--muted);font-weight:500">(${p.kcal})</span></b>
            </div>
          `).join('')}
        </div>
        ${hint ? `<div class="item-sub" style="margin-top:8px;color:var(--amber)">${esc(hint)}</div>` : ''}
      </div>
    `;
  },

  /* =========================================================
     6. ЭКСПОРТ ДНЕВНИКА ПИТАНИЯ В CSV
     ========================================================= */
  openExportModal() {
    if (!this.requirePro('Экспорт питания в CSV')) return;
    this.ensureModals();
    document.getElementById('np-export-modal').classList.add('open');
  },

  buildCsv(scope) {
    const keysSet = scope === '7d' ? new Set(getLastNDays(7)) : (scope === '30d' ? new Set(getLastNDays(30)) : null);
    const mealMap = { breakfast: 'Завтрак', lunch: 'Обед', dinner: 'Ужин', snack: 'Перекус' };
    const rows = (state.nutrition || [])
      .filter(n => !keysSet || keysSet.has(n.date))
      .slice()
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || b.id - a.id);

    const escCsv = v => {
      const s = String(v === undefined || v === null ? '' : v);
      return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };

    const lines = [['Дата', 'Приём пищи', 'Продукт / блюдо', 'Кол-во', 'Ед.', 'Ккал', 'Белки', 'Жиры', 'Углеводы'].join(';')];
    rows.forEach(n => {
      lines.push([
        escCsv(n.date || ''),
        escCsv(mealMap[n.meal] || n.meal || ''),
        escCsv(n.name || ''),
        escCsv(String(n.amount || 0).replace('.', ',')),
        escCsv(n.unit || 'г'),
        escCsv(Math.round(n.kcal || 0)),
        escCsv(String(n.p || 0).replace('.', ',')),
        escCsv(String(n.f || 0).replace('.', ',')),
        escCsv(String(n.c || 0).replace('.', ','))
      ].join(';'));
    });

    return '\uFEFF' + lines.join('\r\n');
  },

  downloadCsv(scope) {
    const csv = this.buildCsv(scope);
    const fileName = `life_tracker_nutrition_${scope}.csv`;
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
      this.copyCsv(scope);
    }
  },

  copyCsv(scope) {
    const csv = this.buildCsv(scope).replace(/^\uFEFF/, '');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(csv)
        .then(() => showToast('CSV скопирован в буфер обмена'))
        .catch(() => showToast('Не удалось скопировать CSV'));
    } else {
      showToast('Буфер обмена недоступен');
    }
  },

  /* =========================================================
     ОБЩИЙ РЕНДЕР ВСЕХ PRO-БЛОКОВ В СФЕРЕ ПИТАНИЕ
     ========================================================= */
  renderProSections(targets, sum, effectiveGoal) {
    this.ensureState();
    if (!this.isProActive()) {
      return `
        <button type="button" class="np-teaser" onclick="LifeNutritionPro.requirePro('Питание PRO')">
          <div>
            <div class="item-title" style="font-size:14px">🥗 Питание PRO: рецепты, копилка и подбор БЖУ <span class="np-pro-pill">PRO</span></div>
            <div class="item-sub">Копирование вчерашнего дня, конструктор блюд, белок г/кг и экспорт CSV</div>
          </div>
          <span class="set-menu-arr">🔒</span>
        </button>
      `;
    }

    return `
      <div class="np-top-actions">
        <button type="button" class="qdate-btn" onclick="LifeNutritionPro.copyYesterdayDay()">↺ Вчерашний день</button>
        <button type="button" class="qdate-btn" onclick="LifeNutritionPro.openRecipesModal()">📖 Рецепты (${(state.nutritionRecipes || []).length})</button>
        <button type="button" class="qdate-btn" style="color:var(--mint);border-color:var(--mint)" onclick="LifeNutritionPro.openExportModal()">📥 CSV</button>
      </div>
      ${this.renderMealDistributionCard(sum)}
      ${this.renderMacroHelperCard(targets, sum, effectiveGoal)}
      ${this.renderCalorieBankCard(targets)}
    `;
  },

  /* =========================================================
     ДИНАМИЧЕСКИЕ МОДАЛКИ PRO
     ========================================================= */
  ensureModals() {
    if (document.getElementById('np-recipes-modal')) return;
    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <!-- Конструктор рецептов -->
      <div class="modal-bg" id="np-recipes-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">📖 Конструктор блюд и рецептов</div>
            <button type="button" class="del" onclick="document.getElementById('np-recipes-modal').classList.remove('open')">×</button>
          </div>

          <div class="field">
            <label class="field-lbl" for="npr-name">Название блюда</label>
            <input id="npr-name" type="text" placeholder="Напр. Моя овсянка, Домашняя шаурма">
          </div>

          <div class="row">
            <div style="flex:1"><label class="field-lbl" for="npr-servings">Порций</label><input id="npr-servings" type="number" min="1" value="2" oninput="LifeNutritionPro.renderRecipeBuilderState()"></div>
            <div style="flex:1"><label class="field-lbl" for="npr-yield">Выход, г (пусто = сумма)</label><input id="npr-yield" type="number" inputmode="numeric" placeholder="Авто" oninput="LifeNutritionPro.renderRecipeBuilderState()"></div>
          </div>

          <div class="field" style="margin-bottom:6px">
            <label class="field-lbl" for="npr-search">Добавить ингредиент из базы</label>
            <input id="npr-search" type="text" placeholder="Поиск: овсянка, молоко, курица, сыр..." oninput="LifeNutritionPro.searchRecipeIngredient()">
          </div>
          <div id="npr-search-res" class="np-rec-search-res" style="display:none"></div>

          <div id="npr-ing-list"></div>
          <div id="npr-preview"></div>

          <button type="button" class="btn-blue" style="margin-bottom:14px" onclick="LifeNutritionPro.saveRecipeFromModal()">Сохранить рецепт</button>

          <span class="field-lbl">Мои сохранённые рецепты</span>
          <div id="npr-saved-list" style="max-height:200px;overflow-y:auto"></div>
        </div>
      </div>

      <!-- Экспорт CSV -->
      <div class="modal-bg" id="np-export-modal" onclick="if(event.target===this) this.classList.remove('open')">
        <div class="sheet">
          <div class="sheet-head">
            <div class="sheet-title">📥 Экспорт дневника питания (CSV)</div>
            <button type="button" class="del" onclick="document.getElementById('np-export-modal').classList.remove('open')">×</button>
          </div>
          <div class="item-sub" style="margin-bottom:12px">Таблица UTF-8 с разделителем «;» для Excel и Google Таблиц.</div>

          <div class="card" style="margin-bottom:10px">
            <div class="item-title" style="font-size:14px;margin-bottom:8px">Последние 7 дней</div>
            <div class="row" style="margin-bottom:0">
              <button type="button" class="btn-blue" style="flex:1;margin-bottom:0" onclick="LifeNutritionPro.downloadCsv('7d')">Скачать .csv</button>
              <button type="button" class="btn-ghost" style="flex:1;margin-bottom:0" onclick="LifeNutritionPro.copyCsv('7d')">Скопировать</button>
            </div>
          </div>

          <div class="card" style="margin-bottom:10px">
            <div class="item-title" style="font-size:14px;margin-bottom:8px">Последние 30 дней</div>
            <div class="row" style="margin-bottom:0">
              <button type="button" class="btn-blue" style="flex:1;margin-bottom:0" onclick="LifeNutritionPro.downloadCsv('30d')">Скачать .csv</button>
              <button type="button" class="btn-ghost" style="flex:1;margin-bottom:0" onclick="LifeNutritionPro.copyCsv('30d')">Скопировать</button>
            </div>
          </div>

          <div class="card" style="margin-bottom:0">
            <div class="item-title" style="font-size:14px;margin-bottom:8px">Вся история питания</div>
            <div class="row" style="margin-bottom:0">
              <button type="button" class="btn-blue" style="flex:1;margin-bottom:0" onclick="LifeNutritionPro.downloadCsv('all')">Скачать .csv</button>
              <button type="button" class="btn-ghost" style="flex:1;margin-bottom:0" onclick="LifeNutritionPro.copyCsv('all')">Скопировать</button>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
  }
};
