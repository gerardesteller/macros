// Tendencias de consumo y previsión hasta la próxima compra.
import { addDays } from './calc.js';

const wdOf = (date) => { const [y, m, d] = date.split('-').map(Number); return (new Date(y, m - 1, d).getDay() + 6) % 7; }; // 0 = lunes
export const WEEKDAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

// Modelo de consumo por producto a partir del historial (entradas con items {productId, grams}).
// Solo cuenta días ya cerrados (antes de hoy) en los que se apuntó algo; lo reciente pesa el doble.
export function consumptionModel(history, today, { window = 28, minDays = 3 } = {}) {
  const from = addDays(today, -window);
  const recent = addDays(today, -14);
  const logged = new Set();
  const byProduct = new Map(); // pid -> Map(date -> grams)
  for (const e of history) {
    if (e.date < from || e.date >= today) continue;
    logged.add(e.date);
    for (const it of e.items || []) {
      if (!it.productId || !(it.grams > 0)) continue;
      const m = byProduct.get(it.productId) || new Map();
      m.set(e.date, (m.get(e.date) || 0) + it.grams);
      byProduct.set(it.productId, m);
    }
  }
  const days = [...logged];
  const weight = (d) => (d >= recent ? 2 : 1);
  const totalW = days.reduce((a, d) => a + weight(d), 0);
  const model = new Map();
  for (const [pid, m] of byProduct) {
    if (m.size < minDays) continue; // solo lo que se consume con frecuencia
    const avg = totalW ? days.reduce((a, d) => a + weight(d) * (m.get(d) || 0), 0) / totalW : 0;
    const perWeekday = Array.from({ length: 7 }, (_, wd) => {
      const ds = days.filter((d) => wdOf(d) === wd);
      if (ds.length < 1) return avg; // sin datos de ese día: la media
      const w = ds.reduce((a, d) => a + weight(d), 0);
      return ds.reduce((a, d) => a + weight(d) * (m.get(d) || 0), 0) / w;
    });
    model.set(pid, { perWeekday, avg, daysUsed: m.size, loggedDays: days.length });
  }
  return model;
}

// Próxima compra: profile.nextShop (fecha) y profile.shopEvery (días). Si ya pasó, se adelanta sola.
export function nextShopping(profile, today) {
  if (!profile || !profile.nextShop) return null;
  const every = Math.max(1, Number(profile.shopEvery) || 7);
  let d = profile.nextShop;
  let guard = 0;
  while (d < today && guard++ < 400) d = addDays(d, every);
  return d;
}

// Previsión para un producto.
// stock: g/ml listos para usar (sin congelador); frozen: g/ml en el congelador
// consumedToday: lo ya comido hoy; planned: Set de fechas futuras con ese producto ya planificado
export function forecast(rates, { stock, frozen = 0, consumedToday = 0, planned = new Set(), today, until, margin = 0.1 }) {
  let left = stock;
  let runOut = null;
  let need = 0;
  for (let i = 0; i < 60; i++) {
    const d = addDays(today, i);
    let n = rates.perWeekday[wdOf(d)];
    if (i === 0) n = Math.max(0, n - consumedToday);
    else if (planned.has(d)) n = 0;
    if (until && d < until) need += n;
    if (runOut == null) {
      left -= n;
      if (left < -0.5) runOut = d;
    }
    if (runOut && (!until || d >= until)) break;
  }
  const needed = Math.round(need * (1 + margin));
  const shortfall = until ? Math.max(0, Math.round(needed - stock)) : 0;
  const daysLeft = runOut ? Math.round((new Date(runOut) - new Date(today)) / 86400000) : null;
  return { runOut, daysLeft, needed, shortfall, frozenCovers: shortfall > 0 && frozen >= shortfall };
}
