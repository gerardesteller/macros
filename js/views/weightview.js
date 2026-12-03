// Pantalla y tarjetas de peso.
import { state, saveWeight, deleteWeight, saveProfile } from '../store.js';
import { todayStr, addDays, GOALS } from '../calc.js';
import { recentAvg, weightReview, shouldSyncWeight } from '../weight.js';
import { esc, $, sheet, toast, fmt } from '../ui.js';

const kgTxt = (x, d = 2) => `${fmt(x, d)} kg`;
const signed = (x, d = 2) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${fmt(Math.abs(x), d)}`;

export function weightInfo() {
  const today = todayStr();
  const todayW = state.weights.find((x) => x.date === today);
  const r = weightReview(state.profile, state.weights, today);
  return { today: todayW?.kg || null, avg: recentAvg(state.weights, today), review: r.due ? 'revisión lista' : r.daysLeft ? `revisión en ${r.daysLeft} d` : '' };
}

export function weightCard() {
  const today = todayStr();
  const todayW = state.weights.find((w) => w.date === today);
  const avg = recentAvg(state.weights, today);
  const r = weightReview(state.profile, state.weights, today);
  return `<button class="card weight" id="wt-open">
    <div class="act-row"><span class="act-ico">⚖️</span>
      <span>${todayW ? `Hoy <b>${kgTxt(todayW.kg)}</b>` : 'Apunta tu peso de hoy'}${avg ? ` · media 7 días ${kgTxt(avg)}` : ''}</span>
      <span class="muted small">${r.due ? 'Revisión lista' : r.daysLeft ? `revisión en ${r.daysLeft} d` : ''}</span></div>
  </button>`;
}

// Tarjeta de revisión cada 2 semanas (si toca).
export function reviewCard() {
  const r = weightReview(state.profile, state.weights, todayStr());
  if (!r.due) return '';
  const g = GOALS[state.profile.goal] || GOALS.recomposicion;
  const k = r.kgPerWeek;
  const msg = r.delta === 0 ? 'Vas al ritmo esperado'
    : r.delta < 0 ? (r.expected[1] <= 0 ? (k > 0 ? 'Subes en lugar de bajar' : 'Bajas más despacio de lo esperado') : 'Subes más rápido de lo esperado')
    : (r.expected[0] >= 0 ? (k < 0 ? 'Bajas en lugar de subir' : 'Subes más despacio de lo esperado') : 'Bajas más rápido de lo esperado');
  return `<section class="card review">
    <h2>Revisión de 2 semanas</h2>
    <p class="small">Tu media ha pasado de ${kgTxt(r.previous, 2)} a ${kgTxt(r.recent, 2)}: <b>${signed(r.kgPerWeek)} kg/semana</b> (${signed(r.changePct)} %).
      Para ${esc(g.label.toLowerCase())} se espera de ${signed(r.expectedKg[0])} a ${signed(r.expectedKg[1])} kg/semana.</p>
    <p class="small"><b>${msg}.</b> ${r.delta ? `Propongo ${r.delta > 0 ? 'subir' : 'bajar'} ${Math.abs(r.delta)} kcal al día (sobre todo carbohidratos y grasa; la proteína no cambia).` : 'No hace falta cambiar nada.'}</p>
    <div class="quick">${r.delta ? `<button class="btn primary" id="rv-apply">Aplicar ${signed(r.delta, 0)} kcal</button><button class="btn" id="rv-skip">Ahora no</button>` : '<button class="btn" id="rv-skip">Entendido</button>'}</div>
  </section>`;
}

export function bindReview(root) {
  const r = weightReview(state.profile, state.weights, todayStr());
  const p = state.profile;
  const apply = $('#rv-apply', root);
  if (apply) apply.onclick = () => {
    const sync = shouldSyncWeight(p, r.recent) ? { weight: Math.round(r.recent * 10) / 10 } : {};
    saveProfile({ ...p, ...sync, kcalAdjust: (Number(p.kcalAdjust) || 0) + r.delta, lastReview: todayStr() });
    toast(`Objetivo ${r.delta > 0 ? 'subido' : 'bajado'} ${Math.abs(r.delta)} kcal${sync.weight ? ` y peso actualizado a ${kgTxt(sync.weight)}` : ''}`);
  };
  const skip = $('#rv-skip', root);
  if (skip) skip.onclick = () => saveProfile({ ...p, lastReview: todayStr() });
}

function chart(weights) {
  if (weights.length < 2) return '';
  const W = 340, H = 140, pad = 26;
  const xs = weights.map((w) => w.kg);
  const mid = (Math.min(...xs) + Math.max(...xs)) / 2;
  const half = Math.max(1, (Math.max(...xs) - Math.min(...xs)) / 2 + 0.3);
  const lo = mid - half, hi = mid + half;
  const t0 = new Date(weights[0].date).getTime(), t1 = new Date(weights[weights.length - 1].date).getTime() || t0 + 1;
  const X = (d) => pad + ((new Date(d).getTime() - t0) / Math.max(1, t1 - t0)) * (W - pad - 8);
  const Y = (kg) => 8 + (1 - (kg - lo) / (hi - lo)) * (H - 30);
  const avgPts = weights.map((w) => {
    const from = addDays(w.date, -6);
    const win = weights.filter((x) => x.date >= from && x.date <= w.date);
    return [X(w.date), Y(win.reduce((a, b) => a + b.kg, 0) / win.length)];
  });
  return `<svg class="wchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolución del peso y su media de 7 días">
    <text x="2" y="${Y(hi) + 10}" class="wc-lab">${fmt(hi, 1)}</text>
    <text x="2" y="${Y(lo) - 2}" class="wc-lab">${fmt(lo, 1)}</text>
    ${weights.map((w) => `<circle cx="${X(w.date)}" cy="${Y(w.kg)}" r="3" class="wt-dot"/>`).join('')}
    <polyline points="${avgPts.map((p) => p.join(',')).join(' ')}" class="wt-avg" fill="none"/>
  </svg>`;
}

export function weightSheet() {
  const today = todayStr();
  sheet('Peso', (body) => {
    const draw = () => {
      const todayW = state.weights.find((w) => w.date === today);
      const last = [...state.weights].reverse().slice(0, 14);
      const r = weightReview(state.profile, state.weights, today);
      body.innerHTML = `
        <div class="amount"><input class="input big" id="wt-kg" inputmode="decimal" value="${esc(todayW ? String(todayW.kg).replace('.', ',') : '')}" placeholder="${esc(String(state.profile.weight).replace('.', ','))}"><span class="unit">kg</span></div>
        <button class="btn primary full" id="wt-save">Guardar peso de hoy</button>
        <p class="muted small">Pésate en ayunas y después de ir al baño, 3 o más días por semana. Lo importante es la media de 7 días, no un día suelto.</p>
        ${chart(state.weights.slice(-60))}
        ${state.weights.length >= 2 ? '<p class="muted small center">Puntos: pesajes · línea: media de 7 días</p>' : ''}
        <p class="small">${r.due ? 'La revisión de 2 semanas está lista: la verás en Hoy.' : r.daysLeft ? `Próxima revisión en ${r.daysLeft} días.` : r.reason === 'faltan pesajes' ? 'Para la revisión necesito al menos 3 pesajes en cada una de las dos últimas semanas.' : 'Empieza a apuntar tu peso para que pueda ajustar tus calorías.'}
          ${Number(state.profile.kcalAdjust) ? ` Ajuste acumulado: ${signed(Number(state.profile.kcalAdjust), 0)} kcal/día.` : ''}</p>
        ${last.length ? `<div class="list">${last.map((w) => `<div class="row static"><div class="row-main"><div class="row-title">${kgTxt(w.kg)}</div>
          <div class="row-sub">${new Date(w.date + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' })}</div></div>
          <button class="icon-btn" data-wdel="${w.date}" aria-label="Borrar">✕</button></div>`).join('')}</div>` : ''}
        ${Number(state.profile.kcalAdjust) ? '<button class="link full" id="wt-reset">Quitar el ajuste acumulado</button>' : ''}`;
    };
    body.onclick = (e) => {
      if (e.target.closest('#wt-save')) {
        const kg = Number($('#wt-kg', body).value.replace(',', '.'));
        if (!(kg > 25 && kg < 400)) { toast('Escribe tu peso en kg'); return; }
        saveWeight(today, Math.round(kg * 10) / 10);
        const avg = recentAvg(state.weights, today);
        if (shouldSyncWeight(state.profile, avg)) {
          saveProfile({ ...state.profile, weight: Math.round(avg * 10) / 10 });
          toast(`Peso guardado. Tu media cambió más de un 3 %: recalculo los macros con ${kgTxt(avg)}`);
        } else toast('Peso guardado');
        draw();
        return;
      }
      const d = e.target.closest('[data-wdel]');
      if (d) { deleteWeight(d.dataset.wdel); draw(); return; }
      if (e.target.closest('#wt-reset')) { saveProfile({ ...state.profile, kcalAdjust: 0 }); toast('Ajuste quitado'); draw(); }
    };
    draw();
  });
}
