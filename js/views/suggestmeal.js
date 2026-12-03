// Sugerencias de recetas para una comida vacía: se ajustan a los macros que tocan
// y priorizan lo que tienes en la despensa.
import { state } from '../store.js';
import { mealMacros, scaleMacros } from '../calc.js';
import { FOODS } from '../foods.js';
import { esc, sheet, toast, fmt, macroLine } from '../ui.js';
import { logMeal, mealTarget, SLOTS, resetTargetDate } from './add.js';
import { allRecipes, mineOf, addRecipe } from './discover.js';
import { targetsFor, consumedFor } from './day.js';

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const BREAKFAST = /avena|porridge|yogur|skyr|tostada|pan |pan$|huevo|tortitas|crepe|batido|smoothie|granola|fruta|platano|tortilla francesa|revuelto|muesli|cereales|bizcocho|magdalena|desayuno|requeson|queso fresco/;
const NOT_BREAKFAST = /guiso|curry|arroz|pasta|espagueti|pollo|cerdo|ternera|cordero|atun|salmon|merluza|bacalao|empedrat|lentejas|garbanzos|alubias|judiones|pizza|risotto|sopa|tzatziki|estofado|cocido|lasana|hamburguesa|chorizo|marisco|pulpo|mejillones/;
const HEAVY = /guiso|estofado|cocido|lasana|risotto|curry|pasta|espagueti|macarron|arroz|lentejas|garbanzos|alubias|pollo asado|pizza|empanada|caldo/;

// ¿Qué tienes de cada alimento? (productos propios o el básico equivalente)
function stockMap() {
  const byGeneric = new Map();
  const m = new Map();
  for (const p of state.products.values()) if (p.genericId) byGeneric.set(p.genericId, p.id);
  for (const it of state.inventory.values()) {
    if (it.zone === 'congelador' || !(it.qty > 0)) continue;
    m.set(it.productId, (m.get(it.productId) || 0) + it.qty);
  }
  const genericIdOf = new Map(FOODS.map((f) => [f.name, f.id]));
  return {
    byProduct: (pid) => m.get(pid) || 0,
    byFood: (name) => { const pid = byGeneric.get(genericIdOf.get(name)); return pid ? m.get(pid) || 0 : 0; },
  };
}

function score(mac, t) {
  const dk = (mac.kcal - t.kcal) / Math.max(t.kcal, 200);
  const dp = (mac.p - t.p) / Math.max(t.p, 15);
  return (dk > 0 ? 2 : 1) * dk * dk + (dp < 0 ? 3 : 0.3) * dp * dp
    + 0.3 * ((mac.c - t.c) / Math.max(t.c, 30)) ** 2 + 0.3 * ((mac.f - t.f) / Math.max(t.f, 10)) ** 2;
}

export async function suggestFor(slot, date = state.date) {
  const dayT = targetsFor(date);
  const done = consumedFor(date);
  const rem = { kcal: Math.max(0, dayT.kcal - done.kcal), p: Math.max(0, dayT.p - done.p), c: Math.max(0, dayT.c - done.c), f: Math.max(0, dayT.f - done.f) };
  const target = mealTarget(slot, rem, dayT);
  const stock = stockMap();
  const all = await allRecipes();
  const seen = new Set();
  const cands = [];
  // Tus comidas (recetas y mains) y el resto de recetas, sin repetir.
  for (const m of state.meals.values()) {
    if (m.type === 'side' || !(m.items || []).length) continue;
    const mm = mealMacros(m, state.products);
    const per = m.type === 'receta' ? mm.perServing : mm.total;
    const perItems = (m.items || []).map((it) => ({ g: it.grams / (m.type === 'receta' ? Math.max(1, m.servings || 1) : 1), have: stock.byProduct(it.productId) }));
    cands.push({ name: m.name, meal: m, per, perItems, ings: (m.items || []).length });
    seen.add(norm(m.name));
  }
  for (const r of all) {
    if (r.type === 'side' || seen.has(norm(r.name)) || mineOf(r)) continue;
    const perItems = r.items.map(([food, g]) => ({ g: g / Math.max(1, r.servings), have: stock.byFood(food) }));
    cands.push({ name: r.name, recipe: r, per: r.perServing, perItems, ings: r.items.length });
  }
  const out = [];
  for (const c of cands) {
    if (!(c.per.kcal > 0)) continue;
    const n = norm(c.name);
    let best = null;
    for (const x of [0.5, 0.75, 1, 1.25, 1.5, 2]) {
      const mac = scaleMacros(c.per, x);
      const s = score(mac, target);
      if (!best || s < best.s) best = { x, mac, s };
    }
    // Lo que tienes en casa: proporción (por peso) de ingredientes cubiertos.
    const tot = c.perItems.reduce((a, i) => a + i.g * best.x, 0) || 1;
    const covered = c.perItems.reduce((a, i) => a + Math.min(i.have, i.g * best.x), 0);
    const haveFrac = covered / tot;
    const haveCount = c.perItems.filter((i) => i.have >= i.g * best.x * 0.8).length;
    let s = best.s - 0.6 * haveFrac - (c.meal ? 0.15 : 0);
    if (slot === 'desayuno') s += BREAKFAST.test(n) && !NOT_BREAKFAST.test(n) ? -0.3 : 1.5;
    else if (slot === 'snacks') s += BREAKFAST.test(n) && !HEAVY.test(n) ? -0.2 : 0.4;
    else s += BREAKFAST.test(n) && !HEAVY.test(n) ? 0.6 : 0;
    out.push({ ...c, x: best.x, mac: best.mac, s, haveFrac, haveCount });
  }
  out.sort((a, b) => a.s - b.s);
  return { target, list: out.slice(0, 8) };
}

export function suggestSheet(slot) {
  sheet(`Sugerencias para ${SLOTS[slot].toLowerCase()}`, async (body, close) => {
    body.innerHTML = '<p class="muted pad">Buscando recetas…</p>';
    const { target, list } = await suggestFor(slot);
    if (target.kcal < 80) {
      body.innerHTML = '<p class="note">Ya has cubierto lo de hoy: no hace falta más.</p>';
      return;
    }
    body.innerHTML = `
      <p class="muted small">Para ${SLOTS[slot].toLowerCase()} te tocan unos <b>${macroLine(target)}</b>. Primero lo que mejor encaja con lo que tienes en la despensa.</p>
      ${list.map((c, i) => `<div class="idea">
        <div class="row-title">${esc(c.name)}</div>
        <div class="row-sub">${c.recipe?.type === 'main' || c.meal?.type === 'main' ? `×${fmt(c.x, 2)}` : `${fmt(c.x, 2)} ${c.x === 1 ? 'ración' : 'raciones'}`} · ${macroLine(c.mac)}</div>
        <div class="row-sub ${c.haveFrac >= 0.7 ? 'ok-t' : 'muted'}">${c.haveCount === c.ings ? 'Tienes todos los ingredientes' : c.haveCount ? `Tienes ${c.haveCount} de ${c.ings} ingredientes` : 'Tendrías que comprar los ingredientes'}</div>
        <button class="btn small-b" data-sg="${i}">Añadir</button>
      </div>`).join('')}`;
    body.onclick = (e) => {
      const b = e.target.closest('[data-sg]');
      if (!b) return;
      const c = list[Number(b.dataset.sg)];
      const meal = c.meal || addRecipe(c.recipe);
      resetTargetDate();
      logMeal(meal, slot, c.x, {}, { deduct: true });
      close();
      toast(`${c.name} añadido`);
    };
  });
}


