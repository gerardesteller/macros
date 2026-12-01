// Ajuste de cantidades de una receta para acercarse a unos macros, sin deformar el plato.
// La proteína principal nunca baja; aceites y salsas casi no se tocan.
export function roleOf(per100) {
  const k = per100.kcal || 0;
  if (k > 0 && (per100.f * 9) / k >= 0.6) return 'grasa';
  if (k < 60) return 'verdura';
  if (per100.p >= 10 && (per100.p * 4) / Math.max(k, 1) >= 0.3) return 'proteina';
  return 'base';
}
export const LIMITS = { proteina: [1, 1.4], base: [0.65, 1.35], verdura: [0.9, 1.5], grasa: [0.9, 1.1] };

// items: [{productId, grams, per100, available?}] · target: {kcal,p,c,f}
export function optimize(items, target, { lambda = 0.15, step = 0.05, rounds = 60 } = {}) {
  const lim = items.map((it) => {
    const [lo, hi0] = LIMITS[roleOf(it.per100)];
    const hi = it.available != null && it.grams > 0 ? Math.max(lo, Math.min(hi0, it.available / it.grams)) : hi0;
    return [lo, hi];
  });
  const f = items.map((_, i) => Math.min(Math.max(1, lim[i][0]), lim[i][1]));
  const mac = (fs) => items.reduce((a, it, i) => {
    const g = (it.grams * fs[i]) / 100;
    return { kcal: a.kcal + it.per100.kcal * g, p: a.p + it.per100.p * g, c: a.c + it.per100.c * g, f: a.f + it.per100.f * g };
  }, { kcal: 0, p: 0, c: 0, f: 0 });
  const cost = (fs) => {
    const m = mac(fs);
    const e = ((m.kcal - target.kcal) / Math.max(target.kcal, 150)) ** 2
      + 1.5 * (Math.min(0, m.p - target.p) / Math.max(target.p, 10)) ** 2 // quedarse corto de proteína pesa más
      + 0.3 * (Math.max(0, m.p - target.p) / Math.max(target.p, 10)) ** 2
      + 0.4 * ((m.c - target.c) / Math.max(target.c, 20)) ** 2
      + 0.4 * ((m.f - target.f) / Math.max(target.f, 8)) ** 2;
    return e + lambda * fs.reduce((a, x) => a + (x - 1) ** 2, 0);
  };
  let best = cost(f);
  for (let r = 0; r < rounds; r++) {
    let improved = false;
    for (let i = 0; i < f.length; i++) {
      for (const d of [step, -step]) {
        const v = Math.round((f[i] + d) * 100) / 100;
        if (v < lim[i][0] - 1e-9 || v > lim[i][1] + 1e-9) continue;
        const old = f[i];
        f[i] = v;
        const c = cost(f);
        if (c < best - 1e-9) { best = c; improved = true; } else f[i] = old;
      }
    }
    if (!improved) break;
  }
  const out = items.map((it, i) => ({ ...it, factor: f[i], newGrams: Math.round(it.grams * f[i]) }));
  const m = mac(f);
  return { items: out, macros: { kcal: Math.round(m.kcal), p: Math.round(m.p * 10) / 10, c: Math.round(m.c * 10) / 10, f: Math.round(m.f * 10) / 10 } };
}
