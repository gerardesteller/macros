// Perfil: datos personales, meta y objetivos (automáticos o manuales).
import { state, saveProfile } from '../store.js';
import { GOALS, ACTIVITY, autoTargets, bmr, tdee } from '../calc.js';
import { auth, login } from '../fb.js';
import { esc, $, $$, toast, fmt } from '../ui.js';

export function renderProfile(root, { onboarding = false } = {}) {
  const p = {
    sex: 'hombre', age: '', height: '', weight: '', activity: 1.375, goal: 'recomposicion', manualTargets: null,
    activityMode: 'diario', usualSteps: 7000, checkinHour: 20,
    ...(state.profile || {}),
  };
  const isReady = () => p.age > 0 && p.height > 0 && p.weight > 0;
  const baseTargets = () => autoTargets(p.activityMode === 'diario' ? { ...p, activity: 1.2 } : p);
  const targetsHtml = () => {
    const ready = isReady();
    const auto = ready ? baseTargets() : null;
    const manual = !!p.manualTargets;
    const t = manual ? p.manualTargets : auto;
    return `        ${ready ? `<p class="muted small">Metabolismo basal ${fmt(bmr(p))} kcal · ${p.activityMode === 'diario' ? `objetivo base sin pasos ni entrenos; cada día se suma la actividad que apuntes` : `gasto estimado ${fmt(tdee(p))} kcal`}</p>
          <div class="grid4">
            ${[['kcal', 'kcal'], ['p', 'Proteína g'], ['c', 'Carbos g'], ['f', 'Grasa g']].map(([k, l]) => `<label class="field"><span>${l}</span><input class="input" data-t="${k}" inputmode="numeric" value="${esc(t[k])}" ${manual ? '' : 'readonly'}></label>`).join('')}
          </div>
          <label class="switch"><input type="checkbox" id="pr-manual" ${manual ? 'checked' : ''}> Ajustar a mano</label>`
        : '<p class="muted">Rellena edad, altura y peso para calcularlo.</p>'}`;
  };
  const drawTargets = () => {
    $('#pr-targets', root).innerHTML = targetsHtml();
    const btn = $('#pr-save', root);
    if (btn) btn.disabled = !isReady();
  };
  const draw = () => {
    const ready = isReady();
    root.innerHTML = `
      <header class="topbar"><h1>${onboarding ? 'Configura tu objetivo' : 'Perfil'}</h1></header>
      ${onboarding ? '<p class="muted pad">Con estos datos calculo tus calorías y macros. Puedes cambiarlos cuando quieras.</p>' : ''}
      <section class="card">
        <div class="seg">${['hombre', 'mujer'].map((s) => `<button class="seg-btn ${p.sex === s ? 'on' : ''}" data-sex="${s}">${s === 'hombre' ? 'Hombre' : 'Mujer'}</button>`).join('')}</div>
        <div class="grid3">
          <label class="field"><span>Edad</span><input class="input" data-k="age" inputmode="numeric" value="${esc(p.age)}"></label>
          <label class="field"><span>Altura (cm)</span><input class="input" data-k="height" inputmode="numeric" value="${esc(p.height)}"></label>
          <label class="field"><span>Peso (kg)</span><input class="input" data-k="weight" inputmode="decimal" value="${esc(p.weight)}"></label>
        </div>
        <p class="sec">Cómo calcular la actividad</p>
        <div class="seg">${[['diario', 'Día a día'], ['fijo', 'Fijo']].map(([k, v]) => `<button class="seg-btn ${p.activityMode === k ? 'on' : ''}" data-mode="${k}">${v}</button>`).join('')}</div>
        <p class="muted small">${p.activityMode === 'diario' ? 'Se parte de un gasto sedentario y cada día se suman tus pasos y entrenos.' : 'Se usa un multiplicador fijo según tu actividad habitual, sin contar pasos ni entrenos.'}</p>
        ${p.activityMode === 'diario'
          ? `<label class="field"><span>Pasos habituales (se usan si un día no los apuntas)</span><input class="input" data-k="usualSteps" inputmode="numeric" value="${esc(p.usualSteps)}"></label>`
          : ''}
        <label class="field" ${p.activityMode === 'diario' ? 'hidden' : ''}><span>Actividad habitual</span><select class="input" id="pr-act">${Object.entries(ACTIVITY).map(([k, v]) => `<option value="${k}" ${Number(k) === Number(p.activity) ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      </section>
      <h3 class="sec pad-x">Meta</h3>
      <section class="card">
        ${Object.entries(GOALS).map(([k, g]) => `<button class="goal ${p.goal === k ? 'on' : ''}" data-goal="${k}"><b>${g.label}</b>
          <span class="muted small">${g.kcalPct === 0 ? 'Calorías de mantenimiento' : `${g.kcalPct > 0 ? '+' : ''}${Math.round(g.kcalPct * 100)} % kcal`} · proteína ${fmt(g.proteinPerKg, 1)} g/kg</span></button>`).join('')}
      </section>
      <h3 class="sec pad-x">Objetivo diario</h3>
      <section class="card" id="pr-targets">${targetsHtml()}      </section>
      ${onboarding ? '' : `<h3 class="sec pad-x">Recordatorio de la noche</h3>
      <section class="card">
        <label class="field"><span>Si a partir de esta hora no has apuntado nada, te pregunto qué tal el día</span>
          <input class="input" data-k="checkinHour" inputmode="numeric" value="${esc(p.checkinHour)}"></label>
      </section>
      <h3 class="sec pad-x">Pasos automáticos (app Atajos)</h3>
      <section class="card">
        <ol class="steps-help">
          <li>Abre la app <b>Atajos</b> → pestaña <b>Automatización</b> → <b>+</b> → <b>Hora del día</b> (por ejemplo 22:00, diariamente) → <b>Ejecutar inmediatamente</b>.</li>
          <li>Añade la acción <b>Buscar muestras de salud</b>: tipo <b>Pasos</b>, fecha <b>es hoy</b>.</li>
          <li>Añade <b>Calcular estadísticas</b> → <b>Suma</b> de las muestras.</li>
          <li>Añade <b>Abrir URL</b> con: <code>${esc(location.origin + location.pathname)}?steps=</code> y justo detrás la variable <b>Suma</b>.</li>
        </ol>
        <p class="muted small">Se abre en Safari: inicia sesión allí una vez con la misma cuenta y los pasos se sincronizan con la app.</p>
      </section>`}
      <button class="btn primary full" id="pr-save" ${ready ? '' : 'disabled'}>${onboarding ? 'Empezar' : 'Guardar'}</button>
      ${onboarding ? '' : `<section class="card account"><p class="muted small">Sesión: ${esc(auth.currentUser?.email || '')}</p><button class="btn ghost full" id="pr-out">Cerrar sesión</button></section>`}
      <div class="spacer"></div>`;
  };
  const read = () => {
    $$('[data-k]', root).forEach((i) => (p[i.dataset.k] = Number(i.value.replace(',', '.')) || ''));
    p.activity = Number($('#pr-act', root).value);
    if (p.manualTargets) $$('[data-t]', root).forEach((i) => (p.manualTargets[i.dataset.t] = Number(i.value) || 0));
  };
  root.oninput = (e) => {
    if (e.target.matches('[data-k]')) { read(); drawTargets(); }
    if (e.target.matches('[data-t]')) read();
  };
  root.onchange = (e) => {
    if (e.target.id === 'pr-act') { read(); drawTargets(); }
    if (e.target.id === 'pr-manual') {
      read();
      p.manualTargets = e.target.checked ? { ...baseTargets() } : null;
      drawTargets();
    }
  };
  root.onclick = (e) => {
    const md = e.target.closest('[data-mode]');
    if (md) { read(); p.activityMode = md.dataset.mode; draw(); return; }
    const s = e.target.closest('[data-sex]');
    if (s) { read(); p.sex = s.dataset.sex; draw(); return; }
    const g = e.target.closest('[data-goal]');
    if (g) {
      read();
      p.goal = g.dataset.goal;
      if (p.manualTargets && confirm('¿Recalcular los objetivos para la nueva meta?')) p.manualTargets = null;
      draw();
      return;
    }
    if (e.target.closest('#pr-save')) {
      read();
      saveProfile({ ...p, age: Number(p.age), height: Number(p.height), weight: Number(p.weight), usualSteps: Number(p.usualSteps) || 7000, checkinHour: Math.min(23, Math.max(0, Number(p.checkinHour) || 20)) });
      toast('Guardado');
      if (onboarding) location.hash = '#/hoy';
      return;
    }
    if (e.target.closest('#pr-out')) login.logout();
  };
  draw();
}
