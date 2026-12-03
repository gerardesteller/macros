// Pantalla Hoy: progreso del día y comidas registradas.
import { state, setDate, deleteEntry, updateEntry, addEntry, restoreInv, dayOf, saveDay } from '../store.js';
import { balance, targetsFor, activityCard, activitySheet, freeDayCard, freeDaySheet, weekCard, weekSheet, ideasSheet, maybeCheckin } from './day.js';
import { sumMacros, todayStr, addDays, scaleMacros, macrosFor } from '../calc.js';
import { esc, $, ring, bar, fmt, macroLine, sheet, toast, toastAction, enableSwipe, swipeWrap } from '../ui.js';
import { openAdd, SLOTS, deductItems } from './add.js';
import { expiringSoon, invItemSheet, invLabel } from './home.js';
import { entryLabel, UNITS, parseQty, qtyInputText, qtyLabel } from '../units.js';
import { saveAsRecipeSheet, editEntryIngredients } from './entrytools.js';
import { forecastAll, shortages, shortDate, syncAutoBasket } from './shopping.js';
import { weightCard, reviewCard, bindReview, weightSheet } from './weightview.js';
import { proteinAlert, bindProteinAlert } from './protein.js';
import { prePostCard, bindPrePost } from './prepostview.js';
import { suggestSheet } from './suggestmeal.js';

function dateLabel(d) {
  const t = todayStr();
  if (d === t) return 'Hoy';
  if (d === addDays(t, -1)) return 'Ayer';
  if (d === addDays(t, 1)) return 'Mañana';
  const [y, m, day] = d.split('-').map(Number);
  return new Date(y, m - 1, day).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' });
}

// Qué tarjetas tienen abiertos los macros (ⓘ) y qué recetas tienen desplegados los ingredientes.
const openInfo = new Set();
const openFold = new Set();

function amountText(e) {
  return entryLabel(e) || (e.unit === 'ración' ? qtyLabel(e.amount, 'racion') : `×${fmt(e.amount, 2)}`);
}

function entryHtml(e) {
  const isMeal = e.kind === 'meal' && (e.items || []).length > 0;
  if (!isMeal) {
    return `<button class="entry" data-eid="${esc(e.id)}">
      <div class="row-main"><div class="row-title">${esc(e.name)}</div>
      ${e.groupName ? `<div class="row-sub group">${esc(e.groupName)}</div>` : ''}<div class="row-sub">${amountText(e)} · ${macroLine(e.macros)}</div></div>
    </button>`;
  }
  const open = openFold.has(e.id);
  return `<div class="entry-wrap">
    <div class="entry meal-entry">
      <button class="entry-main" data-eid="${esc(e.id)}"><div class="row-main"><div class="row-title">${esc(e.name)}</div>
        ${e.groupName ? `<div class="row-sub group">${esc(e.groupName)}</div>` : ''}<div class="row-sub">${amountText(e)}</div></div></button>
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

export function renderToday(root) {
  const wb = balance();
  const day = dayOf(state.date);
  const libre = day.dayType === 'libre';
  const tg = targetsFor(state.date, wb);
  const total = sumMacros(state.diary.map((e) => e.macros));
  const isToday = state.date === todayStr();
  const rem = { kcal: Math.round(tg.kcal - total.kcal), p: Math.round(tg.p - total.p), c: Math.round(tg.c - total.c), f: Math.round(tg.f - total.f) };
  const bySlot = Object.keys(SLOTS).map((k) => ({ k, label: SLOTS[k], list: state.diary.filter((e) => e.slot === k) }));

  root.innerHTML = `
    <header class="topbar">
      <button class="icon-btn" id="td-prev" aria-label="Día anterior">‹</button>
      <h1 class="date-title">${esc(dateLabel(state.date))}</h1>
      <button class="icon-btn" id="td-next" aria-label="Día siguiente">›</button>
    </header>
    ${state.date > todayStr() ? `<p class="note">Día planificado: lo que añadas aquí cuenta para ${esc(dateLabel(state.date).toLowerCase())}. Útil para meal prep.</p>` : ''}
    ${isToday ? reviewCard() : ''}
    ${isToday ? alertsCard() : ''}
    ${isToday ? proteinAlert() : ''}
    ${isToday ? prePostCard() : ''}
    ${libre ? freeDayCard(state.date) : `
    <section class="card summary">
      ${ring(total.kcal, tg.kcal, { sub: `de ${fmt(tg.kcal)} kcal`, label: 'Calorías' })}
      <div class="bars">
        ${bar('Proteína', total.p, tg.p, 'g', 'm-p')}
        ${bar('Carbohidratos', total.c, tg.c, 'g', 'm-c')}
        ${bar('Grasas', total.f, tg.f, 'g', 'm-f')}
      </div>
    </section>
    ${isToday && state.diary.length && rem.kcal > 150 ? `<button class="btn full ideas-btn" id="td-ideas">Ideas para cerrar el día · faltan ${fmt(rem.kcal)} kcal${rem.p > 5 ? ` y ${fmt(rem.p)} g de proteína` : ''}</button>` : ''}`}
    ${activityCard(state.date, tg)}
    ${isToday ? weightCard() : ''}
    ${state.date <= todayStr() && !libre ? '<button class="link small-link" id="td-free">Marcar como día libre</button>' : ''}
    ${bySlot.map(({ k, label, list }) => {
      const s = sumMacros(list.map((e) => e.macros));
      const info = openInfo.has(k);
      // "Guardar como receta" solo si hay ingredientes sueltos o varias comidas (no si ya es una receta sola).
      const canSave = list.some((e) => (e.items || []).length) && !(list.length === 1 && list[0].kind === 'meal');
      return `<section class="card slot">
        <div class="slot-head"><h2>${label}</h2>${list.length ? `<button class="icon-btn info-btn ${info ? 'on' : ''}" data-info="${k}" aria-label="Ver calorías y macros de ${label.toLowerCase()}">i</button>` : ''}</div>
        ${info && list.length ? `<p class="slot-info">${macroLine(s)}</p>` : ''}
        ${list.map((e) => swipeWrap(e.id, entryHtml(e))).join('')}
        <div class="slot-actions"><button class="add-line" data-add="${k}">+ Añadir a ${label.toLowerCase()}</button>
        ${canSave ? `<button class="link save-rec" data-saverec="${k}">Guardar como receta</button>` : ''}
        ${!list.length && k !== 'snacks' && state.date >= todayStr() ? `<button class="link save-rec" data-suggest="${k}">✨ Sugerencias</button>` : ''}</div>
      </section>`;
    }).join('')}
    ${weekCard(wb)}
    <div class="spacer"></div>`;

  $('#td-prev', root).onclick = () => setDate(addDays(state.date, -1));
  $('#td-next', root).onclick = () => setDate(addDays(state.date, 1));
  root.querySelectorAll('[data-add]').forEach((b) => (b.onclick = () => openAdd(b.dataset.add)));
  root.querySelectorAll('[data-saverec]').forEach((b) => (b.onclick = () => saveAsRecipeSheet(state.diary.filter((e) => e.slot === b.dataset.saverec), '', { replace: true })));
  root.querySelectorAll('[data-suggest]').forEach((b) => (b.onclick = () => suggestSheet(b.dataset.suggest)));
  root.querySelectorAll('[data-info]').forEach((b) => (b.onclick = () => { const k = b.dataset.info; openInfo.has(k) ? openInfo.delete(k) : openInfo.add(k); renderToday(root); }));
  root.querySelectorAll('[data-fold]').forEach((b) => (b.onclick = () => { const id = b.dataset.fold; openFold.has(id) ? openFold.delete(id) : openFold.add(id); renderToday(root); }));
  root.querySelectorAll('[data-inv]').forEach((b) => (b.onclick = () => invItemSheet(state.inventory.get(b.dataset.inv))));
  root.querySelectorAll('[data-eid]').forEach((b) => (b.onclick = () => editEntry(state.diary.find((e) => e.id === b.dataset.eid))));
  const on = (id, fn) => { const el = $(id, root); if (el) el.onclick = fn; };
  on('#act-open', () => activitySheet(state.date));
  on('#wt-open', () => weightSheet());
  if (isToday) { bindReview(root); bindProteinAlert(root); bindPrePost(root); }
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

