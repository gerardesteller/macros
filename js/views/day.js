// Actividad del día, día libre con IA, balance semanal e ideas para cerrar el día.
import { state, dayOf, saveDay, setDate } from '../store.js';
import { todayStr, sumMacros } from '../calc.js';
import { WORKOUTS, INTENSITY, workoutKcal, dayTargets, weekBalance, countedWorkouts, isDaily, DEFAULT_STEPS } from '../activity.js';
import { estimateDay, aiErrorText } from '../ai.js';
import { suggestions } from '../suggest.js';
import { esc, $, $$, sheet, toast, fmt, macroLine } from '../ui.js';
import { logMeal, logProduct, defaultSlot, resetTargetDate, SLOTS, openAdd } from './add.js';

// ---------- Objetivos ----------
export function balance() {
  return weekBalance(state.profile, state.days, state.weekDiary, state.week, todayStr());
}

// Objetivo del día: hoy y días futuros incluyen el ajuste semanal.
export function targetsFor(date, wb = balance()) {
  const day = dayOf(date);
  const adj = date >= todayStr() && day.dayType !== 'libre' ? wb.adjust : null;
  return dayTargets(state.profile, day, adj && (adj.kcal || adj.p) ? adj : null);
}

export function consumedFor(date) {
  const entries = state.weekDiary.filter((e) => e.date === date);
  const day = dayOf(date);
  const list = entries.map((e) => e.macros);
  if (day.dayType === 'libre' && day.aiEstimate) list.push(day.aiEstimate);
  return sumMacros(list);
}

// ---------- Actividad ----------
export function activityCard(date, t) {
  if (!isDaily(state.profile)) return '';
  const day = dayOf(date);
  const ws = day.workouts || [];
  const counted = countedWorkouts(day);
  const wl = ws.length
    ? ws.map((w) => `${esc(WORKOUTS[w.type]?.label || 'Entreno')} ${fmt(w.minutes)} min${w.done ? ' ✓' : ' (plan)'}`).join(' · ')
    : 'Sin entreno';
  return `<button class="card activity" id="act-open">
    <div class="act-row"><span class="act-ico">👟</span><span><b>${fmt(t.steps)}</b> pasos${t.stepsEstimated ? ' <span class="muted small">(estimado)</span>' : ''}</span><span class="muted small">+${fmt(t.stepsKcal)} kcal</span></div>
    <div class="act-row"><span class="act-ico">🏋️</span><span>${wl}</span><span class="muted small">${counted.length ? `+${fmt(t.workoutKcal)} kcal` : ''}</span></div>
  </button>`;
}

export function activitySheet(date) {
  const day = dayOf(date);
  const p = state.profile;
  const ws = structuredClone(day.workouts || []);
  let steps = day.steps ?? '';
  sheet('Actividad del día', (body, close) => {
    const draw = () => {
      body.innerHTML = `
        <label class="field"><span>Pasos</span>
          <input class="input" id="ac-steps" inputmode="numeric" value="${esc(steps)}" placeholder="Habitual: ${fmt(p.usualSteps ?? DEFAULT_STEPS)}"></label>
        <p class="muted small">Si lo dejas vacío se usan tus pasos habituales. Puedes rellenarlo solo con un atajo de la app Atajos (en Perfil te explico cómo).</p>
        <h3 class="sec">Entrenos</h3>
        ${ws.map((w, i) => `<div class="wk card-in">
          <div class="grid2">
            <label class="field"><span>Tipo</span><select class="input" data-w="${i}" data-k="type">${Object.entries(WORKOUTS).map(([k, v]) => `<option value="${k}" ${k === w.type ? 'selected' : ''}>${v.label}</option>`).join('')}</select></label>
            <label class="field"><span>Minutos</span><input class="input" data-w="${i}" data-k="minutes" inputmode="numeric" value="${esc(w.minutes)}"></label>
            <label class="field"><span>Intensidad</span><select class="input" data-w="${i}" data-k="intensity">${Object.entries(INTENSITY).map(([k, v]) => `<option value="${k}" ${k === (w.intensity || 'normal') ? 'selected' : ''}>${v.label}</option>`).join('')}</select></label>
            <label class="field"><span>Hora</span><input class="input" type="time" data-w="${i}" data-k="time" value="${esc(w.time || '')}"></label>
          </div>
          <div class="seg">${[['plan', 'Planificado'], ['done', 'Hecho']].map(([k, v]) => `<button class="seg-btn ${(w.done ? 'done' : 'plan') === k ? 'on' : ''}" data-state="${i}:${k}">${v}</button>`).join('')}</div>
          ${w.done ? `<div class="rating"><span class="muted small">¿Qué tal fue?</span>${[1, 2, 3, 4, 5].map((r) => `<button class="chip ${w.rating === r ? 'on' : ''}" data-rate="${i}:${r}">${r}</button>`).join('')}</div>` : ''}
          <div class="wk-foot"><span class="muted small">≈ +${fmt(workoutKcal(w, p.weight))} kcal</span><button class="link danger-t" data-rm="${i}">Quitar</button></div>
        </div>`).join('')}
        <button class="btn full" id="ac-add">+ Añadir entreno</button>
        <button class="btn primary full" id="ac-save">Guardar</button>`;
    };
    const read = () => {
      const si = $('#ac-steps', body);
      if (si) steps = si.value.trim();
      $$('[data-w]', body).forEach((el) => {
        const w = ws[Number(el.dataset.w)];
        w[el.dataset.k] = el.dataset.k === 'minutes' ? Number(el.value) || 0 : el.value;
      });
    };
    body.addEventListener('change', (e) => { if (e.target.matches('[data-w]')) { read(); draw(); } });
    body.addEventListener('click', (e) => {
      const st = e.target.closest('[data-state]');
      if (st) { read(); const [i, k] = st.dataset.state.split(':'); ws[i].done = k === 'done'; draw(); return; }
      const rt = e.target.closest('[data-rate]');
      if (rt) { read(); const [i, r] = rt.dataset.rate.split(':'); ws[i].rating = Number(r); draw(); return; }
      const rm = e.target.closest('[data-rm]');
      if (rm) { read(); ws.splice(Number(rm.dataset.rm), 1); draw(); return; }
      if (e.target.closest('#ac-add')) {
        read();
        const last = ws[ws.length - 1];
        ws.push({ id: Date.now().toString(36), type: last?.type || 'pesas', minutes: last?.minutes || 60, intensity: 'normal', done: date < todayStr(), time: '' });
        draw();
        return;
      }
      if (e.target.closest('#ac-save')) {
        read();
        saveDay(date, { steps: steps === '' ? null : Number(steps) || 0, workouts: ws.filter((w) => w.minutes > 0) });
        close();
        toast('Actividad guardada');
      }
    });
    draw();
  });
}

// ---------- Día libre ----------
export function freeDayCard(date) {
  const day = dayOf(date);
  const est = day.aiEstimate;
  return `<section class="card free">
    <div class="slot-head"><h2>Día libre</h2><button class="link" id="fd-normal">Volver a día normal</button></div>
    <p class="muted small">Hoy no se compara con tu objetivo diario, pero lo que comas cuenta para la semana.</p>
    ${est ? `<p class="macro-preview">${macroLine(est)}</p>
      ${day.freeText ? `<p class="muted small quote">“${esc(day.freeText)}”</p>` : ''}
      <button class="btn full" id="fd-edit">Editar descripción</button>`
      : `<button class="btn primary full" id="fd-edit">Describir lo que he comido</button>`}
  </section>`;
}

export function freeDaySheet(date, { onSaved } = {}) {
  const day = dayOf(date);
  let est = day.aiEstimate ? { ...day.aiEstimate } : null;
  sheet('Día libre', (body, close) => {
    const draw = (status = '') => {
      body.innerHTML = `
        <p class="muted">Cuenta lo que has comido hoy, como se lo dirías a alguien. La IA calcula los macros aproximados.</p>
        <textarea class="input area" id="fd-text" rows="5" placeholder="Desayuné tostadas con aceite y café con leche, comí un menú del día con paella y filete, y cené pizza con dos cervezas">${esc($('#fd-text', body)?.value ?? day.freeText ?? '')}</textarea>
        <button class="btn full" id="fd-ai">${status === 'loading' ? 'Calculando…' : 'Calcular con IA'}</button>
        ${status && status !== 'loading' ? `<p class="note">${esc(status)}</p>` : ''}
        ${est && est.items?.length ? `<div class="list">${est.items.map((i) => `<div class="row static"><div class="row-main"><div class="row-title">${esc(i.name)}</div><div class="row-sub">${macroLine(i)}</div></div></div>`).join('')}</div>` : ''}
        ${est?.note ? `<p class="muted small">${esc(est.note)}</p>` : ''}
        <p class="sec">Total del día (puedes corregirlo)</p>
        <div class="grid4">${[['kcal', 'kcal'], ['p', 'Proteína'], ['c', 'Carbos'], ['f', 'Grasa']].map(([k, l]) => `<label class="field"><span>${l}</span><input class="input" data-m="${k}" inputmode="numeric" value="${est ? esc(est[k]) : ''}"></label>`).join('')}</div>
        <button class="btn primary full" id="fd-save">Guardar día libre</button>`;
    };
    body.addEventListener('click', async (e) => {
      if (e.target.closest('#fd-ai')) {
        const text = $('#fd-text', body).value.trim();
        if (text.length < 5) { toast('Escribe qué has comido'); return; }
        draw('loading');
        try {
          est = await estimateDay(text);
          draw();
        } catch (err) {
          console.error(err);
          draw(aiErrorText(err));
        }
        return;
      }
      if (e.target.closest('#fd-save')) {
        const m = {};
        $$('[data-m]', body).forEach((i) => (m[i.dataset.m] = Math.round(Number(i.value) || 0)));
        if (!m.kcal) { toast('Calcula con IA o pon al menos las kcal'); return; }
        saveDay(date, {
          dayType: 'libre', checkinDone: true, freeText: $('#fd-text', body).value.trim(),
          aiEstimate: { ...m, items: est?.items || [], note: est?.note || '' },
        });
        close();
        toast('Día libre guardado');
        onSaved?.();
      }
    });
    draw();
  });
}

// ---------- Revisión de la noche ----------
let checkinShown = null;
export function maybeCheckin(date) {
  const t = todayStr();
  if (date !== t || checkinShown === t) return;
  const hour = new Date().getHours();
  if (hour < (state.profile.checkinHour ?? 20)) return;
  const day = dayOf(t);
  if (day.dayType === 'libre' || day.checkinDone) return;
  if (state.weekDiary.some((e) => e.date === t)) return;
  checkinShown = t;
  sheet('¿Qué tal el día?', (body, close) => {
    body.innerHTML = `
      <p>Hoy todavía no has apuntado nada.</p>
      <button class="btn primary full" id="ci-log">Apuntar ahora</button>
      <button class="btn full" id="ci-free">Ha sido día libre</button>
      <button class="link full" id="ci-skip">Ahora no</button>`;
    $('#ci-log', body).onclick = () => { close(); openAdd(); };
    $('#ci-free', body).onclick = () => { close(); freeDaySheet(t); };
    $('#ci-skip', body).onclick = () => { saveDay(t, { checkinDone: true }); close(); };
  });
}

// ---------- Semana ----------
const pct = (x) => `${x > 0 ? '+' : ''}${Math.round(x * 100)} %`;

export function weekCard(wb) {
  const ok = wb.inRange.kcal && wb.inRange.p;
  const adj = wb.adjust;
  const done = wb.consumedSoFar, exp = wb.targetSoFar;
  return `<button class="card week" id="wk-open">
    <div class="slot-head"><h2>Semana</h2><span class="pill ${ok ? 'ok' : 'warn'}">${ok ? 'En rango' : 'Fuera de rango'}</span></div>
    <div class="wk-mini">
      <span>Kcal <b>${fmt(done.kcal)}</b> / ${fmt(exp.kcal)}</span>
      <span>Proteína <b>${fmt(done.p)}</b> / ${fmt(exp.p)} g</span>
    </div>
    ${adj.kcal || adj.p ? `<p class="muted small">Objetivo de los próximos días ajustado: ${adj.kcal ? `${adj.kcal > 0 ? '+' : ''}${fmt(adj.kcal)} kcal` : ''}${adj.kcal && adj.p ? ' · ' : ''}${adj.p ? `+${fmt(adj.p)} g proteína` : ''} por día.</p>` : '<p class="muted small">Hasta hoy, frente a lo previsto. Toca para ver la semana.</p>'}
  </button>`;
}

function weekChart(wb) {
  const names = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const max = Math.max(...wb.rows.map((r) => Math.max(r.consumed.kcal, r.target.kcal)), 1) * 1.08;
  const H = 140;
  const tAvg = wb.rows.reduce((a, r) => a + r.target.kcal, 0) / 7;
  const withData = wb.rows.filter((r) => r.hasData);
  const avg = withData.length ? withData.reduce((a, r) => a + r.consumed.kcal, 0) / withData.length : 0;
  return `<section class="card">
    <div class="muted small"><b>Calorías · media diaria</b></div>
    <div class="wk-big">${withData.length ? fmt(avg) : '—'} <span>kcal</span></div>
    <div class="wbars">
      <div class="wbars-t" style="bottom:${(tAvg / max) * H + 22}px"><span class="wbars-tl">Objetivo ${fmt(tAvg)}</span></div>
      <div class="wbars-g">${wb.rows.map((r, i) => {
        const cls = !r.hasData ? '' : r.libre ? 'libre' : r.consumed.kcal > r.target.kcal * 1.1 ? 'over' : 'ok';
        return `<button class="wbar ${r.isToday ? 'today' : ''}" data-goto="${r.date}" aria-label="${names[i]}: ${fmt(r.consumed.kcal)} de ${fmt(r.target.kcal)} kcal">
          <i class="${cls}" style="height:${Math.max(6, r.hasData ? (r.consumed.kcal / max) * H : 6)}px"></i><span>${names[i]}</span></button>`;
      }).join('')}</div>
    </div>
    <p class="muted small">Verde: dentro · naranja: más del 10 % por encima · gris: día libre</p>
  </section>`;
}

function macroAvg(wb) {
  const rows = wb.rows.filter((r) => r.hasData);
  if (!rows.length) return '';
  const avg = (k, src) => rows.reduce((a, r) => a + r[src][k], 0) / rows.length;
  const m = [['p', 'Proteína', 'var(--p)'], ['c', 'Carbohidratos', 'var(--c)'], ['f', 'Grasa', 'var(--f)']];
  return `<section class="card mavg"><div class="muted small"><b>Macros · media de los días apuntados</b></div>
    ${m.map(([k, n, col]) => { const v = avg(k, 'consumed'), t = avg(k, 'target'); return `<div>
      <div class="mavg-top"><b>${n}</b><span>${fmt(v)} / ${fmt(t)} g</span></div>
      <div class="mavg-t"><i style="width:${Math.min(100, t ? (v / t) * 100 : 0)}%;background:${col}"></i></div></div>`; }).join('')}
  </section>`;
}

export function weekSheet() {
  const wb = balance();
  const lab = { kcal: 'Calorías', p: 'Proteína', c: 'Carbohidratos', f: 'Grasas' };
  sheet('Tu semana', (body) => {
    body.innerHTML = `
      ${weekChart(wb)}
      ${macroAvg(wb)}
      <h3 class="sec">Previsión de la semana</h3>
      <p class="muted small">Lo comido hasta ayer más el objetivo de hoy y los días que quedan, frente al objetivo semanal.</p>
      ${Object.keys(lab).map((k) => `<div class="wk-line ${wb.inRange[k] ? '' : 'out'}">
        <span>${lab[k]}</span><span>${fmt(wb.P[k])} / ${fmt(wb.T[k])}${k === 'kcal' ? '' : ' g'}</span>
        <span class="pill ${wb.inRange[k] ? 'ok' : 'warn'}">${pct(wb.ratio[k])}</span></div>`).join('')}
      <p class="muted small">Margen permitido: ±30 % en calorías, carbohidratos y grasas; proteína entre −15 % y +30 %.</p>
      ${wb.adjust.kcal || wb.adjust.p
        ? `<p class="note">Para cerrar la semana dentro del margen, los ${wb.remaining} días que quedan llevan un ajuste de ${wb.adjust.kcal ? `${wb.adjust.kcal > 0 ? '+' : ''}${fmt(wb.adjust.kcal)} kcal` : ''}${wb.adjust.kcal && wb.adjust.p ? ' y ' : ''}${wb.adjust.p ? `+${fmt(wb.adjust.p)} g de proteína` : ''} por día. La proteína nunca se baja.</p>`
        : '<p class="note">Vas dentro del margen: no hace falta ajustar nada.</p>'}
      <div class="list">${wb.rows.map((r) => `<button class="row" data-goto="${r.date}"><div class="row-main">
        <div class="row-title">${new Date(r.date + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' })}${r.libre ? ' · día libre' : ''}</div>
        <div class="row-sub">${r.hasData ? `${fmt(r.consumed.kcal)} / ${fmt(r.target.kcal)} kcal · P ${fmt(r.consumed.p)} / ${fmt(r.target.p)} g` : r.past ? 'Sin datos (cuenta como objetivo)' : `Objetivo ${fmt(r.target.kcal)} kcal · P ${fmt(r.target.p)} g`}</div></div></button>`).join('')}</div>`;
    body.onclick = (e) => {
      const g = e.target.closest('[data-goto]');
      if (g) { setDate(g.dataset.goto); location.hash = '#/hoy'; document.querySelector('.sheet-wrap [data-close]')?.click(); }
    };
  });
}

// ---------- Ideas para cerrar el día ----------
export function ideasSheet(rem) {
  const list = suggestions(state, rem);
  sheet('Ideas para cerrar el día', (body, close) => {
    body.innerHTML = `
      <p class="muted">Te faltan <b>${macroLine(rem)}</b>.</p>
      ${!list.length ? `<p class="note">${rem.kcal < 120 ? 'Ya casi lo tienes: no hace falta añadir nada más.' : 'Crea algunos mains, sides o recetas, o añade lo que tienes en casa, para recibir ideas.'}</p>` : ''}
      ${list.map((c, i) => {
        const title = c.kind === 'product'
          ? `${esc(c.product.name)} · ${fmt(c.grams)} ${c.product.liquid ? 'ml' : 'g'}`
          : c.parts.map((p) => `${esc(p.meal.name)}${p.x !== 1 ? ` ×${fmt(p.x, 2)}` : ''}`).join(' + ');
        const after = { kcal: rem.kcal - c.macros.kcal, p: rem.p - c.macros.p };
        return `<div class="idea">
          <div class="row-title">${title}</div>
          <div class="row-sub">${macroLine(c.macros)}</div>
          <div class="row-sub muted">Quedaría: ${fmt(after.kcal)} kcal · P ${fmt(after.p)} g${c.avail?.ok >= 1 ? ' · lo tienes en casa' : c.avail?.ok > 0 ? ' · tienes parte en casa' : ''}${c.avail?.soon ? ' · gasta algo que caduca' : ''}</div>
          <button class="btn small-b" data-idea="${i}">Añadir a ${SLOTS[defaultSlot()].toLowerCase()}</button>
        </div>`;
      }).join('')}`;
    body.onclick = (e) => {
      const b = e.target.closest('[data-idea]');
      if (!b) return;
      const c = list[Number(b.dataset.idea)];
      const slot = defaultSlot();
      resetTargetDate();
      if (c.kind === 'product') logProduct(c.product, slot, { qty: c.grams, unit: c.product.liquid ? 'ml' : 'g', grams: c.grams, deduct: true });
      else {
        const groupId = Date.now().toString(36);
        const groupName = c.parts.map((p) => p.meal.name).join(' + ');
        for (const p of c.parts) logMeal(p.meal, slot, p.x, c.parts.length > 1 ? { groupId, groupName } : {});
      }
      close();
      toast('Añadido');
    };
  });
}

// ---------- Pasos desde Atajos (?steps=N) ----------
export function applyStepsFromUrl() {
  const u = new URL(location.href);
  const steps = u.searchParams.get('steps');
  if (steps == null) return;
  const date = u.searchParams.get('date') || todayStr();
  const n = Math.round(Number(steps));
  if (n >= 0) {
    saveDay(date, { steps: n });
    toast(`${fmt(n)} pasos guardados`);
  }
  u.searchParams.delete('steps');
  u.searchParams.delete('date');
  history.replaceState(null, '', u.pathname + u.search + u.hash);
}
