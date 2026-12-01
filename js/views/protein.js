// Aviso por la tarde si mañana no te va a llegar la proteína con lo que tienes listo en casa.
import { state, dayOf, saveDay, saveInv, saveBasket } from '../store.js';
import { todayStr, addDays, sumMacros } from '../calc.js';
import { dayTargets } from '../activity.js';
import { categoryOf, daysFromNow } from '../rules.js';
import { esc, $, toast, fmt } from '../ui.js';

const isProteinSource = (p) => p && p.per100 && (p.per100.p >= 10 || (p.per100.kcal > 0 && (p.per100.p * 4) / p.per100.kcal >= 0.25));
const SHARE = 0.75; // parte de la proteína que suele venir de alimentos proteicos

export function proteinCheck(now = new Date()) {
  const today = todayStr(now);
  const tomorrow = addDays(today, 1);
  const prof = state.profile;
  if (!prof) return null;
  const consumedToday = sumMacros(state.history.filter((e) => e.date === today).map((e) => e.macros)).p;
  const plannedTomorrow = sumMacros(state.history.filter((e) => e.date === tomorrow).map((e) => e.macros)).p;
  const tToday = dayTargets(prof, dayOf(today));
  const tTomorrow = dayTargets(prof, dayOf(tomorrow));
  const needed = (Math.max(0, tToday.p - consumedToday) + Math.max(0, tTomorrow.p - plannedTomorrow)) * SHARE;
  let fresh = 0;
  const frozen = [];
  for (const it of state.inventory.values()) {
    const p = state.products.get(it.productId);
    if (!isProteinSource(p) || !(it.qty > 0)) continue;
    const g = (p.per100.p * it.qty) / 100;
    if (it.zone === 'congelador') frozen.push({ it, p, g });
    else fresh += g;
  }
  frozen.sort((a, b) => b.g - a.g);
  const missing = Math.round(needed - fresh);
  return { today, tomorrow, needed: Math.round(needed), fresh: Math.round(fresh), missing, frozen, short: missing > 10 };
}

export function proteinAlert() {
  if (new Date().getHours() < 15) return '';
  const c = proteinCheck();
  if (!c || !c.short || dayOf(c.today).proteinAlertDone) return '';
  // Qué descongelar: lo justo para cubrir lo que falta.
  const thaw = [];
  let cover = 0;
  for (const f of c.frozen) { if (cover >= c.missing) break; thaw.push(f); cover += f.g; }
  return `<section class="card alerts prot">
    <h2>Mañana te puede faltar proteína</h2>
    <p class="small">Entre lo que te queda hoy y mañana necesitas unos <b>${fmt(c.needed)} g</b> de proteína de alimentos proteicos y en la nevera y la despensa tienes unos <b>${fmt(c.fresh)} g</b>.</p>
    ${thaw.length
      ? `<p class="small">Tienes en el congelador: ${thaw.map((f) => `${esc(f.p.name)} (${fmt(f.it.qty)} ${f.p.liquid ? 'ml' : 'g'}, ≈ ${fmt(f.g)} g de proteína)`).join(', ')}.</p>
         <div class="quick"><button class="btn primary" id="pa-thaw">Pasarlo a la nevera esta noche</button><button class="btn" id="pa-skip">Ahora no</button></div>`
      : `<p class="small">No tienes nada proteico en el congelador: compra algo hoy o mañana temprano.</p>
         <div class="quick"><button class="btn primary" id="pa-cart">Añadir a la Cesta</button><button class="btn" id="pa-skip">Ahora no</button></div>`}
  </section>`;
}

export function bindProteinAlert(root) {
  const c = proteinCheck();
  if (!c) return;
  const done = () => saveDay(c.today, { proteinAlertDone: true });
  const thawBtn = $('#pa-thaw', root);
  if (thawBtn) thawBtn.onclick = () => {
    let cover = 0;
    for (const f of c.frozen) {
      if (cover >= c.missing) break;
      cover += f.g;
      const cat = categoryOf(f.p);
      saveInv({ ...f.it, zone: 'nevera', frozenAt: null, openedAt: f.it.openedAt || Date.now(), expiresAt: daysFromNow((cat.thaw || 1) + 1) });
    }
    done();
    toast('Pasado a la nevera: mañana estará descongelado');
  };
  const cart = $('#pa-cart', root);
  if (cart) cart.onclick = () => {
    // El alimento proteico que más usas, o uno genérico.
    const counts = new Map();
    for (const e of state.history) for (const it of e.items || []) {
      const p = state.products.get(it.productId);
      if (isProteinSource(p)) counts.set(p.id, (counts.get(p.id) || 0) + it.grams);
    }
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    const p = top ? state.products.get(top[0]) : null;
    const grams = Math.round((c.missing / (p ? p.per100.p : 23)) * 100);
    saveBasket(p ? { productId: p.id, name: p.name, qty: grams, source: 'manual', done: false } : { name: `Proteína para mañana (≈ ${fmt(c.missing)} g: pollo, huevos, atún…)`, source: 'manual', done: false });
    done();
    toast('Añadido a la Cesta');
  };
  const skip = $('#pa-skip', root);
  if (skip) skip.onclick = done;
}
