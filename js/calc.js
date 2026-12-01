// Cálculos de objetivos y macros. Sin dependencias, para poder probarlos.

// Modelos de cálculo (especificación "Cálculo de calorías y macros", proyecto Comida).
// ritmo = % del peso por semana esperado [mín, máx]
export const GOALS = {
  volumen: {
    label: 'Volumen',
    desc: 'Ganar la máxima masa muscular posible aceptando una ganancia moderada de grasa.',
    who: 'Quieres crecer y no te importa hacer una definición después.',
    rule: 'Mantenimiento +10 % (principiante +15 %, avanzado +5 %)',
    protein: 1.8, fatPct: 0.25, ritmo: [0.25, 0.5],
  },
  definicion: {
    label: 'Definición',
    desc: 'Perder grasa conservando el músculo para que se marque más.',
    who: 'Ya entrenas y estás relativamente delgado.',
    rule: 'Mantenimiento −20 %, con un déficit máximo de 500 kcal',
    protein: 2.2, fatPct: 0.25, ritmo: [-1, -0.5],
  },
  recomposicion: {
    label: 'Recomposición',
    desc: 'Perder grasa y ganar músculo a la vez; el cambio se ve en el espejo y las medidas, no en la báscula.',
    who: 'Principiantes, personas que vuelven a entrenar o con algo de grasa de sobra.',
    rule: 'Mantenimiento −10 %, con un déficit máximo de 300 kcal',
    protein: 2.3, fatPct: 0.25, ritmo: [-0.25, 0],
  },
  musculo_sin_grasa: {
    label: 'Ganar músculo sin ganar grasa',
    desc: 'Ganar músculo despacio manteniendo tu nivel de grasa actual.',
    who: 'Estás contento con tu nivel de grasa y no quieres ni volumen ni definición.',
    rule: 'Mantenimiento +3 %',
    protein: 2.0, fatPct: 0.25, ritmo: [0, 0.25],
  },
  adelgazar: {
    label: 'Adelgazar',
    desc: 'Bajar de peso, sobre todo grasa; la báscula es la prioridad.',
    who: 'Partes con más grasa corporal y tu meta principal es perder peso.',
    rule: 'Mantenimiento −25 %, con un déficit máximo de 750 kcal (1.000 si el IMC es 30 o más)',
    protein: 1.8, fatPct: 0.30, ritmo: [-1, -0.5],
  },
};

export const EXPERIENCE = { principiante: 0.15, intermedio: 0.10, avanzado: 0.05 };

export const ACTIVITY = {
  1.2:   'Sedentario (oficina, poco movimiento)',
  1.375: 'Ligero (1–3 entrenos/semana)',
  1.55:  'Moderado (3–5 entrenos/semana)',
  1.725: 'Alto (6–7 entrenos/semana)',
  1.9:   'Muy alto (trabajo físico + entreno)',
};

// Mifflin-St Jeor
export function bmr({ weight, height, age, sex }) {
  const base = 10 * weight + 6.25 * height - 5 * age;
  return sex === 'mujer' ? base - 161 : base + 5;
}

export function tdee(profile) {
  return bmr(profile) * Number(profile.activity || 1.2);
}

export const bmi = (p) => p.weight / (p.height / 100) ** 2;

// Mínimo de seguridad: nunca por debajo del basal ni de 1.500 (hombre) / 1.200 (mujer) kcal.
export const minKcal = (p) => Math.max(bmr(p), p.sex === 'mujer' ? 1200 : 1500);

// Calorías del objetivo a partir de un mantenimiento dado.
export function goalKcal(profile, maint) {
  const goal = profile.goal in GOALS ? profile.goal : 'recomposicion';
  let k;
  switch (goal) {
    case 'volumen': k = maint * (1 + (EXPERIENCE[profile.experience] ?? EXPERIENCE.intermedio)); break;
    case 'definicion': k = maint - Math.min(maint * 0.2, 500); break;
    case 'recomposicion': k = maint - Math.min(maint * 0.1, 300); break;
    case 'musculo_sin_grasa': k = maint * 1.03; break;
    case 'adelgazar': k = maint - Math.min(maint * 0.25, bmi(profile) >= 30 ? 1000 : 750); break;
  }
  // Ajuste acumulado de las revisiones de peso (±125 kcal cada vez).
  k += Number(profile.kcalAdjust) || 0;
  return Math.max(k, minKcal(profile));
}

// Reparto: proteína → grasa → carbohidratos (resto). Devuelve también avisos.
export function splitMacros(profile, kcal) {
  const goal = GOALS[profile.goal] || GOALS.recomposicion;
  const ref = bmi(profile) >= 30 ? 25 * (profile.height / 100) ** 2 : profile.weight;
  const p = goal.protein * ref;
  const fMin = 0.6 * profile.weight;
  let f = Math.max((kcal * goal.fatPct) / 9, fMin);
  let c = (kcal - p * 4 - f * 9) / 4;
  const warnings = [];
  if (c < 0) {
    f = Math.max(fMin, (kcal - p * 4) / 9);
    c = Math.max(0, (kcal - p * 4 - f * 9) / 4);
    warnings.push('Calorías muy bajas: carbohidratos al mínimo.');
  }
  return { p: Math.round(p), c: Math.round(c), f: Math.round(f), warnings, refWeight: ref };
}

// Objetivos diarios automáticos según la meta.
export function autoTargets(profile) {
  const maint = tdee(profile);
  const kcal = Math.round(goalKcal(profile, maint));
  const m = splitMacros(profile, kcal);
  return { kcal, p: m.p, c: m.c, f: m.f, maint: Math.round(maint), warnings: m.warnings };
}

// Ritmo esperado en kg/semana con el peso actual.
export function expectedRate(profile) {
  const g = GOALS[profile.goal] || GOALS.recomposicion;
  return g.ritmo.map((pct) => Math.round(profile.weight * pct) / 100);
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
