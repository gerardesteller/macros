// Importar la compra desde la foto del ticket o el texto de un pedido online (p. ej. Tesco).
import { state, saveInv, saveAlias, aliasKey, saveProfile, saveBasket, deleteBasket } from '../store.js';
import { readReceipt, aiErrorText } from '../ai.js';
import { categoryOf, expiryFor, ZONES } from '../rules.js';
import { esc, $, $$, sheet, toast } from '../ui.js';
import { pickProduct, scanProduct } from './pickers.js';

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').trim();
const words = (s) => norm(s).split(/\s+/).filter((w) => w.length > 2);

// Producto propio más parecido al nombre (por palabras en común).
export function guessProduct(name, products) {
  const ws = words(name);
  if (!ws.length) return null;
  let best = null, bestScore = 0;
  for (const p of products) {
    const pw = new Set(words(`${p.name} ${p.brand || ''}`));
    const hit = ws.filter((w) => pw.has(w) || [...pw].some((x) => x.startsWith(w) || w.startsWith(x))).length;
    const score = hit / Math.max(ws.length, 1);
    if (score > bestScore) { best = p; bestScore = score; }
  }
  return bestScore >= 0.6 ? best : null;
}

// Si no hay IA: cada línea del texto pegado es un producto ("2 x Leche 1L", "Pollo 650g").
export function parseLines(text) {
  return text.split(/\n+/).map((l) => l.trim()).filter((l) => l && !/total|subtotal|iva|vat|tarjeta|card|cambio|clubcard|saving|descuento|bolsa|bag/i.test(l))
    .map((raw) => {
      const q = raw.match(/^(\d+)\s*(?:x|×|uds?\.?)?\s+/i);
      const sz = raw.match(/(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l)\b/i);
      return {
        raw, name: raw.replace(/^(\d+)\s*(?:x|×|uds?\.?)?\s+/i, '').replace(/£|€|\d+[.,]\d{2}\s*$/g, '').trim(),
        qty: q ? Number(q[1]) : 1, size: sz ? Number(sz[1].replace(',', '.')) : null, unit: sz ? sz[2].toLowerCase() : null,
      };
    });
}

const toBase = (size, unit) => (unit === 'kg' || unit === 'l' ? size * 1000 : unit === 'cl' ? size * 10 : size);

function lineGrams(l) {
  const p = l.product;
  if (l.size && l.unit) return Math.round(toBase(l.size, l.unit) * l.qty);
  if (p?.packageQty) return Math.round(p.packageQty * l.qty);
  if (p?.servingGrams) return Math.round(p.servingGrams * l.qty);
  return null;
}

export function receiptSheet() {
  let store = state.profile?.store || 'Tesco';
  sheet('Añadir la compra', (body, close) => {
    body.innerHTML = `
      <label class="field"><span>Supermercado</span><input class="input" id="rc-store" value="${esc(store)}"></label>
      <label class="btn primary full label-btn">📷 Foto del ticket<input type="file" accept="image/*" capture="environment" id="rc-photo" hidden></label>
      <p class="sec">O pega el pedido online</p>
      <textarea class="input area" id="rc-text" rows="5" placeholder="Copia la lista de productos del pedido de Tesco (web o email de confirmación) y pégala aquí"></textarea>
      <button class="btn full" id="rc-go">Leer el pedido</button>
      <p class="muted small center" id="rc-msg"></p>`;
    const msg = $('#rc-msg', body);
    const run = async (input) => {
      store = $('#rc-store', body).value.trim() || 'Tesco';
      if (store !== state.profile?.store) saveProfile({ ...state.profile, store });
      msg.textContent = 'Leyendo la compra…';
      let lines;
      try {
        lines = await readReceipt({ ...input, store });
      } catch (e) {
        console.error(e);
        if (input.text) { lines = parseLines(input.text); msg.textContent = 'La IA no está disponible: he separado el texto por líneas.'; }
        else { msg.textContent = aiErrorText(e); return; }
      }
      if (!lines.length) { msg.textContent = 'No he encontrado productos.'; return; }
      close();
      reviewSheet(lines, store);
    };
    $('#rc-photo', body).onchange = (e) => { const f = e.target.files?.[0]; if (f) run({ file: f }); };
    $('#rc-go', body).onclick = () => {
      const t = $('#rc-text', body).value.trim();
      if (t.length < 3) { msg.textContent = 'Pega primero el texto del pedido.'; return; }
      run({ text: t });
    };
  });
}

function reviewSheet(rawLines, store) {
  const products = [...state.products.values()];
  const lines = rawLines.map((l) => {
    const alias = state.aliases.get(aliasKey(store, l.raw));
    const p = (alias && state.products.get(alias.productId)) || guessProduct(l.name, products);
    return { ...l, product: p || null, learned: !!alias, include: true, zone: p ? categoryOf(p).zone : 'nevera' };
  });
  sheet('Revisa la compra', (body, close) => {
    const draw = () => {
      const known = lines.filter((l) => l.learned).length;
      body.innerHTML = `
        <p class="muted small">${known ? `${known} de ${lines.length} productos reconocidos por compras anteriores. ` : ''}Comprueba cada línea: lo que asignes ahora lo recordaré la próxima vez.</p>
        <div class="list">${lines.map((l, i) => {
          const g = lineGrams(l);
          return `<div class="rc-line ${l.include ? '' : 'off'}">
            <div class="rc-top"><input type="checkbox" class="ing-check" data-inc="${i}" ${l.include ? 'checked' : ''} aria-label="Incluir">
              <div class="row-main"><div class="row-sub">${esc(l.raw)}</div>
                <button class="link rc-prod" data-pick="${i}">${l.product ? `${esc(l.product.name)}${l.learned ? ' ✓' : ' (¿es este?)'}` : 'Elegir producto…'}</button></div></div>
            <div class="grid3">
              <label class="field"><span>Uds.</span><input class="input" data-qty="${i}" inputmode="numeric" value="${esc(l.qty)}"></label>
              <label class="field"><span>Total g/ml</span><input class="input" data-g="${i}" inputmode="numeric" value="${esc(l.grams ?? g ?? '')}" placeholder="?"></label>
              <label class="field"><span>Dónde</span><select class="input" data-zone="${i}">${Object.entries(ZONES).map(([k, v]) => `<option value="${k}" ${k === l.zone ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
            </div></div>`;
        }).join('')}</div>
        <button class="btn primary full" id="rv-save">Guardar en casa</button>`;
    };
    const read = () => {
      $$('[data-qty]', body).forEach((i) => { lines[i.dataset.qty].qty = Number(i.value) || 1; });
      $$('[data-g]', body).forEach((i) => { const v = Number(i.value); lines[i.dataset.g].grams = v > 0 ? v : null; });
      $$('[data-zone]', body).forEach((i) => { lines[i.dataset.zone].zone = i.value; });
      $$('[data-inc]', body).forEach((i) => { lines[i.dataset.inc].include = i.checked; });
    };
    body.addEventListener('change', (e) => {
      if (e.target.matches('[data-qty]')) { read(); lines[e.target.dataset.qty].grams = null; draw(); }
      else if (e.target.matches('[data-inc]')) { read(); draw(); }
    });
    body.addEventListener('click', (e) => {
      const pk = e.target.closest('[data-pick]');
      if (pk) {
        read();
        const l = lines[Number(pk.dataset.pick)];
        const set = (p) => { l.product = p; l.learned = false; l.zone = categoryOf(p).zone; l.grams = null; draw(); };
        sheet('¿Qué producto es?', (b2, c2) => {
          b2.innerHTML = `<p class="muted">${esc(l.raw)}</p>
            <button class="btn full" id="pp-search">Buscar por nombre</button>
            <button class="btn full" id="pp-scan">Escanear el código</button>`;
          $('#pp-search', b2).onclick = () => { c2(); pickProduct(set, 'Buscar producto', l.name); };
          $('#pp-scan', b2).onclick = () => { c2(); scanProduct(set); };
        });
        return;
      }
      if (e.target.closest('#rv-save')) {
        read();
        const now = Date.now();
        let saved = 0, missing = 0;
        for (const l of lines) {
          if (!l.include) continue;
          if (!l.product) { missing++; continue; }
          const qty = l.grams || lineGrams(l);
          saveAlias(store, l.raw, l.product.id);
          if (!(qty > 0)) { missing++; continue; }
          saveInv({ productId: l.product.id, name: l.product.name, zone: l.zone, qty, initialQty: qty, purchasedAt: now,
            expiresAt: expiryFor(l.product, { zone: l.zone }), ...(l.zone === 'congelador' ? { frozenAt: now } : {}) });
          for (const b of [...state.basket.values()]) if (b.productId === l.product.id && !b.done) (b.source === 'auto' ? deleteBasket(b.id) : saveBasket({ ...b, done: true }));
          saved++;
        }
        close();
        toast(`${saved} producto${saved === 1 ? '' : 's'} guardado${saved === 1 ? '' : 's'} en casa${missing ? ` · ${missing} sin producto o cantidad` : ''}`);
      }
    });
    draw();
  });
}

