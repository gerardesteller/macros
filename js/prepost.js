// Tendencias preentreno y postentreno a partir del diario y de la hora de los entrenos.
const SLOT_TIME = { desayuno: 8.5, comida: 14, snacks: 17.5, cena: 21 };
const hm = (s) => { const [h, m] = String(s || '').split(':').map(Number); return Number.isFinite(h) ? h + (m || 0) / 60 : null; };

// Hora (decimal) a la que se comió: la hora a la que se apuntó si fue ese mismo día; si no, la típica de la comida.
export function entryHour(e) {
  if (e.createdAt) {
    const d = new Date(e.createdAt);
    const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (ds === e.date) return d.getHours() + d.getMinutes() / 60;
  }
  return SLOT_TIME[e.slot] ?? 13;
}

// days: Map fecha -> {workouts:[{time, minutes, done, rating}]}
// Devuelve { pre: [{key, name, kind, refId, score, count}], post: [...] }
export function prePostTrends(history, days, { minCount = 2 } = {}) {
  const acc = { pre: new Map(), post: new Map() };
  for (const e of history) {
    const day = days.get(e.date);
    const ws = (day?.workouts || []).filter((w) => hm(w.time) != null);
    if (!ws.length) continue;
    const t = entryHour(e);
    for (const w of ws) {
      const start = hm(w.time);
      const end = start + (Number(w.minutes) || 60) / 60;
      const kind = start - t > 0 && start - t <= 3 ? 'pre' : t - end >= -0.25 && t - end <= 2 ? 'post' : null;
      if (!kind) continue;
      const key = `${e.kind}:${e.refId}`;
      const cur = acc[kind].get(key) || { key, name: e.name.replace(/ \(modificada\)$/, ''), kind: e.kind, refId: e.refId, count: 0, score: 0 };
      cur.count += 1;
      cur.score += 1 + (w.rating ? (w.rating - 3) * 0.5 : 0); // mejor entreno → más peso
      acc[kind].set(key, cur);
    }
  }
  const top = (m) => [...m.values()].filter((x) => x.count >= minCount).sort((a, b) => b.score - a.score || b.count - a.count);
  return { pre: top(acc.pre), post: top(acc.post) };
}

// ¿Estamos antes o después de un entreno de hoy?
export function workoutWindow(day, now = new Date()) {
  const h = now.getHours() + now.getMinutes() / 60;
  for (const w of day?.workouts || []) {
    const start = hm(w.time);
    if (start == null) continue;
    const end = start + (Number(w.minutes) || 60) / 60;
    if (start - h > 0 && start - h <= 4 && !w.done) return { kind: 'pre', w, inHours: start - h };
    if (h - end >= -0.25 && h - end <= 2.5) return { kind: 'post', w };
  }
  return null;
}
