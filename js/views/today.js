// Pantalla Hoy: progreso del día y comidas registradas.
import { state, setDate, deleteEntry, updateEntry, addEntry, restoreInv, dayOf, saveDay } from '../store.js';
import { balance, targetsFor, activitySheet, freeDayCard, freeDaySheet, weekSheet, ideasSheet, maybeCheckin } from './day.js';
import { WORKOUTS } from '../activity.js';
import { ui, cardOn, haptic } from '../theme.js';
import { sumMacros, todayStr, addDays, scaleMacros, macrosFor } from '../calc.js';
import { esc, $, fmt, macroLine, sheet, toast, toastAction, enableSwipe, swipeWrap } from '../ui.js';
import { openAdd, SLOTS, deductItems } from './add.js';
import { expiringSoon, invItemSheet, invLabel } from './home.js';
import { entryLabel, UNITS, parseQty, qtyInputText, qtyLabel } from '../units.js';
import { saveAsRecipeSheet, editEntryIngredients } from './entrytools.js';
import { forecastAll, shortages, shortDate, syncAutoBasket } from './shopping.js';
import { weightInfo, reviewCard, bindReview, weightSheet } from './weightview.js';
import { proteinAlert, bindProteinAlert } from './protein.js';
import { suggestSheet } from './suggestmeal.js';

const DAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
const dt = (d) => { const [y, m, day] = d.split('-').map(Number); return new Date(y, m - 1, day); };

function bigTitle(d) {
  const t = todayStr();
  if (d === t) return 'Hoy';
  if (d === addDays(t, -1)) return 'Ayer';
  if (d === addDays(t, 1)) return 'Mañana';
  return cap(dt(d).toLocaleDateString('es-ES', { weekday: 'long' }));
}

// Qué recetas tienen desplegados los ingredientes y qué comidas están plegadas.
const openFold = new Set();
let closed;
try { closed = new Set(JSON.parse(localStorage.getItem('macros-closed') || '[]')); } catch { closed = new Set(); }
const saveClosed = () => { try { localStorage.setItem('macros-closed', JSON.stringify([...closed])); } catch { /* nada */ } };

// Último valor pintado de cada anillo, para animar desde ahí.
const lastRing = {};

function amountText(e) {
  return entryLabel(e) || (e.unit === 'ración' ? qtyLabel(e.amount, 'racion') : `×${fmt(e.amount, 2)}`);
}

function entryHtml(e) {
  const isMeal = e.kind === 'meal' && (e.items || []).length > 0;
  const kcal = `<span class="ek">${fmt(e.macros?.kcal || 0)}</span>`;
  if (!isMeal) {
    return `<button class="entry" data-eid="${esc(e.id)}">
      <div class="row-main"><div class="row-title">${esc(e.name)}</div>
      ${e.groupName ? `<div class="row-sub group">${esc(e.groupName)}</div>` : ''}<div class="row-sub">${amountText(e)}</div></div>${kcal}
    </button>`;
  }
  const open = openFold.has(e.id);
  return `<div class="entry-wrap">
    <div class="entry meal-entry">
      <button class="entry-main" data-eid="${esc(e.id)}"><div class="row-main"><div class="row-title">${esc(e.name)}</div>
        ${e.groupName ? `<div class="row-sub group">${esc(e.groupName)}</div>` : ''}<div class="row-sub">${amountText(e)}</div></div>${kcal}</button>
      <button class="icon-btn fold-btn ${open ? 'on' : ''}" data-fold="${esc(e.id)}" aria-expanded="${open}" aria-label="${open ? 'Ocultar' : 'Ver'} ingredientes">⌄</button>
    </div>
    ${open ? `<div class="fold">
      ${(e.items || []).map((it) => {
        const p = state.products.get(it.productId);
        return `<div class="fold-row"><span>${esc(p ? p.name : 'Producto eliminado')}</span><span class="muted">${fmt(it.grams)} ${p?.liquid ? 'ml' : 'g'}${p ? ` · ${fmt(macrosFor(p.per100, it.grams).kcal)} kcal` : ''}</span></div>`;
      }).join('')}
      <p class="fold-total">${macroLine(e.macros)}</p>
    </div>` : ''}
  </div>`;
}

// Tira de la semana: cada día con un punto según cómo fue.
function weekStrip(wb) {
  const t = todayStr();
  return `<div class="wstrip">
    <button class="wnav" data-wk="-7" aria-label="Semana anterior">‹</button>
    ${wb.rows.map((r, i) => {
      const st = !r.hasData || r.date > t ? '' : r.libre ? 'libre' : r.consumed.kcal > r.target.kcal * 1.1 ? 'over' : 'ok';
      const cls = [r.date === state.date ? 'sel' : '', r.date === t ? 'today' : '', r.date > t ? 'future' : ''].join(' ');
      return `<button class="wday ${cls}" data-day="${r.date}" aria-label="${esc(dt(r.date).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' }))}" aria-current="${r.date === state.date}">
        <span class="wday-l">${DAYS[i]}</span><span class="wday-n">${dt(r.date).getDate()}</span><span class="wday-dot ${st}"></span></button>`;
    }).join('')}
    <button class="wnav" data-wk="7" aria-label="Semana siguiente">›</button>
  </div>`;
}

function arc(key, frac, r, w, color, size) {
  const C = 2 * Math.PI * r;
  const from = Math.min(1, lastRing[key] ?? 0) * C;
  const to = Math.min(1, Math.max(0, frac)) * C;
  lastRing[key] = frac;
  const c = size / 2;
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${color}" stroke-opacity=".2" stroke-width="${w}"/>
    <circle class="rg" cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"
      style="stroke-dasharray:${from.toFixed(1)} ${C.toFixed(1)}" data-to="${to.toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 ${c} ${c})"/>
  </svg>`;
}

function ringsCard(total, tg, pct) {
  const left = Math.round(tg.kcal - total.kcal);
  const over = left < 0;
  const mac = [['p', 'Proteína', 'var(--p)'], ['c', 'Carbohidratos', 'var(--c)'], ['f', 'Grasa', 'var(--f)']];
  return `<section class="card rings" aria-label="Calorías y macros de hoy">
    <div class="rk ${over ? 'over' : ''}">
      ${arc('kcal', tg.kcal ? total.kcal / tg.kcal : 0, 62, 16, over ? 'var(--over)' : 'var(--accent-fill)', 150)}
      <div class="rk-c"><span class="rk-v">${fmt(total.kcal)}</span><span class="rk-s">kcal llevas</span><span class="rk-left ${over ? 'over' : ''}">${over ? `Sobran ${fmt(-left)}` : `Faltan ${fmt(left)}`}</span><span class="rk-s">de ${fmt(tg.kcal)}</span></div>
    </div>
    <div class="rm">
      ${mac.map(([k, n, col]) => `<div class="rm-row">
        ${arc(k, tg[k] ? total[k] / tg[k] : 0, 15, 7, col, 40)}
        <div><div class="rm-n">${n}</div>
        <div class="rm-v">${pct ? `${fmt(tg[k] ? (total[k] / tg[k]) * 100 : 0)} %` : `${fmt(total[k])} g`} <span>de ${fmt(tg[k])} g</span></div></div>
      </div>`).join('')}
    </div>
  </section>`;
}

function stickySum(total, tg, pct) {
  const left = { kcal: Math.round(tg.kcal - total.kcal), p: Math.round(tg.p - total.p), c: Math.round(tg.c - total.c), f: Math.round(tg.f - total.f) };
  const v = (k) => (pct ? `${fmt(tg[k] ? Math.max(0, left[k]) / tg[k] * 100 : 0)} %` : fmt(Math.max(0, left[k])));
  return `<div class="sticky-sum ${left.kcal < 0 ? 'over' : ''}">
    <span>${left.kcal >= 0 ? `Quedan <b>${fmt(left.kcal)}</b> kcal` : `<b>${fmt(-left.kcal)}</b> kcal de más`}</span>
    <span class="sm"><span>P ${v('p')}</span><span>C ${v('c')}</span><span>G ${v('f')}</span></span>
  </div>`;
}

const ICO = {
  act: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="14" cy="4" r="1.5"/><path d="M4 17l5 1l.75-1.5M15 21v-4l-4-3l1-6M7 12V9l5-1l3 3l3 1"/></svg>',
  wt: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 9a6 6 0 0 1 8 0M12 9l1.5-2"/></svg>',
  wk: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></svg>',
};

function activityTile(t) {
  if ((state.profile.activityMode || 'diario') !== 'diario') return '';
  const ws = dayOf(state.date).workouts || [];
  const wl = ws.length ? ws.map((w) => `${WORKOUTS[w.type]?.label || 'Entreno'} ${fmt(w.minutes)} min${w.done ? '' : ' (plan)'}`).join(' · ') : 'sin entreno';
  return `<button class="card" id="act-open">
    <span class="cc-h a">${ICO.act}Actividad</span>
    <span class="cc-v">${fmt(t.steps)} <span>pasos${t.stepsEstimated ? ' (estimado)' : ''}</span></span>
    <span class="cc-s">+${fmt((t.stepsKcal || 0) + (t.workoutKcal || 0))} kcal · ${esc(wl)}</span>
  </button>`;
}

function weightTile() {
  const w = weightInfo();
  return `<button class="card" id="wt-open">
    <span class="cc-h w">${ICO.wt}Peso</span>
    <span class="cc-v">${w.today ? `${fmt(w.today, 1)} <span>kg</span>` : '— <span>kg</span>'}</span>
    <span class="cc-s">${w.today ? '' : 'Apunta tu peso de hoy'}${w.avg ? `${w.today ? '' : ' · '}media 7 días ${fmt(w.avg, 1)} kg` : ''}${w.review ? ` · ${esc(w.review)}` : ''}</span>
  </button>`;
}

function weekTile(wb) {
  // Previsión de la semana frente al objetivo (lo comido hasta ayer + lo que queda por objetivo).
  const d = Math.round((wb.ratio.kcal || 0) * 100);
  const ok = wb.inRange.kcal && wb.inRange.p;
  const adj = wb.adjust;
  return `<button class="card" id="wk-open">
    <span class="cc-h s">${ICO.wk}Semana</span>
    <span class="cc-v">${d > 0 ? '+' : d < 0 ? '−' : ''}${fmt(Math.abs(d))} <span>%</span></span>
    <span class="cc-s">Previsión · ${ok ? 'dentro del margen' : 'fuera del margen'}${adj.kcal || adj.p ? ` · ajuste ${adj.kcal ? `${adj.kcal > 0 ? '+' : ''}${fmt(adj.kcal)} kcal` : ''}${adj.kcal && adj.p ? ', ' : ''}${adj.p ? `+${fmt(adj.p)} g P` : ''}/día` : ''}</span>
  </button>`;
}

export function renderToday(root) {
  const u = ui();
  const pct = u.units === 'pct';
  const wb = balance();
  const day = dayOf(state.date);
  const libre = day.dayType === 'libre';
  const tg = targetsFor(state.date, wb);
  const total = sumMacros(state.diary.map((e) => e.macros));
  const isToday = state.date === todayStr();
  const rem = { kcal: Math.round(tg.kcal - total.kcal), p: Math.round(tg.p - total.p), c: Math.round(tg.c - total.c), f: Math.round(tg.f - total.f) };
  const bySlot = Object.keys(SLOTS).map((k) => ({ k, label: SLOTS[k], list: state.diary.filter((e) => e.slot === k) }));

  // Bloques de la parte de arriba, en el orden elegido en Apariencia.
  const tiles = { actividad: activityTile(tg), peso: isToday ? weightTile() : '', semana: weekTile(wb) };
  const blocks = [];
  let carouselAt = -1;
  const car = [];
  for (const c of u.cards) {
    if (!c.on) continue;
    if (c.id === 'anillos') {
      blocks.push(libre ? freeDayCard(state.date) : `${ringsCard(total, tg, pct)}
        ${isToday && state.diary.length && rem.kcal > 150 ? `<button class="btn full ideas-btn" id="td-ideas">Ideas para cerrar el día · faltan ${fmt(rem.kcal)} kcal${rem.p > 5 ? ` y ${fmt(rem.p)} g de proteína` : ''}</button>` : ''}`);
    } else if (c.id === 'avisos') {
      if (isToday) blocks.push(reviewCard() + alertsCard() + proteinAlert());
    } else if (tiles[c.id]) {
      if (carouselAt < 0) { carouselAt = blocks.length; blocks.push(''); }
      car.push(tiles[c.id]);
    }
  }
  if (libre && !cardOn('anillos')) blocks.unshift(freeDayCard(state.date));
  if (carouselAt >= 0) {
    blocks[carouselAt] = `<div class="carousel ${car.length === 1 ? 'one' : ''}" id="td-car">${car.join('')}</div>
      ${car.length > 1 ? `<div class="cdots" aria-hidden="true">${car.map((_, i) => `<span class="${i ? '' : 'on'}"></span>`).join('')}</div>` : ''}`;
  }

  const todayDate = cap(dt(state.date).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }));
  root.innerHTML = `
    ${u.sticky && !libre ? stickySum(total, tg, pct) : ''}
    <header class="lt">
      <div><div class="lt-date">${esc(todayDate)}</div><h1>${esc(bigTitle(state.date))}</h1></div>
      ${isToday ? '' : '<button class="lt-today" id="td-today">Hoy</button>'}
    </header>
    ${weekStrip(wb)}
    ${state.date > todayStr() ? `<p class="note">Día planificado: lo que añadas aquí cuenta para ${esc(bigTitle(state.date).toLowerCase())}. Útil para meal prep.</p>` : ''}
    ${blocks.join('')}
    ${state.date <= todayStr() && !libre ? '<button class="link small-link" id="td-free">Marcar como día libre</button>' : ''}
    <h2 class="h2big">Comidas</h2>
    ${bySlot.map(({ k, label, list }) => {
      const s = sumMacros(list.map((e) => e.macros));
      if (!list.length) {
        const sug = k !== 'snacks' && state.date >= todayStr();
        return `<section class="card slot">
          <div class="slot-top" style="cursor:default"><span class="st-n"><span class="st-t">${label}</span></span><span class="st-empty">Sin nada apuntado</span></div>
          <div class="slot-empty"><button class="btn" data-add="${k}">Añadir</button>${sug ? `<button class="btn sug" data-suggest="${k}">Sugerencias</button>` : ''}</div>
        </section>`;
      }
      const open = !closed.has(k);
      // "Guardar como receta" solo si hay ingredientes sueltos o varias comidas (no si ya es una receta sola).
      const canSave = list.some((e) => (e.items || []).length) && !(list.length === 1 && list[0].kind === 'meal');
      return `<section class="card slot ${open ? 'open' : ''}">
        <button class="slot-top" data-toggle="${k}" aria-expanded="${open}">
          <span class="st-n"><span class="st-t">${label}</span>${open ? '' : `<span class="st-s">${esc(list.map((e) => e.name).join(', '))}</span>`}</span>
          <span class="st-k">${fmt(s.kcal)} kcal</span>
          <svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6l-6 6"/></svg>
        </button>
        ${open ? `<div class="slot-body">
          ${list.map((e) => swipeWrap(e.id, entryHtml(e))).join('')}
          <div class="slot-macros">P ${fmt(s.p, 1)} g · C ${fmt(s.c, 1)} g · G ${fmt(s.f, 1)} g</div>
          <div class="slot-actions"><button class="add-line" data-add="${k}">+ Añadir</button>
          ${canSave ? `<button class="link save-rec" data-saverec="${k}">Guardar como receta</button>` : ''}</div>
        </div>` : ''}
      </section>`;
    }).join('')}
    <div class="spacer"></div>`;

  // Anillos: se rellenan desde el último valor.
  requestAnimationFrame(() => requestAnimationFrame(() => root.querySelectorAll('.rg[data-to]').forEach((c) => { c.style.strokeDasharray = c.dataset.to; })));
  const carEl = $('#td-car', root);
  if (carEl) carEl.addEventListener('scroll', () => {
    const i = Math.round(carEl.scrollLeft / Math.max(1, carEl.firstElementChild.offsetWidth + 12));
    root.querySelectorAll('.cdots span').forEach((d, j) => d.classList.toggle('on', j === i));
  }, { passive: true });

  root.querySelectorAll('[data-day]').forEach((b) => (b.onclick = () => setDate(b.dataset.day)));
  root.querySelectorAll('[data-wk]').forEach((b) => (b.onclick = () => setDate(addDays(state.date, Number(b.dataset.wk)))));
  root.querySelectorAll('[data-toggle]').forEach((b) => (b.onclick = () => { const k = b.dataset.toggle; closed.has(k) ? closed.delete(k) : closed.add(k); saveClosed(); renderToday(root); }));
  root.querySelectorAll('[data-add]').forEach((b) => (b.onclick = () => openAdd(b.dataset.add)));
  root.querySelectorAll('[data-saverec]').forEach((b) => (b.onclick = () => saveAsRecipeSheet(state.diary.filter((e) => e.slot === b.dataset.saverec), '', { replace: true })));
  root.querySelectorAll('[data-suggest]').forEach((b) => (b.onclick = () => suggestSheet(b.dataset.suggest)));
  root.querySelectorAll('[data-fold]').forEach((b) => (b.onclick = () => { const id = b.dataset.fold; openFold.has(id) ? openFold.delete(id) : openFold.add(id); renderToday(root); }));
  root.querySelectorAll('[data-inv]').forEach((b) => (b.onclick = () => invItemSheet(state.inventory.get(b.dataset.inv))));
  root.querySelectorAll('[data-eid]').forEach((b) => (b.onclick = () => editEntry(state.diary.find((e) => e.id === b.dataset.eid))));
  const on = (id, fn) => { const el = $(id, root); if (el) el.onclick = fn; };
  on('#td-today', () => setDate(todayStr()));
  on('#act-open', () => activitySheet(state.date));
  on('#wt-open', () => weightSheet());
  if (isToday) { bindReview(root); bindProteinAlert(root); }
  on('#wk-open', () => weekSheet());
  on('#td-ideas', () => ideasSheet(rem));
  on('#td-free', () => freeDaySheet(state.date));
  on('#fd-edit', () => freeDaySheet(state.date));
  on('#fd-normal', () => saveDay(state.date, { dayType: 'normal', aiEstimate: null, freeText: '' }));
  if (isToday) syncAutoBasket();
  enableSwipe(root, (id) => {
    const e = state.diary.find((x) => x.id === id);
    if (!e) return;
    restoreInv(e.deducted);
    deleteEntry(e.id);
    haptic();
    toastAction(`${e.name} eliminado`, 'Deshacer', () => {
      const deducted = (e.deducted || []).length ? deductItems(e.items || []) : [];
      updateEntry({ ...e, deducted });
    });
  });
  maybeCheckin(state.date);
}

function alertsCard() {
  const soon = expiringSoon(1);
  const fa = forecastAll();
  const short = shortages(fa);
  if (!soon.length && !short.length) return '';
  return `${soon.length ? `<section class="card alerts"><h2>Caduca pronto</h2>
    ${soon.map((it) => `<button class="row" data-inv="${esc(it.id)}"><div class="row-main"><div class="row-title">${esc(it.name)}</div>
      <div class="row-sub">${invLabel(it)}</div></div><span class="badge warn">Ver</span></button>`).join('')}
  </section>` : ''}
  ${short.length ? `<a class="card alerts shop-alert" href="#/casa"><h2>No te llega hasta la compra del ${esc(shortDate(fa.until))}</h2>
    <p class="small">${short.map((x) => `${esc(x.p.name)} (${x.runOut ? `se acaba el ${esc(shortDate(x.runOut))}` : 'se acaba antes'}${x.frozenCovers ? ', tienes congelado' : ''})`).join(' · ')}</p>
    <p class="muted small">Lo he añadido a la Cesta. Toca para verlo.</p></a>` : ''}`;
}

function editEntry(e) {
  if (!e) return;
  sheet(e.name, (body, close) => {
    body.innerHTML = `
      <div class="amount"><input class="input big" id="ee-a" inputmode="text" value="${esc(e.unit === 'g' || e.unit === 'ml' ? e.amount : qtyInputText(e.amount))}"><span class="unit">${UNITS[e.unit] ? UNITS[e.unit].many : e.unit === 'ración' ? 'raciones' : '×'}</span></div>
      <p class="macro-preview" id="ee-prev">${macroLine(e.macros)}</p>
      <label class="field"><span>Comida del día</span><select class="input" id="ee-slot">${Object.entries(SLOTS).map(([k, v]) => `<option value="${k}" ${k === e.slot ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <button class="btn primary full" id="ee-save">Guardar</button>
      ${(e.items || []).length ? `<button class="btn full" id="ee-ing">${e.kind === 'meal' ? 'Cambiar ingredientes (solo hoy)' : 'Ver ingredientes'}</button>` : ''}
      <button class="btn full" id="ee-copy">Copiar a mañana</button>
      <button class="btn danger full" id="ee-del">Eliminar</button>
      ${(e.deducted || []).length ? '<p class="muted small center">Al eliminarla, lo descontado vuelve a casa.</p>' : ''}`;
    const inp = $('#ee-a', body);
    const calc = () => {
      const a = parseQty(inp.value);
      const factor = e.amount ? a / e.amount : 0;
      return { a, macros: scaleMacros(e.macros, factor), items: (e.items || []).map((it) => ({ ...it, grams: Math.round(it.grams * factor) })) };
    };
    inp.addEventListener('input', () => { $('#ee-prev', body).textContent = macroLine(calc().macros); });
    $('#ee-save', body).onclick = () => {
      const { a, macros, items } = calc();
      if (!(a > 0)) { toast('Cantidad no válida'); return; }
      let deducted = e.deducted || [];
      if (deducted.length && a !== e.amount) {
        restoreInv(deducted);
        deducted = deductItems(items);
      }
      updateEntry({ ...e, amount: a, macros, items, deducted, slot: $('#ee-slot', body).value });
      close();
    };
    const ing = $('#ee-ing', body);
    if (ing) ing.onclick = () => { close(); editEntryIngredients(e); };
    $('#ee-copy', body).onclick = () => {
      const { id, createdAt, updatedAt, deducted, ...rest } = e;
      addEntry({ ...rest, date: addDays(e.date, 1), deducted: [] });
      close();
      toast('Copiado a mañana');
    };
    $('#ee-del', body).onclick = () => { restoreInv(e.deducted); deleteEntry(e.id); close(); toast('Eliminado'); };
  });
}

