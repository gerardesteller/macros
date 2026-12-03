// Perfil: datos personales, meta y objetivos (automáticos o manuales).
import { state, saveProfile, dayOf } from '../store.js';
import { dayTargets } from '../activity.js';
import { shopSettingsSheet } from './shopping.js';
import { appearanceSheet } from './appearance.js';
import { todayStr } from '../calc.js';
import { GOALS, ACTIVITY, EXPERIENCE, autoTargets, bmr, tdee, bmi, expectedRate } from '../calc.js';
import { auth, login } from '../fb.js';
import { esc, $, $$, toast, fmt } from '../ui.js';

export function renderProfile(root, { onboarding = false } = {}) {
  const p = {
    sex: 'hombre', age: '', height: '', weight: '', activity: 1.375, goal: 'recomposicion', manualTargets: null,
    activityMode: 'diario', usualSteps: 7000, checkinHour: 20, experience: 'intermedio',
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
          ${p.activityMode === 'diario' ? (() => { const d = dayTargets({ ...p, age: Number(p.age), height: Number(p.height), weight: Number(p.weight) }, dayOf(todayStr())); return `<p class="today-t"><b>Hoy, con tu actividad:</b> ${fmt(d.kcal)} kcal · P ${fmt(d.p)} · C ${fmt(d.c)} · G ${fmt(d.f)} g</p>`; })() : ''}
          ${!manual && auto.warnings?.length ? `<p class="note">${auto.warnings.map(esc).join(' ')}</p>` : ''}
          ${bmi(p) >= 30 && !manual ? `<p class="muted small">IMC ${fmt(bmi(p), 1)}: la proteína se calcula sobre un peso de referencia de ${fmt(25 * (p.height / 100) ** 2)} kg para no inflarla.</p>` : ''}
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
        ${Object.entries(GOALS).map(([k, g]) => {
          const on = p.goal === k;
          const rate = p.weight > 0 ? expectedRate({ ...p, goal: k }) : null;
          const kg = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${fmt(Math.abs(v), 2)}`;
          return `<button class="goal ${on ? 'on' : ''}" data-goal="${k}"><b>${g.label}</b>
            <span class="goal-desc">${g.desc}</span>
            ${on ? `<span class="muted small"><b>Para quién:</b> ${g.who}</span>
              <span class="muted small"><b>Calorías:</b> ${g.rule}. <b>Proteína:</b> ${fmt(g.protein, 1)} g/kg${k === 'adelgazar' ? ' (sobre el peso ajustado si el IMC es 30 o más)' : ''}. <b>Grasa:</b> ${Math.round(g.fatPct * 100)} % de las kcal. <b>Carbohidratos:</b> el resto.</span>
              ${rate ? `<span class="muted small"><b>Ritmo esperado:</b> ${kg(rate[0])} a ${kg(rate[1])} kg por semana (${fmt(g.ritmo[0], 2)} a ${fmt(g.ritmo[1], 2)} % de tu peso).</span>` : ''}` : ''}
          </button>
          ${on && k === 'volumen' ? `<div class="exp"><span class="muted small">Experiencia entrenando</span>
            <div class="seg">${Object.entries(EXPERIENCE).map(([e, x]) => `<button class="seg-btn ${p.experience === e ? 'on' : ''}" data-exp="${e}">${e[0].toUpperCase() + e.slice(1)}<br><span class="small">+${Math.round(x * 100)} %</span></button>`).join('')}</div></div>` : ''}`;
        }).join('')}
        <p class="muted small">Todos los objetivos parten de tu mantenimiento y nunca bajan del metabolismo basal ni de ${p.sex === 'mujer' ? '1.200' : '1.500'} kcal. La grasa nunca baja de 0,6 g por kg.</p>
      </section>
      <h3 class="sec pad-x">Objetivo diario</h3>
      <section class="card" id="pr-targets">${targetsHtml()}      </section>
      ${onboarding ? '' : `<h3 class="sec pad-x">Apariencia</h3>
      <div class="ios-list"><button class="ios-row" id="pr-look"><span>Tema, color y pantalla Hoy</span><span class="val">›</span></button></div>
      <h3 class="sec pad-x">Recordatorio de la noche</h3>
      <section class="card">
        <label class="field"><span>Si a partir de esta hora no has apuntado nada, te pregunto qué tal el día</span>
          <input class="input" data-k="checkinHour" inputmode="numeric" value="${esc(p.checkinHour)}"></label>
      </section>
      <h3 class="sec pad-x">Compra</h3>
      <section class="card">
        <p class="small">${p.nextShop ? `Próxima compra: <b>${esc(p.nextShop.split('-').reverse().join('/'))}</b>, cada ${fmt(p.shopEvery || 7)} días.` : 'Aún no me has dicho cuándo haces la compra.'}</p>
        <button class="btn full" id="pr-shop">${p.nextShop ? 'Cambiar' : 'Configurar la compra'}</button>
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
  // La apariencia se guarda aparte (no se pisa desde aquí).
  const clean = () => ({ ...p, ui: undefined, age: Number(p.age), height: Number(p.height), weight: Number(p.weight), usualSteps: Number(p.usualSteps) || 7000, checkinHour: Math.min(23, Math.max(0, Number(p.checkinHour) || 20)) });
  // Fuera del alta inicial, los cambios de meta y cálculo se aplican al momento:
  // el objetivo del día y el de la semana se recalculan con el perfil guardado.
  const autosave = (msg) => {
    if (onboarding || !isReady()) return;
    saveProfile(clean());
    const t = dayTargets(clean(), dayOf(todayStr()));
    toast(`${msg}. Hoy: ${fmt(t.kcal)} kcal · P ${fmt(t.p)} g`);
  };
  root.oninput = (e) => {
    if (e.target.matches('[data-k]')) { read(); drawTargets(); }
    if (e.target.matches('[data-t]')) read();
  };
  root.onchange = (e) => {
    if (e.target.id === 'pr-act') { read(); drawTargets(); autosave('Actividad actualizada'); }
    if (e.target.matches('[data-k]')) autosave('Datos actualizados');
    if (e.target.id === 'pr-manual') {
      read();
      p.manualTargets = e.target.checked ? { ...baseTargets() } : null;
      drawTargets();
      autosave(p.manualTargets ? 'Objetivo manual' : 'Objetivo automático');
    }
    if (e.target.matches('[data-t]') && p.manualTargets) autosave('Objetivo manual');
  };
  root.onclick = (e) => {
    const md = e.target.closest('[data-mode]');
    if (md) { read(); p.activityMode = md.dataset.mode; draw(); autosave('Cálculo de actividad cambiado'); return; }
    const s = e.target.closest('[data-sex]');
    if (s) { read(); p.sex = s.dataset.sex; draw(); autosave('Datos actualizados'); return; }
    const ex = e.target.closest('[data-exp]');
    if (ex) { read(); p.experience = ex.dataset.exp; draw(); autosave('Objetivo actualizado'); return; }
    const g = e.target.closest('[data-goal]');
    if (g) {
      read();
      p.goal = g.dataset.goal;
      if (p.manualTargets) {
        if (confirm('Tienes el objetivo ajustado a mano. ¿Recalcularlo con la nueva meta?')) p.manualTargets = null;
        else toast('Meta cambiada, pero mantienes tu objetivo manual');
      }
      draw();
      autosave(`Meta: ${GOALS[p.goal].label}`);
      return;
    }
    if (e.target.closest('#pr-save')) {
      read();
      saveProfile(clean());
      toast('Guardado');
      if (onboarding) location.hash = '#/hoy';
      return;
    }
    if (e.target.closest('#pr-shop')) { shopSettingsSheet(() => { Object.assign(p, { nextShop: state.profile.nextShop, shopEvery: state.profile.shopEvery }); draw(); }); return; }
    if (e.target.closest('#pr-look')) { appearanceSheet(); return; }
    if (e.target.closest('#pr-out')) login.logout();
  };
  draw();
}
