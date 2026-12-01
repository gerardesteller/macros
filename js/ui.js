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
