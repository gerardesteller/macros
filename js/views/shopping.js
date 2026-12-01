// Previsión de consumo hasta la próxima compra y la Cesta.
import { state, saveBasket, deleteBasket, saveProfile } from '../store.js';
import { todayStr, addDays } from '../calc.js';
import { consumptionModel, forecast, nextShopping, WEEKDAYS } from '../trends.js';
import { esc, $, sheet, toast, fmt } from '../ui.js';
import { pickProduct } from './pickers.js';

const wdName = (date) => WEEKDAYS[(new Date(date + 'T12:00').getDay() + 6) % 7];
export const shortDate = (date) => `${wdName(date)} ${Number(date.slice(8))}`;

// Cantidad legible: unidades si el producto tiene peso por unidad, si no g/ml.
export function qtyText(p, grams) {
  const base = p?.liquid ? 'ml' : 'g';
  if (p?.servingGrams && p.servingGrams >= 15) {
    const u = grams / p.servingGrams;
    return `${fmt(Math.ceil(u - 0.15))} ${Math.ceil(u - 0.15) === 1 ? 'ud' : 'uds'} (${fmt(grams)} ${base})`;
  }
  return `${fmt(grams)} ${base}`;
}

// Cuánto comprar: paquetes enteros si se conoce el tamaño.
export function buyText(p, grams) {
  if (p?.packageQty) {
    const n = Math.max(1, Math.ceil(grams / p.packageQty));
    return `${n} paquete${n === 1 ? '' : 's'} (${fmt(p.packageQty)} ${p.liquid ? 'ml' : 'g'})`;
  }
  return qtyText(p, grams);
}

// Previsión de todo lo que consumes con frecuencia.
export function forecastAll() {
  const today = todayStr();
  const model = consumptionModel(state.history, today);
  const until = nextShopping(state.profile, today);
  const todayItems = new Map();
  const planned = new Map();
  for (const e of state.history) {
    for (const it of e.items || []) {
      if (e.date === today) todayItems.set(it.productId, (todayItems.get(it.productId) || 0) + it.grams);
      if (e.date > today) { const s = planned.get(it.productId) || new Set(); s.add(e.date); planned.set(it.productId, s); }
    }
  }
  const out = [];
  for (const [pid, rates] of model) {
    const p = state.products.get(pid);
    if (!p) continue;
    let stock = 0, frozen = 0;
    for (const it of state.inventory.values()) {
      if (it.productId !== pid || !(it.qty > 0)) continue;
      if (it.zone === 'congelador') frozen += it.qty; else stock += it.qty;
    }
    const hasInv = stock + frozen > 0 || [...state.inventory.values()].some((i) => i.productId === pid);
    const f = forecast(rates, { stock, frozen, consumedToday: todayItems.get(pid) || 0, planned: planned.get(pid), today, until });
    out.push({ pid, p, rates, stock, frozen, hasInv, until, ...f });
  }
  return { list: out.sort((a, b) => (a.daysLeft ?? 99) - (b.daysLeft ?? 99)), until, today };
}

// Lo que no llega hasta la próxima compra (solo productos que llevas en Casa).
export const shortages = (fa = forecastAll()) => fa.list.filter((x) => x.until && x.hasInv && x.shortfall > 0);

// Mantiene en la Cesta los artículos automáticos según la previsión.
let syncing = false;
export function syncAutoBasket() {
  if (syncing || !state.profile?.nextShop) return;
  syncing = true;
  setTimeout(() => {
    try {
      const need = new Map(shortages().filter((x) => !x.frozenCovers).map((x) => [x.pid, x]));
      for (const b of state.basket.values()) {
        if (b.source !== 'auto' || b.done) continue;
        const x = need.get(b.productId);
        if (!x) deleteBasket(b.id);
        else if (Math.abs((b.qty || 0) - x.shortfall) > 5) saveBasket({ ...b, qty: x.shortfall });
        need.delete(b.productId);
      }
      for (const [pid, x] of need) {
        const exists = [...state.basket.values()].some((b) => b.productId === pid && !b.done);
        if (!exists) saveBasket({ productId: pid, name: x.p.name, qty: x.shortfall, source: 'auto', done: false });
      }
    } finally { syncing = false; }
  }, 0);
}

// Tarjeta de previsión en Casa.
export function forecastCard() {
  const fa = forecastAll();
  if (!state.profile?.nextShop) {
    return `<section class="card fc"><h2>Previsión de la compra</h2>
      <p class="muted small">Dime cada cuánto haces la compra y te aviso de lo que no te va a llegar.</p>
      <button class="btn full" id="fc-setup">Configurar la compra</button></section>`;
  }
  const tracked = fa.list.filter((x) => x.hasInv);
  const short = tracked.filter((x) => x.shortfall > 0);
  return `<section class="card fc">
    <div class="slot-head"><h2>Hasta la compra del ${esc(shortDate(fa.until))}</h2><button class="link" id="fc-setup">Cambiar</button></div>
    ${!tracked.length ? '<p class="muted small">Cuando lleves unos días apuntando comidas, aquí verás cuánto te dura cada producto que sueles comer.</p>' : ''}
    ${short.length ? `<p class="small"><b>No te llega:</b></p>
      <div class="list">${short.map((x) => `<div class="row static"><div class="row-main">
        <div class="row-title">${esc(x.p.name)}</div>
        <div class="row-sub">${x.runOut ? `Se acaba el ${esc(shortDate(x.runOut))}` : 'Se acaba antes de la compra'} · faltan ${esc(qtyText(x.p, x.shortfall))}${x.frozenCovers ? ' · tienes en el congelador: descongela' : ''}</div></div></div>`).join('')}</div>`
      : tracked.length ? '<p class="small">Con lo que tienes, te llega todo lo habitual hasta la compra.</p>' : ''}
    ${tracked.filter((x) => !x.shortfall).length ? `<details class="fc-more"><summary class="small">Ver lo que sí llega</summary>
      ${tracked.filter((x) => !x.shortfall).map((x) => `<p class="small muted">${esc(x.p.name)}: ${x.daysLeft != null ? `para ${x.daysLeft} día${x.daysLeft === 1 ? '' : 's'}` : 'de sobra'}</p>`).join('')}</details>` : ''}
  </section>`;
}

// Días que quedan de un producto (para mostrar en la lista de Casa).
export function daysLeftMap() {
  const m = new Map();
  for (const x of forecastAll().list) if (x.daysLeft != null) m.set(x.pid, x.daysLeft);
  return m;
}

// Ajustes de la compra.
export function shopSettingsSheet(onDone) {
  const p = state.profile;
  const today = todayStr();
  let next = nextShopping(p, today) || addDays(today, ((5 - ((new Date().getDay() + 6) % 7)) + 7) % 7 || 7);
  sheet('Cuándo haces la compra', (body, close) => {
    body.innerHTML = `
      <label class="field"><span>Próxima compra</span><input class="input" type="date" id="ss-next" value="${next}" min="${today}"></label>
      <label class="field"><span>La haces cada…</span><select class="input" id="ss-every">
        ${[[3, '3 días (dos veces por semana)'], [4, '4 días'], [7, '1 semana'], [10, '10 días'], [14, '2 semanas'], [30, '1 mes']].map(([v, l]) => `<option value="${v}" ${Number(p.shopEvery || 7) === v ? 'selected' : ''}>${l}</option>`).join('')}
      </select></label>
      <p class="muted small">Con esto calculo si lo que tienes en casa te llega hasta entonces, según lo que sueles comer cada día de la semana.</p>
      <button class="btn primary full" id="ss-save">Guardar</button>`;
    $('#ss-save', body).onclick = () => {
      next = $('#ss-next', body).value || next;
      saveProfile({ ...p, nextShop: next, shopEvery: Number($('#ss-every', body).value) || 7 });
      close();
      toast('Compra configurada');
      onDone?.();
    };
  });
}

// ---------- Cesta ----------
export function basketHtml() {
  const items = [...state.basket.values()].sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || (a.createdAt || 0) - (b.createdAt || 0));
  return `
    <section class="card">
      ${items.length ? `<div class="list">${items.map((b) => {
        const p = b.productId ? state.products.get(b.productId) : null;
        return `<div class="row basket ${b.done ? 'done' : ''}">
          <input type="checkbox" class="ing-check" data-bdone="${esc(b.id)}" ${b.done ? 'checked' : ''} aria-label="Comprado">
          <div class="row-main"><div class="row-title">${esc(b.name)}</div>
            <div class="row-sub">${b.qty ? esc(buyText(p, b.qty)) : esc(b.note || '')}${b.source === 'auto' ? ' · automático' : ''}</div></div>
          <button class="icon-btn" data-bdel="${esc(b.id)}" aria-label="Quitar">✕</button></div>`;
      }).join('')}</div>` : '<p class="muted pad">La Cesta está vacía. Lo que no te llegue hasta la compra se añadirá solo.</p>'}
    </section>
    <div class="quick">
      <button class="btn" id="bk-add">+ Añadir producto</button>
      <button class="btn" id="bk-free">+ Escribir algo</button>
    </div>
    ${items.some((b) => b.done) ? '<button class="btn ghost full" id="bk-clear">Quitar lo comprado</button>' : ''}`;
}

export function bindBasket(root, { onBought } = {}) {
  root.addEventListener('change', (e) => {
    const d = e.target.closest('[data-bdone]');
    if (!d) return;
    const b = state.basket.get(d.dataset.bdone);
    if (!b) return;
    saveBasket({ ...b, done: d.checked });
    if (d.checked && b.productId && state.products.has(b.productId)) onBought?.(state.products.get(b.productId), b);
  });
  root.addEventListener('click', (e) => {
    const del = e.target.closest('[data-bdel]');
    if (del) { deleteBasket(del.dataset.bdel); return; }
    if (e.target.closest('#bk-add')) {
      pickProduct((p) => saveBasket({ productId: p.id, name: p.name, qty: p.packageQty || null, source: 'manual', done: false }), 'Añadir a la Cesta');
      return;
    }
    if (e.target.closest('#bk-free')) {
      sheet('Añadir a la Cesta', (body, close) => {
        body.innerHTML = `<label class="field"><span>¿Qué necesitas?</span><input class="input" id="bf-t" placeholder="Papel de cocina"></label>
          <button class="btn primary full" id="bf-ok">Añadir</button>`;
        setTimeout(() => $('#bf-t', body).focus(), 300);
        $('#bf-ok', body).onclick = () => {
          const t = $('#bf-t', body).value.trim();
          if (!t) { toast('Escribe qué necesitas'); return; }
          saveBasket({ name: t, source: 'manual', done: false });
          close();
        };
      });
      return;
    }
    if (e.target.closest('#bk-clear')) for (const b of [...state.basket.values()]) if (b.done) deleteBasket(b.id);
  });
}
