// Componentes compartidos: buscador de productos, escáner, ficha de producto y cantidad.
import { state, saveProduct, findProductByBarcode, toggleFav } from '../store.js';
import { lookupBarcode, searchByName } from '../off.js';
import { startScanner } from '../scanner.js';
import { macrosFor } from '../calc.js';
import { UNITS, unitsFor, toBase, qtyLabel } from '../units.js';
import { esc, $, $$, sheet, toast, fmt, macroLine } from '../ui.js';

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function productRow(p, extra = '') {
  return `<button class="row" data-pid="${esc(p.id)}">
    <div class="row-main"><div class="row-title">${esc(p.name)}${p.fav ? ' <span class="star">★</span>' : ''}</div>
    <div class="row-sub">${esc(p.brand || '')}${p.brand ? ' · ' : ''}${fmt(p.per100.kcal)} kcal · P ${fmt(p.per100.p, 1)} / 100 g</div></div>${extra}</button>`;
}

function offRow(p, i) {
  return `<button class="row" data-off="${i}">
    <div class="row-main"><div class="row-title">${esc(p.name)}</div>
    <div class="row-sub">${esc(p.brand || '')}${p.brand ? ' · ' : ''}${p.complete ? `${fmt(p.per100.kcal)} kcal · P ${fmt(p.per100.p, 1)} / 100 g` : 'sin datos nutricionales'}</div></div>
    <span class="badge">OFF</span></button>`;
}

// Buscador: productos propios + Open Food Facts + escanear + crear manual.
// onPick(producto guardado)
export function pickProduct(onPick, title = 'Elegir producto') {
  sheet(title, (body, close) => {
    body.innerHTML = `
      <div class="search-bar">
        <input type="search" placeholder="Buscar producto…" autocomplete="off" class="input" id="pp-q">
        <button class="btn icon" id="pp-scan" aria-label="Escanear">▥</button>
      </div>
      <div id="pp-list" class="list"></div>
      <div id="pp-off"></div>
      <button class="btn ghost full" id="pp-new">+ Crear producto a mano</button>`;
    const q = $('#pp-q', body);
    const list = $('#pp-list', body);
    const offBox = $('#pp-off', body);
    let offResults = [];
    let timer;

    const renderLocal = () => {
      const t = norm(q.value);
      let items = [...state.products.values()];
      if (t) items = items.filter((p) => norm(p.name + ' ' + (p.brand || '')).includes(t));
      items.sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || (b.lastUsed || 0) - (a.lastUsed || 0));
      list.innerHTML = items.length
        ? items.slice(0, 40).map((p) => productRow(p)).join('')
        : `<p class="muted pad">${t ? 'Ninguno de tus productos coincide.' : 'Aún no tienes productos. Escanea uno o búscalo.'}</p>`;
    };
    const searchOff = async () => {
      const t = q.value.trim();
      if (t.length < 3) { offBox.innerHTML = ''; return; }
      offBox.innerHTML = `<p class="muted pad">Buscando en Open Food Facts…</p>`;
      try {
        offResults = await searchByName(t);
        offBox.innerHTML = offResults.length
          ? `<h3 class="sec">Open Food Facts</h3><div class="list">${offResults.map(offRow).join('')}</div>`
          : `<p class="muted pad">Sin resultados en Open Food Facts.</p>`;
      } catch {
        offBox.innerHTML = `<p class="muted pad">Sin conexión: solo se muestran tus productos.</p>`;
      }
    };
    q.addEventListener('input', () => { renderLocal(); clearTimeout(timer); timer = setTimeout(searchOff, 600); });
    renderLocal();

    body.addEventListener('click', (e) => {
      const r = e.target.closest('[data-pid]');
      if (r) { close(); onPick(state.products.get(r.dataset.pid)); return; }
      const o = e.target.closest('[data-off]');
      if (o) {
        const p = offResults[Number(o.dataset.off)];
        close();
        const existing = p.barcode && findProductByBarcode(p.barcode);
        if (existing) onPick(existing);
        else productForm(p, onPick);
      }
    });
    $('#pp-scan', body).onclick = () => { close(); scanProduct(onPick); };
    $('#pp-new', body).onclick = () => { close(); productForm({ name: q.value.trim() }, onPick); };
  });
}

// Escanear un código y devolver el producto (propio, de OFF o creado a mano).
export function scanProduct(onPick) {
  let stopScan = () => {};
  sheet('Escanear código', (body, close) => {
    body.innerHTML = `
      <div class="scan-box"><video id="sc-video" playsinline muted></video><div class="scan-frame"></div></div>
      <p class="muted center" id="sc-msg">Apunta al código de barras del producto.</p>
      <div class="search-bar"><input class="input" id="sc-code" inputmode="numeric" placeholder="O escribe el código"><button class="btn" id="sc-go">Buscar</button></div>`;
    const msg = $('#sc-msg', body);
    const handle = async (code) => {
      stopScan();
      msg.textContent = `Código ${code}: buscando…`;
      const own = findProductByBarcode(code);
      if (own) { close(); onPick(own); return; }
      try {
        const p = await lookupBarcode(code);
        close();
        if (p) productForm(p, onPick, { note: p.complete ? 'Revisa los datos antes de guardar.' : 'Faltan datos nutricionales: complétalos con la etiqueta.' });
        else productForm({ barcode: code }, onPick, { note: 'Este producto no está en Open Food Facts. Copia los datos de la etiqueta (por 100 g).' });
      } catch {
        close();
        productForm({ barcode: code }, onPick, { note: 'Sin conexión: introduce los datos de la etiqueta (por 100 g).' });
      }
    };
    $('#sc-go', body).onclick = () => { const c = $('#sc-code', body).value.trim(); if (c) handle(c); };
    startScanner($('#sc-video', body), handle, (e) => {
      msg.textContent = e && e.name === 'NotAllowedError'
        ? 'Sin permiso para la cámara. Actívalo en Ajustes → Safari → Cámara, o escribe el código.'
        : 'No se pudo abrir la cámara. Escribe el código a mano.';
    }).then((s) => { stopScan = s; });
  }, { onClose: () => stopScan() });
}

// Ficha de producto editable. Al guardar llama onSaved(producto).
export function productForm(p, onSaved, { note = '' } = {}) {
  const v = { name: '', brand: '', per100: { kcal: '', p: '', c: '', f: '' }, servingGrams: '', ...p };
  sheet(p.id ? 'Editar producto' : 'Nuevo producto', (body, close) => {
    body.innerHTML = `
      ${note ? `<p class="note">${esc(note)}</p>` : ''}
      ${v.image ? `<img class="prod-img" src="${esc(v.image)}" alt="">` : ''}
      <label class="field"><span>Nombre</span><input class="input" id="pf-name" value="${esc(v.name)}" required></label>
      <label class="field"><span>Marca</span><input class="input" id="pf-brand" value="${esc(v.brand || '')}"></label>
      <p class="sec">Valores por cada 100 g (o 100 ml si es bebida)</p>
      <div class="grid4">
        <label class="field"><span>kcal</span><input class="input" id="pf-kcal" inputmode="decimal" value="${esc(v.per100.kcal)}"></label>
        <label class="field"><span>Proteína</span><input class="input" id="pf-p" inputmode="decimal" value="${esc(v.per100.p)}"></label>
        <label class="field"><span>Carbos</span><input class="input" id="pf-c" inputmode="decimal" value="${esc(v.per100.c)}"></label>
        <label class="field"><span>Grasa</span><input class="input" id="pf-f" inputmode="decimal" value="${esc(v.per100.f)}"></label>
      </div>
      <label class="switch"><input type="checkbox" id="pf-liq" ${v.liquid ? 'checked' : ''}> Es una bebida o líquido (valores por 100 ml)</label>
      <label class="field"><span>Gramos o ml por ración o unidad (opcional)</span><input class="input" id="pf-serv" inputmode="decimal" value="${esc(v.servingGrams || '')}" placeholder="p. ej. 60 para un huevo, 330 para una lata"></label>
      <label class="field"><span>Peso de 1 cucharada en g (opcional, si no se estima)</span><input class="input" id="pf-tbsp" inputmode="decimal" value="${esc(v.tbspGrams || '')}" placeholder="p. ej. 10 para aceite"></label>
      ${v.barcode ? `<p class="muted small">Código: ${esc(v.barcode)}</p>` : ''}
      <button class="btn primary full" id="pf-save">Guardar</button>`;
    const num = (id) => Number(String($(id, body).value).replace(',', '.')) || 0;
    $('#pf-save', body).onclick = () => {
      const name = $('#pf-name', body).value.trim();
      if (!name) { toast('Ponle un nombre'); return; }
      const saved = saveProduct({
        ...v,
        name,
        brand: $('#pf-brand', body).value.trim(),
        per100: { kcal: num('#pf-kcal'), p: num('#pf-p'), c: num('#pf-c'), f: num('#pf-f') },
        servingGrams: num('#pf-serv') || null,
        tbspGrams: num('#pf-tbsp') || null,
        liquid: $('#pf-liq', body).checked,
        complete: true,
      });
      delete saved.complete;
      close();
      onSaved?.(saved);
    };
  });
}

// Pide la cantidad de un producto en g, ml, cucharadas, raciones…
// onDone({ qty, unit, grams }) — grams es la cantidad base (g, o ml en bebidas).
export function askAmount(p, onDone, { confirmLabel = 'Añadir', onEdit } = {}) {
  const units = unitsFor(p);
  let unit = units.includes(p.lastUnit) ? p.lastUnit : units[0];
  const defQty = (u) => (u === p.lastUnit && p.lastQty ? p.lastQty : u === 'g' || u === 'ml' ? (p.servingGrams || 100) : 1);
  sheet(p.name, (body, close) => {
    const draw = (qty) => {
      const isBase = unit === 'g' || unit === 'ml';
      const quick = isBase ? [50, 100, 150, 200, 250] : [0.25, 0.5, 1, 1.5, 2, 3];
      body.innerHTML = `
        <div class="seg units">${units.map((u) => `<button class="seg-btn ${u === unit ? 'on' : ''}" data-unit="${u}">${UNITS[u].many === 'g' || UNITS[u].many === 'ml' ? UNITS[u].one : UNITS[u].many}</button>`).join('')}</div>
        <div class="amount">
          <input class="input big" id="am-q" inputmode="decimal" value="${esc(String(qty).replace('.', ','))}" aria-label="Cantidad">
        </div>
        <div class="chips">${quick.map((q) => `<button class="chip" data-q="${q}">${esc(qtyLabel(q, unit))}</button>`).join('')}</div>
        <p class="muted center small" id="am-eq"></p>
        <p class="macro-preview" id="am-prev"></p>
        <div class="row-actions">
          <button class="btn ghost" id="am-fav">${p.fav ? '★ Favorito' : '☆ Favorito'}</button>
          ${onEdit ? '<button class="btn ghost" id="am-edit">Editar producto</button>' : ''}
        </div>
        <button class="btn primary full" id="am-ok">${esc(confirmLabel)}</button>`;
      const inp = $('#am-q', body);
      const read = () => Number(inp.value.replace(',', '.')) || 0;
      const prev = () => {
        const g = toBase(p, read(), unit);
        const isB = unit === 'g' || unit === 'ml';
        $('#am-eq', body).textContent = isB ? '' : `≈ ${fmt(g)} ${p.liquid ? 'ml' : 'g'}${!p.liquid && !p.tbspGrams && unit !== 'racion' ? ' (estimado)' : ''}`;
        $('#am-prev', body).textContent = macroLine(macrosFor(p.per100, g));
      };
      inp.addEventListener('input', prev);
      prev();
      $$('[data-q]', body).forEach((b) => (b.onclick = () => { inp.value = String(b.dataset.q).replace('.', ','); prev(); }));
      $$('[data-unit]', body).forEach((b) => (b.onclick = () => { unit = b.dataset.unit; draw(defQty(unit)); }));
      $('#am-fav', body).onclick = (e) => { toggleFav('product', p.id); p.fav = !p.fav; e.target.textContent = p.fav ? '★ Favorito' : '☆ Favorito'; };
      if (onEdit) $('#am-edit', body).onclick = () => { close(); onEdit(); };
      $('#am-ok', body).onclick = () => {
        const q = read();
        if (!(q > 0)) { toast('Indica la cantidad'); return; }
        close();
        saveProduct({ ...p, lastUnit: unit, lastQty: q });
        onDone({ qty: q, unit, grams: Math.round(toBase(p, q, unit) * 10) / 10 });
      };
      setTimeout(() => { inp.focus(); inp.select(); }, 300);
    };
    draw(defQty(unit));
  });
}
