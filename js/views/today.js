// Pantalla Hoy: progreso del día y comidas registradas.
import { state, setDate, deleteEntry, updateEntry, addEntry, restoreInv } from '../store.js';
import { targets, sumMacros, todayStr, addDays, scaleMacros } from '../calc.js';
import { esc, $, ring, bar, fmt, macroLine, sheet, toast } from '../ui.js';
import { openAdd, SLOTS, deductItems } from './add.js';
import { expiringSoon, invItemSheet, invLabel } from './home.js';
import { entryLabel, UNITS } from '../units.js';

function dateLabel(d) {
  const t = todayStr();
  if (d === t) return 'Hoy';
  if (d === addDays(t, -1)) return 'Ayer';
  if (d === addDays(t, 1)) return 'Mañana';
  const [y, m, day] = d.split('-').map(Number);
  return new Date(y, m - 1, day).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' });
}

export function renderToday(root) {
  const tg = targets(state.profile);
  const total = sumMacros(state.diary.map((e) => e.macros));
  const bySlot = Object.keys(SLOTS).map((k) => ({ k, label: SLOTS[k], list: state.diary.filter((e) => e.slot === k) }));

  root.innerHTML = `
    <header class="topbar">
      <button class="icon-btn" id="td-prev" aria-label="Día anterior">‹</button>
      <h1 class="date-title">${esc(dateLabel(state.date))}</h1>
      <button class="icon-btn" id="td-next" aria-label="Día siguiente">›</button>
    </header>
    ${state.date > todayStr() ? `<p class="note">Día planificado: lo que añadas aquí cuenta para ${esc(dateLabel(state.date).toLowerCase())}. Útil para meal prep.</p>` : ''}
    ${state.date === todayStr() ? alertsCard() : ''}
    <section class="card summary">
      ${ring(total.kcal, tg.kcal, { sub: `de ${fmt(tg.kcal)} kcal`, label: 'Calorías' })}
      <div class="bars">
        ${bar('Proteína', total.p, tg.p, 'g', 'm-p')}
        ${bar('Carbohidratos', total.c, tg.c, 'g', 'm-c')}
        ${bar('Grasas', total.f, tg.f, 'g', 'm-f')}
      </div>
    </section>
    ${bySlot.map(({ k, label, list }) => {
      const s = sumMacros(list.map((e) => e.macros));
      return `<section class="card slot">
        <div class="slot-head"><h2>${label}</h2><span class="muted small">${list.length ? `${fmt(s.kcal)} kcal · P ${fmt(s.p)}` : ''}</span></div>
        ${list.map((e) => `<button class="entry" data-eid="${esc(e.id)}">
            <div class="row-main"><div class="row-title">${esc(e.name)}</div>
            ${e.groupName ? `<div class="row-sub group">${esc(e.groupName)}</div>` : ''}<div class="row-sub">${entryLabel(e) || (e.unit === 'ración' ? `${fmt(e.amount, 2)} ración${e.amount === 1 ? '' : 'es'}` : `×${fmt(e.amount, 2)}`)} · ${macroLine(e.macros)}</div></div>
          </button>`).join('')}
        <button class="add-line" data-add="${k}">+ Añadir a ${label.toLowerCase()}</button>
      </section>`;
    }).join('')}
    <div class="spacer"></div>`;

  $('#td-prev', root).onclick = () => setDate(addDays(state.date, -1));
  $('#td-next', root).onclick = () => setDate(addDays(state.date, 1));
  root.querySelectorAll('[data-add]').forEach((b) => (b.onclick = () => openAdd(b.dataset.add)));
  root.querySelectorAll('[data-inv]').forEach((b) => (b.onclick = () => invItemSheet(state.inventory.get(b.dataset.inv))));
  root.querySelectorAll('[data-eid]').forEach((b) => (b.onclick = () => editEntry(state.diary.find((e) => e.id === b.dataset.eid))));
}

function alertsCard() {
  const soon = expiringSoon(1);
  if (!soon.length) return '';
  return `<section class="card alerts"><h2>Caduca pronto</h2>
    ${soon.map((it) => `<button class="row" data-inv="${esc(it.id)}"><div class="row-main"><div class="row-title">${esc(it.name)}</div>
      <div class="row-sub">${invLabel(it)}</div></div><span class="badge warn">Ver</span></button>`).join('')}
  </section>`;
}

function editEntry(e) {
  if (!e) return;
  sheet(e.name, (body, close) => {
    body.innerHTML = `
      <div class="amount"><input class="input big" id="ee-a" inputmode="decimal" value="${esc(e.amount)}"><span class="unit">${UNITS[e.unit] ? UNITS[e.unit].many : e.unit === 'ración' ? 'raciones' : '×'}</span></div>
      <p class="macro-preview" id="ee-prev">${macroLine(e.macros)}</p>
      <label class="field"><span>Comida del día</span><select class="input" id="ee-slot">${Object.entries(SLOTS).map(([k, v]) => `<option value="${k}" ${k === e.slot ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <button class="btn primary full" id="ee-save">Guardar</button>
      <button class="btn full" id="ee-copy">Copiar a mañana</button>
      <button class="btn danger full" id="ee-del">Eliminar</button>
      ${(e.deducted || []).length ? '<p class="muted small center">Al eliminarla, lo descontado vuelve a casa.</p>' : ''}`;
    const inp = $('#ee-a', body);
    const calc = () => {
      const a = Number(inp.value.replace(',', '.')) || 0;
      const factor = e.amount ? a / e.amount : 0;
      return { a, macros: scaleMacros(e.macros, factor), items: (e.items || []).map((it) => ({ ...it, grams: Math.round(it.grams * factor) })) };
    };
    inp.addEventListener('input', () => { $('#ee-prev', body).textContent = macroLine(calc().macros); });
    $('#ee-save', body).onclick = () => {
      const { a, macros, items } = calc();
      if (!(a > 0)) { toast('Cantidad no válida'); return; }
      let deducted = e.deducted || [];
      if (deducted.length && a !== e.amount) {
        restoreInv(deducted);
        deducted = deductItems(items);
      }
      updateEntry({ ...e, amount: a, macros, items, deducted, slot: $('#ee-slot', body).value });
      close();
    };
    $('#ee-copy', body).onclick = () => {
      const { id, createdAt, updatedAt, deducted, ...rest } = e;
      addEntry({ ...rest, date: addDays(e.date, 1), deducted: [] });
      close();
      toast('Copiado a mañana');
    };
    $('#ee-del', body).onclick = () => { restoreInv(e.deducted); deleteEntry(e.id); close(); toast('Eliminado'); };
  });
}

