// Cálculos de objetivos y macros. Sin dependencias, para poder probarlos.

export const GOALS = {
  volumen:       { label: 'Volumen (ganar masa)',             kcalPct: 0.12,  proteinPerKg: 1.8, fatPct: 0.25 },
  recomposicion: { label: 'Recomposición (músculo y definido)', kcalPct: 0,   proteinPerKg: 2.2, fatPct: 0.25 },
  definicion:    { label: 'Definición',                        kcalPct: -0.15, proteinPerKg: 2.2, fatPct: 0.25 },
  adelgazar:     { label: 'Adelgazar',                         kcalPct: -0.20, proteinPerKg: 2.0, fatPct: 0.27 },
};

export const ACTIVITY = {
  1.2:   'Sedentario (oficina, poco movimiento)',
  1.375: 'Ligero (1–3 entrenos/semana)',
  1.55:  'Moderado (3–5 entrenos/semana)',
  1.725: 'Alto (6–7 entrenos/semana)',
};

// Mifflin-St Jeor
export function bmr({ weight, height, age, sex }) {
  const base = 10 * weight + 6.25 * height - 5 * age;
  return sex === 'mujer' ? base - 161 : base + 5;
}

export function tdee(profile) {
  return bmr(profile) * Number(profile.activity || 1.2);
}

// Objetivos diarios automáticos según la meta.
export function autoTargets(profile) {
  const goal = GOALS[profile.goal] || GOALS.recomposicion;
  const kcal = Math.round(tdee(profile) * (1 + goal.kcalPct));
  const p = Math.round(goal.proteinPerKg * profile.weight);
  const f = Math.round((kcal * goal.fatPct) / 9);
  const c = Math.max(0, Math.round((kcal - p * 4 - f * 9) / 4));
  return { kcal, p, c, f };
}

// Objetivos efectivos: los manuales mandan si existen.
export function targets(profile) {
  if (!profile || !profile.weight) return null;
  const auto = autoTargets(profile);
  const m = profile.manualTargets || {};
  return {
    kcal: m.kcal ?? auto.kcal,
    p: m.p ?? auto.p,
    c: m.c ?? auto.c,
    f: m.f ?? auto.f,
  };
}

const r1 = (x) => Math.round(x * 10) / 10;

// Macros de una cantidad de producto (per100 = {kcal,p,c,f} por 100 g/ml).
export function macrosFor(per100, grams) {
  const k = (Number(grams) || 0) / 100;
  return {
    kcal: Math.round((per100.kcal || 0) * k),
    p: r1((per100.p || 0) * k),
    c: r1((per100.c || 0) * k),
    f: r1((per100.f || 0) * k),
  };
}

export function sumMacros(list) {
  const t = list.reduce(
    (a, m) => ({ kcal: a.kcal + (m.kcal || 0), p: a.p + (m.p || 0), c: a.c + (m.c || 0), f: a.f + (m.f || 0) }),
    { kcal: 0, p: 0, c: 0, f: 0 }
  );
  return { kcal: Math.round(t.kcal), p: r1(t.p), c: r1(t.c), f: r1(t.f) };
}

export function scaleMacros(m, factor) {
  return { kcal: Math.round(m.kcal * factor), p: r1(m.p * factor), c: r1(m.c * factor), f: r1(m.f * factor) };
}

// Macros totales de una comida guardada (main, side o receta).
// products: Map id -> producto. Devuelve {total, perServing, grams}.
export function mealMacros(meal, products) {
  const parts = (meal.items || []).map((it) => {
    const prod = products.get(it.productId);
    const per100 = prod ? prod.per100 : it.per100 || { kcal: 0, p: 0, c: 0, f: 0 };
    return macrosFor(per100, it.grams);
  });
  const total = sumMacros(parts);
  const servings = Math.max(1, Number(meal.servings) || 1);
  const grams = (meal.items || []).reduce((a, it) => a + (Number(it.grams) || 0), 0);
  return { total, perServing: scaleMacros(total, 1 / servings), grams };
}

// Convierte nutrientes de Open Food Facts a per100.
export function per100FromOFF(n = {}) {
  let kcal = n['energy-kcal_100g'];
  if (kcal == null && n['energy_100g'] != null) kcal = n['energy_100g'] / 4.184;
  return {
    kcal: Math.round(Number(kcal) || 0),
    p: r1(Number(n['proteins_100g']) || 0),
    c: r1(Number(n['carbohydrates_100g']) || 0),
    f: r1(Number(n['fat_100g']) || 0),
  };
}

export function todayStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(dateStr, n) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return todayStr(new Date(y, m - 1, d + n));
}
