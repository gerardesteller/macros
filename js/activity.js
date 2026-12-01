// Actividad diaria, objetivo del día y balance semanal.
import { minKcal, autoTargets, addDays, sumMacros, bmr, goalKcal, splitMacros } from './calc.js';

// MET aproximados (Compendium of Physical Activities).
export const WORKOUTS = {
  pesas:      { label: 'Pesas / gimnasio', met: 5 },
  correr:     { label: 'Correr', met: 9 },
  bici:       { label: 'Bici / spinning', met: 7.5 },
  nadar:      { label: 'Nadar', met: 7 },
  hiit:       { label: 'HIIT / crossfit', met: 8 },
  padel:      { label: 'Pádel / tenis', met: 7 },
  futbol:     { label: 'Fútbol / baloncesto', met: 8 },
  caminar:    { label: 'Caminata rápida', met: 4.3 },
  senderismo: { label: 'Senderismo', met: 6 },
  yoga:       { label: 'Yoga / movilidad', met: 2.5 },
  otro:       { label: 'Otro', met: 5 },
};
export const INTENSITY = { suave: { label: 'Suave', k: 0.8 }, normal: { label: 'Normal', k: 1 }, intensa: { label: 'Intensa', k: 1.25 } };

export const BASE_STEPS = 3000; // pasos que ya incluye el gasto en reposo/sedentario
export const DEFAULT_STEPS = 7000;

// Calorías extra (netas) de un entreno: (MET − 1) × kg × horas.
export function workoutKcal(w, weight) {
  const met = (WORKOUTS[w.type] || WORKOUTS.otro).met * (INTENSITY[w.intensity] || INTENSITY.normal).k;
  return Math.max(0, Math.round((met - 1) * weight * (Number(w.minutes) || 0) / 60));
}

export function stepsKcal(steps, weight) {
  return Math.round(Math.max(0, (Number(steps) || 0) - BASE_STEPS) * 0.0005 * weight);
}

// Entrenos que cuentan para el día: los hechos; si no hay ninguno hecho, los planificados.
export function countedWorkouts(day) {
  const ws = (day && day.workouts) || [];
  const done = ws.filter((w) => w.done);
  return done.length ? done : ws.filter((w) => !w.done);
}

export const isDaily = (profile) => (profile.activityMode || 'diario') === 'diario';

// Objetivo de un día. adjust = ajuste semanal {kcal, p, c, f}.
export function dayTargets(profile, day = {}, adjust = null) {
  if (!profile || !profile.weight) return null;
  const daily = isDaily(profile);
  const base = profile.manualTargets
    ? { ...profile.manualTargets }
    : autoTargets(daily ? { ...profile, activity: 1.2 } : profile);
  let steps = 0, sk = 0, wk = 0;
  if (daily) {
    steps = day.steps ?? profile.usualSteps ?? DEFAULT_STEPS;
    sk = stepsKcal(steps, profile.weight);
    wk = countedWorkouts(day).reduce((a, w) => a + workoutKcal(w, profile.weight), 0);
  }
  let t, extra;
  if (daily && !profile.manualTargets) {
    // Mantenimiento real del día (sedentario + pasos + entrenos) y, sobre él, el modelo del objetivo,
    // con sus topes de déficit y mínimos de seguridad.
    const maint = bmr(profile) * 1.2 + sk + wk;
    const kcal = Math.round(goalKcal(profile, maint));
    const m = splitMacros(profile, kcal);
    t = { kcal, p: m.p, c: m.c, f: m.f };
    extra = kcal - base.kcal;
  } else {
    // Objetivo manual (o modo fijo): la actividad del día se suma tal cual, sobre todo a carbohidratos.
    extra = sk + wk;
    t = {
      kcal: base.kcal + extra,
      p: base.p,
      c: Math.round(base.c + (extra * 0.85) / 4),
      f: Math.round(base.f + (extra * 0.15) / 9),
    };
  }
  if (adjust) {
    t.kcal += adjust.kcal; t.p += adjust.p; t.c += adjust.c; t.f += adjust.f;
    const floor = Math.round(minKcal(profile));
    if (t.kcal < floor) {
      const diff = floor - t.kcal;
      t.kcal = floor;
      t.c += Math.round((diff * 0.7) / 4);
      t.f += Math.round((diff * 0.3) / 9);
    }
    t.c = Math.max(0, t.c); t.f = Math.max(20, t.f);
  }
  return { ...t, base, extra, steps, stepsKcal: sk, workoutKcal: wk, stepsEstimated: daily && day.steps == null };
}

export function mondayOf(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const wd = (new Date(y, m - 1, d).getDay() + 6) % 7; // 0 = lunes
  return addDays(dateStr, -wd);
}
export const weekDates = (dateStr) => Array.from({ length: 7 }, (_, i) => addDays(mondayOf(dateStr), i));

// Márgenes semanales
export const MARGIN = { kcal: [-0.3, 0.3], c: [-0.3, 0.3], f: [-0.3, 0.3], p: [-0.15, 0.3] };

// Balance de la semana.
// days: Map fecha -> doc del día; diary: entradas de la semana; today: 'YYYY-MM-DD'
export function weekBalance(profile, days, diary, dates, today) {
  const rows = dates.map((date) => {
    const day = days.get(date) || {};
    const target = dayTargets(profile, day);
    const entries = diary.filter((e) => e.date === date);
    let consumed = sumMacros(entries.map((e) => e.macros));
    const libre = day.dayType === 'libre';
    if (libre && day.aiEstimate) consumed = sumMacros([consumed, day.aiEstimate]);
    const past = date < today;
    const hasData = entries.length > 0 || (libre && !!day.aiEstimate);
    return { date, day, target, consumed, libre, past, isToday: date === today, hasData };
  });
  const sum = (list, k) => list.reduce((a, x) => a + (x[k] || 0), 0);
  const T = {}, P = {};
  for (const k of ['kcal', 'p', 'c', 'f']) {
    T[k] = Math.round(sum(rows.map((r) => r.target), k));
    // proyección: lo comido en días pasados (o su objetivo si no hay datos) + objetivo de hoy y días futuros
    P[k] = Math.round(rows.reduce((a, r) => a + (r.past ? (r.hasData ? r.consumed[k] : r.target[k]) : r.target[k]), 0));
  }
  const ratio = Object.fromEntries(Object.keys(T).map((k) => [k, T[k] ? P[k] / T[k] - 1 : 0]));
  const inRange = Object.fromEntries(Object.keys(T).map((k) => [k, ratio[k] >= MARGIN[k][0] && ratio[k] <= MARGIN[k][1]]));
  // Ajuste para los días que quedan (hoy incluido, sin días libres)
  const remaining = rows.filter((r) => !r.past && !r.libre);
  const n = remaining.length;
  const adjust = { kcal: 0, p: 0, c: 0, f: 0 };
  if (n) {
    let dk = 0;
    if (P.kcal > T.kcal * (1 + MARGIN.kcal[1])) dk = -(P.kcal - T.kcal * (1 + MARGIN.kcal[1]));
    if (P.kcal < T.kcal * (1 + MARGIN.kcal[0])) dk = T.kcal * (1 + MARGIN.kcal[0]) - P.kcal;
    let dp = 0;
    if (P.p < T.p * (1 + MARGIN.p[0])) dp = T.p * (1 + MARGIN.p[0]) - P.p; // la proteína solo sube
    adjust.kcal = Math.round(dk / n);
    adjust.p = Math.round(dp / n);
    const rest = adjust.kcal - adjust.p * 4;
    adjust.c = Math.round((rest * 0.7) / 4);
    adjust.f = Math.round((rest * 0.3) / 9);
  }
  // Consumido hasta ahora (días pasados + hoy) frente a lo esperado hasta hoy
  const soFar = rows.filter((r) => r.past || r.isToday);
  const consumedSoFar = {}, targetSoFar = {};
  for (const k of ['kcal', 'p', 'c', 'f']) {
    consumedSoFar[k] = Math.round(soFar.reduce((a, r) => a + r.consumed[k], 0));
    targetSoFar[k] = Math.round(soFar.reduce((a, r) => a + r.target[k], 0));
  }
  return { rows, T, P, ratio, inRange, adjust, remaining: n, consumedSoFar, targetSoFar };
}
