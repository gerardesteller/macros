// Sugerencias antes y después de entrenar según tus costumbres.
import { state, dayOf } from '../store.js';
import { todayStr } from '../calc.js';
import { prePostTrends, workoutWindow } from '../prepost.js';
import { esc, $$, toast, fmt } from '../ui.js';
import { logMeal, logProduct, defaultSlot, resetTargetDate } from './add.js';

export const trends = () => prePostTrends(state.history, new Map([...state.historyDays, ...state.days]));

export function prePostCard() {
  const win = workoutWindow(dayOf(todayStr()));
  if (!win) return '';
  const t = trends()[win.kind].filter((x) => (x.kind === 'meal' ? state.meals.has(x.refId) : state.products.has(x.refId))).slice(0, 3);
  if (!t.length) return '';
  const title = win.kind === 'pre'
    ? `Antes de entrenar${win.inHours ? ` (en ${win.inHours < 1 ? `${Math.round(win.inHours * 60)} min` : `${fmt(win.inHours, 1)} h`})` : ''} sueles tomar`
    : 'Después de entrenar sueles tomar';
  return `<section class="card prepost"><h2>${title}</h2>
    ${t.map((x, i) => `<div class="row static"><div class="row-main"><div class="row-title">${esc(x.name)}</div>
      <div class="row-sub">${x.count} veces en las últimas 4 semanas</div></div>
      <button class="btn small-b" data-pp="${win.kind}:${i}">Añadir</button></div>`).join('')}
  </section>`;
}

export function bindPrePost(root) {
  $$('[data-pp]', root).forEach((b) => (b.onclick = () => {
    const [kind, i] = b.dataset.pp.split(':');
    const x = trends()[kind].filter((y) => (y.kind === 'meal' ? state.meals.has(y.refId) : state.products.has(y.refId)))[Number(i)];
    if (!x) return;
    resetTargetDate();
    const slot = defaultSlot();
    // Misma cantidad que la última vez
    const last = [...state.history].reverse().find((e) => e.kind === x.kind && e.refId === x.refId);
    if (x.kind === 'meal') logMeal(state.meals.get(x.refId), slot, last?.amount || 1, {}, { deduct: true });
    else {
      const p = state.products.get(x.refId);
      const grams = last?.items?.[0]?.grams || p.servingGrams || 100;
      logProduct(p, slot, { qty: last?.amount || grams, unit: last?.unit || (p.liquid ? 'ml' : 'g'), grams, deduct: true });
    }
    toast(`${x.name} añadido`);
  }));
}

// Etiquetas automáticas para la lista de comidas.
export function autoTagsFor(refId) {
  const t = trends();
  const out = [];
  if (t.pre.some((x) => x.refId === refId)) out.push('Antes de entrenar');
  if (t.post.some((x) => x.refId === refId)) out.push('Después de entrenar');
  return out;
}
