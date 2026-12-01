// Utilidades de interfaz.
export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const fmt = (n, d = 0) => (Number(n) || 0).toLocaleString('es-ES', { maximumFractionDigits: d });

export function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2200);
}

// Aviso con un botón (p. ej. "Deshacer").
export function toastAction(msg, label, fn, ms = 4500) {
  document.querySelectorAll('.toast.action').forEach((x) => x.remove());
  const t = document.createElement('div');
  t.className = 'toast action';
  t.innerHTML = `<span>${esc(msg)}</span><button class="toast-btn">${esc(label)}</button>`;
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  const hide = () => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); };
  const timer = setTimeout(hide, ms);
  t.querySelector('.toast-btn').onclick = () => { clearTimeout(timer); hide(); fn(); };
}

// Deslizar hacia la izquierda para eliminar. Las filas van dentro de <div class="swipe" data-swipe="id">.
// onDelete(id) se llama al soltar pasada la mitad (o al tocar "Eliminar" si se deja abierta).
export function enableSwipe(root, onDelete) {
  if (root.dataset.swipeBound) { root._swipeDelete = onDelete; return; }
  root.dataset.swipeBound = '1';
  root._swipeDelete = onDelete;
  let st = null;
  const reset = (el) => { el.style.transition = 'transform .2s'; el.style.transform = ''; el.parentElement.classList.remove('open', 'armed'); };
  root.addEventListener('touchstart', (e) => {
    const box = e.target.closest('.swipe');
    if (!box || e.touches.length !== 1) return;
    root.querySelectorAll('.swipe.open').forEach((b) => { if (b !== box) reset(b.querySelector('.swipe-row')); });
    const row = box.querySelector('.swipe-row');
    st = { box, row, x: e.touches[0].clientX, y: e.touches[0].clientY, dx: 0, lock: null, base: box.classList.contains('open') ? -88 : 0 };
    row.style.transition = 'none';
  }, { passive: true });
  root.addEventListener('touchmove', (e) => {
    if (!st) return;
    const dx = e.touches[0].clientX - st.x, dy = e.touches[0].clientY - st.y;
    if (st.lock == null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) st.lock = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    if (st.lock !== 'x') return;
    e.preventDefault();
    st.dx = Math.min(0, st.base + dx);
    st.row.style.transform = `translateX(${st.dx}px)`;
    st.box.classList.toggle('armed', -st.dx > st.box.offsetWidth * 0.5);
  }, { passive: false });
  root.addEventListener('touchend', () => {
    if (!st) return;
    const { box, row, dx, lock } = st;
    st = null;
    if (lock !== 'x') return;
    box.dataset.swiped = String(Date.now());
    if (-dx > box.offsetWidth * 0.5) {
      row.style.transition = 'transform .2s';
      row.style.transform = 'translateX(-100%)';
      setTimeout(() => root._swipeDelete(box.dataset.swipe), 180);
    } else if (-dx > 50) {
      row.style.transition = 'transform .2s';
      row.style.transform = 'translateX(-88px)';
      box.classList.add('open');
    } else reset(row);
  });
  // Evita que el gesto abra la fila, y permite borrar tocando "Eliminar".
  root.addEventListener('click', (e) => {
    const box = e.target.closest('.swipe');
    if (!box) return;
    if (e.target.closest('.swipe-del')) { e.stopPropagation(); root._swipeDelete(box.dataset.swipe); return; }
    if (box.dataset.swiped && Date.now() - Number(box.dataset.swiped) < 400) { e.stopPropagation(); e.preventDefault(); return; }
    if (box.classList.contains('open')) { e.stopPropagation(); e.preventDefault(); reset(box.querySelector('.swipe-row')); }
  }, true);
}

export const swipeWrap = (id, inner) =>
  `<div class="swipe" data-swipe="${esc(id)}"><button class="swipe-del" tabindex="-1">Eliminar</button><div class="swipe-row">${inner}</div></div>`;

// Hoja inferior modal. render(body, close) rellena el contenido.
export function sheet(title, render, { onClose, onBack } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-label="${esc(title)}">
    <div class="sheet-head">${onBack ? '<button class="icon-btn back-btn" data-back aria-label="Volver">‹</button>' : ''}<h2>${esc(title)}</h2><button class="icon-btn" data-close aria-label="Cerrar">✕</button></div>
    <div class="sheet-body"></div></div>`;
  document.body.appendChild(wrap);
  document.body.classList.add('no-scroll');
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    wrap.classList.remove('open');
    document.body.classList.remove('no-scroll');
    onClose?.();
    setTimeout(() => wrap.remove(), 250);
  };
  wrap.addEventListener('click', (e) => {
    if (e.target.closest('[data-back]')) { close(); setTimeout(onBack, 50); return; }
    if (e.target === wrap || e.target.closest('[data-close]')) close();
  });
  requestAnimationFrame(() => wrap.classList.add('open'));
  render($('.sheet-body', wrap), close);
  return close;
}

export function confirmDialog(msg) {
  return Promise.resolve(window.confirm(msg));
}

// Anillo de progreso (SVG).
export function ring(value, target, { size = 132, stroke = 12, label = '', sub = '' } = {}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = target > 0 ? value / target : 0;
  const shown = Math.min(pct, 1);
  const over = pct > 1.05;
  return `<svg class="ring ${over ? 'over' : ''}" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(label)} ${fmt(value)} de ${fmt(target)}">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="ring-bg" stroke-width="${stroke}" fill="none"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="ring-fg" stroke-width="${stroke}" fill="none"
      stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - shown)}" stroke-linecap="round" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    <text x="50%" y="46%" text-anchor="middle" class="ring-val">${fmt(value)}</text>
    <text x="50%" y="62%" text-anchor="middle" class="ring-sub">${esc(sub)}</text>
  </svg>`;
}

export function bar(label, value, target, unit = 'g', cls = '') {
  const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
  const left = Math.round((target || 0) - value);
  const over = target > 0 && value > target * 1.05;
  return `<div class="bar ${cls} ${over ? 'over' : ''}">
    <div class="bar-top"><span>${esc(label)}</span><span><b>${fmt(value)}</b> / ${fmt(target)} ${unit}</span></div>
    <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
    <div class="bar-left">${left >= 0 ? `Quedan ${fmt(left)} ${unit}` : `${fmt(-left)} ${unit} por encima`}</div>
  </div>`;
}

export const macroLine = (m) =>
  `${fmt(m.kcal)} kcal · P ${fmt(m.p, 1)} · C ${fmt(m.c, 1)} · G ${fmt(m.f, 1)}`;
