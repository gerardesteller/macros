// Ideas para cerrar el día: combinaciones que se acercan a los macros que faltan.
import { mealMacros, macrosFor, scaleMacros, sumMacros } from './calc.js';
import { daysLeft } from './rules.js';

const FACTORS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

function score(m, rem) {
  const dk = (m.kcal - rem.kcal) / Math.max(rem.kcal, 250);
  const dp = (m.p - rem.p) / Math.max(rem.p, 20);
  const kPen = dk > 0 ? dk * dk * 2 : dk * dk;      // pasarse de kcal pesa más
  const pPen = dp < 0 ? dp * dp * 3 : dp * dp * 0.3; // quedarse corto de proteína pesa más
  const dc = (m.c - rem.c) / Math.max(rem.c, 40);
  const df = (m.f - rem.f) / Math.max(rem.f, 15);
  return kPen + pPen + 0.3 * dc * dc + 0.3 * df * df;
}

// state: {meals, products, inventory}; rem: macros que faltan
export function suggestions(state, rem, { limit = 3 } = {}) {
  if (!rem || rem.kcal < 120) return [];
  const invByProduct = new Map();
  for (const it of state.inventory.values()) {
    if (it.zone === 'congelador' || !(it.qty > 0)) continue;
    const cur = invByProduct.get(it.productId) || { qty: 0, soon: 99 };
    cur.qty += it.qty;
    cur.soon = Math.min(cur.soon, daysLeft(it.expiresAt) ?? 99);
    invByProduct.set(it.productId, cur);
  }
  const avail = (items) => {
    if (!items.length) return { ok: 0, soon: false };
    let have = 0, soon = false;
    for (const i of items) {
      const inv = invByProduct.get(i.productId);
      if (inv && inv.qty >= i.grams * 0.9) { have++; if (inv.soon <= 2) soon = true; }
    }
    return { ok: have / items.length, soon };
  };
  const bonus = (a) => -0.25 * a.ok - (a.soon ? 0.2 : 0);
  const cands = [];
  const meals = [...state.meals.values()];
  const mm = new Map(meals.map((m) => [m.id, mealMacros(m, state.products)]));
  const itemsOf = (m, x) => {
    const per = m.type === 'receta' ? 1 / Math.max(1, m.servings || 1) : 1;
    return (m.items || []).map((i) => ({ productId: i.productId, grams: i.grams * per * x }));
  };
  // Recetas y mains solos
  for (const m of meals.filter((x) => x.type !== 'side')) {
    const base = m.type === 'receta' ? mm.get(m.id).perServing : mm.get(m.id).total;
    for (const x of FACTORS) {
      const mac = scaleMacros(base, x);
      const a = avail(itemsOf(m, x));
      cands.push({ kind: 'meal', parts: [{ meal: m, x }], macros: mac, s: score(mac, rem) + bonus(a), avail: a });
    }
  }
  // Main + side
  const mains = meals.filter((m) => m.type === 'main');
  const sides = meals.filter((m) => m.type === 'side');
  const F2 = [0.5, 0.75, 1, 1.25, 1.5];
  for (const a of mains) for (const b of sides) for (const xa of F2) for (const xb of F2) {
    const mac = sumMacros([scaleMacros(mm.get(a.id).total, xa), scaleMacros(mm.get(b.id).total, xb)]);
    const av = avail([...itemsOf(a, xa), ...itemsOf(b, xb)]);
    cands.push({ kind: 'plate', parts: [{ meal: a, x: xa }, { meal: b, x: xb }], macros: mac, s: score(mac, rem) + bonus(av), avail: av });
  }
  // Productos que tienes en casa
  for (const [pid, inv] of invByProduct) {
    const p = state.products.get(pid);
    if (!p) continue;
    const steps = p.servingGrams ? [0.5, 1, 1.5, 2, 3].map((k) => k * p.servingGrams) : [50, 75, 100, 150, 200, 250, 300];
    for (const g of steps) {
      if (g > inv.qty) continue;
      const mac = macrosFor(p.per100, g);
      const av = { ok: 1, soon: inv.soon <= 2 };
      cands.push({ kind: 'product', product: p, grams: Math.round(g), macros: mac, s: score(mac, rem) + bonus(av), avail: av });
    }
  }
  cands.sort((a, b) => a.s - b.s);
  const seen = new Set();
  const out = [];
  for (const c of cands) {
    const key = c.kind === 'product' ? 'p' + c.product.id : c.parts.map((p) => p.meal.id).join('+');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(c);
    if (out.length >= limit) break;
  }
  return out;
}
