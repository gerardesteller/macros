// Perfil → Apariencia.
import { state, saveProfile } from '../store.js';
import { ui, applyUi, ACCENTS, CARDS } from '../theme.js';
import { esc, sheet } from '../ui.js';

function save(patch) {
  const u = { ...ui(), ...patch };
  // Al momento en este dispositivo; el perfil lo lleva a los demás.
  if (state.profile) state.profile.ui = u;
  try { localStorage.setItem('macros-ui', JSON.stringify(u)); } catch { /* sin almacenamiento */ }
  applyUi();
  saveProfile({ ui: u });
}

const seg = (key, opts, cur) => `<div class="seg">${opts.map(([k, v]) => `<button class="seg-btn ${cur === k ? 'on' : ''}" data-set="${key}" data-val="${k}">${v}</button>`).join('')}</div>`;

export function appearanceSheet() {
  sheet('Apariencia', (body) => {
    const draw = () => {
      const u = ui();
      body.innerHTML = `
        <p class="sec">Aspecto</p>
        ${seg('theme', [['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']], u.theme)}
        <p class="sec">Color principal</p>
        <div class="ios-list swatches">${Object.entries(ACCENTS).map(([k, a]) => `<button class="swatch ${u.accent === k ? 'on' : ''}" data-accent="${k}" style="background:${a.fill};color:${a.fill}" aria-label="${a.label}" aria-pressed="${u.accent === k}"></button>`).join('')}</div>
        <p class="sec">Pantalla Hoy</p>
        <p class="muted small pad-x">Densidad</p>
        ${seg('density', [['compact', 'Compacta'], ['normal', 'Normal'], ['amplia', 'Amplia']], u.density)}
        <p class="muted small pad-x">Macros en</p>
        ${seg('units', [['g', 'Gramos'], ['pct', 'Porcentaje']], u.units)}
        <div class="ios-list">
          ${[['sticky', 'Cabecera fija con lo que queda'], ['anim', 'Animaciones'], ['vib', 'Vibración al añadir o borrar']].map(([k, l]) => `<div class="ios-row"><span>${l}</span><button class="tgl ${u[k] ? 'on' : ''}" data-tgl="${k}" role="switch" aria-checked="${!!u[k]}" aria-label="${l}"></button></div>`).join('')}
        </div>
        <p class="muted small pad-x">La vibración solo funciona en Android: Safari en iPhone no la permite.</p>
        <p class="sec">Tarjetas de Hoy</p>
        <div class="ios-list">
          ${u.cards.map((c, i) => `<div class="ios-row">
            <button class="cdot ${c.on ? 'on' : ''}" data-card="${c.id}" aria-label="${c.on ? 'Ocultar' : 'Mostrar'} ${esc(CARDS[c.id])}"></button>
            <span>${esc(CARDS[c.id])}</span>
            <button class="mv" data-mv="${i}" data-dir="-1" aria-label="Subir" ${i === 0 ? 'disabled' : ''}>↑</button>
            <button class="mv" data-mv="${i}" data-dir="1" aria-label="Bajar" ${i === u.cards.length - 1 ? 'disabled' : ''}>↓</button>
          </div>`).join('')}
        </div>
        <p class="muted small pad-x">Toca el círculo para ocultar una tarjeta y las flechas para cambiar el orden.</p>`;
    };
    body.onclick = (e) => {
      const u = ui();
      const s = e.target.closest('[data-set]');
      if (s) { save({ [s.dataset.set]: s.dataset.val }); draw(); return; }
      const a = e.target.closest('[data-accent]');
      if (a) { save({ accent: a.dataset.accent }); draw(); return; }
      const t = e.target.closest('[data-tgl]');
      if (t) { save({ [t.dataset.tgl]: !u[t.dataset.tgl] }); draw(); return; }
      const c = e.target.closest('[data-card]');
      if (c) { save({ cards: u.cards.map((x) => (x.id === c.dataset.card ? { ...x, on: !x.on } : x)) }); draw(); return; }
      const m = e.target.closest('[data-mv]');
      if (m) {
        const i = Number(m.dataset.mv), j = i + Number(m.dataset.dir);
        const cards = [...u.cards];
        [cards[i], cards[j]] = [cards[j], cards[i]];
        save({ cards });
        draw();
      }
    };
    draw();
  });
}
