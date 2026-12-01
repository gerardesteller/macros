// Peso: medias semanales y revisión cada 2 semanas (especificación, sección 5).
import { addDays } from './calc.js';
import { GOALS } from './calc.js';

export const avgBetween = (weights, from, to) => {
  const xs = weights.filter((w) => w.date >= from && w.date <= to).map((w) => w.kg);
  return xs.length ? { avg: xs.reduce((a, b) => a + b, 0) / xs.length, n: xs.length } : { avg: null, n: 0 };
};

// Media de los últimos 7 días (con al menos `min` pesajes).
export function recentAvg(weights, today, min = 3) {
  const r = avgBetween(weights, addDays(today, -6), today);
  return r.n >= min ? r.avg : null;
}

// ¿Toca revisar? Compara la media de los últimos 7 días con la de la semana anterior.
export function weightReview(profile, weights, today, { step = 125 } = {}) {
  const last = profile.lastReview || (weights.length ? [...weights].sort((a, b) => a.date.localeCompare(b.date))[0].date : null);
  if (!last) return { due: false, reason: 'sin datos' };
  const daysSince = Math.round((new Date(today) - new Date(last)) / 86400000);
  const now = avgBetween(weights, addDays(today, -6), today);
  const prev = avgBetween(weights, addDays(today, -13), addDays(today, -7));
  if (daysSince < 14) return { due: false, reason: 'aún no', daysLeft: 14 - daysSince };
  if (now.n < 3 || prev.n < 3) return { due: false, reason: 'faltan pesajes', now, prev };
  const changePct = ((now.avg - prev.avg) / prev.avg) * 100; // % por semana
  const [min, max] = (GOALS[profile.goal] || GOALS.recomposicion).ritmo;
  let delta = 0;
  if (changePct < min) delta = step;
  else if (changePct > max) delta = -step;
  return {
    due: true, changePct, kgPerWeek: now.avg - prev.avg, recent: now.avg, previous: prev.avg,
    expected: [min, max], expectedKg: [min, max].map((x) => (now.avg * x) / 100), delta,
  };
}

// Si la media se ha movido más de un 3 % respecto al peso del perfil, conviene actualizarlo.
export function shouldSyncWeight(profile, avg) {
  return avg != null && profile.weight > 0 && Math.abs(avg - profile.weight) / profile.weight > 0.03;
}
