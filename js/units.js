// Unidades de medida y conversión a gramos (o ml en bebidas).
export const UNITS = {
  g:      { one: 'g', many: 'g', ml: null },
  ml:     { one: 'ml', many: 'ml', ml: 1 },
  cda:    { one: 'cucharada', many: 'cucharadas', ml: 15 },
  cdta:   { one: 'cucharadita', many: 'cucharaditas', ml: 5 },
  taza:   { one: 'taza', many: 'tazas', ml: 240 },
  vaso:   { one: 'vaso', many: 'vasos', ml: 250 },
  racion: { one: 'ración', many: 'raciones', ml: null },
};

// Densidad aproximada (g por ml) según el nombre, para sólidos medidos en volumen.
const DENSITY = [
  [/aceite|oil/, 0.92],
  [/miel|sirope|honey/, 1.42],
  [/mantequilla de (cacahuete|man[ií])|crema de (cacahuete|almendra)|peanut/, 1.08],
  [/mantequilla|butter|margarina/, 0.95],
  [/az[uú]car|sugar/, 0.85],
  [/harina|flour|maicena/, 0.55],
  [/avena|oat|copos/, 0.4],
  [/arroz|rice|lentej|garbanzo|quinoa|cusc/, 0.85],
  [/prote[ií]na en polvo|whey|cacao en polvo|cocoa/, 0.45],
  [/sal\b|salt/, 1.2],
  [/salsa|ketchup|mayonesa|mostaza|tomate frito/, 1.05],
  [/leche|milk|yogur|yogurt|kefir|bebida/, 1.03],
];

export function density(product) {
  if (product.liquid) return 1; // macros por 100 ml: 1 ml = 1 unidad base
  if (product.tbspGrams) return product.tbspGrams / 15;
  const name = (product.name || '').toLowerCase();
  for (const [re, d] of DENSITY) if (re.test(name)) return d;
  return 1;
}

// Unidades que tienen sentido para un producto.
export function unitsFor(product) {
  const list = product.liquid ? ['ml', 'vaso', 'taza', 'cda', 'cdta'] : ['g', 'cda', 'cdta', 'taza'];
  if (product.servingGrams) list.splice(1, 0, 'racion');
  return list;
}

export function baseUnit(product) {
  return product.liquid ? 'ml' : 'g';
}

// Cantidad en la unidad elegida → gramos (o ml en bebidas), que es la base de per100.
export function toBase(product, qty, unit) {
  const q = Number(qty) || 0;
  if (unit === 'g' || (unit === 'ml' && product.liquid)) return q;
  if (unit === 'racion') return q * (product.servingGrams || 100);
  const u = UNITS[unit];
  if (!u || !u.ml) return q;
  return q * u.ml * density(product);
}

// Fracciones habituales para mostrar cantidades.
const FRACS = [[1 / 4, '¼'], [1 / 3, '⅓'], [1 / 2, '½'], [2 / 3, '⅔'], [3 / 4, '¾']];
function fracText(q) {
  const whole = Math.floor(q + 1e-9);
  const rest = q - whole;
  if (rest < 0.01) return String(whole);
  const f = FRACS.find(([v]) => Math.abs(rest - v) < 0.01);
  if (!f) return String(Math.round(q * 100) / 100).replace('.', ',');
  return `${whole || ''}${f[1]}`;
}

// Lee cantidades escritas como 0,5 · 1/3 · 1 1/2 · ½ · 1⅓
export function parseQty(str) {
  let t = String(str ?? '').trim().replace(',', '.');
  for (const [v, ch] of FRACS) t = t.replace(ch, ` ${v}`);
  const parts = t.split(/\s+/).filter(Boolean);
  let total = 0;
  for (const part of parts) {
    const m = part.match(/^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
    const n = m ? Number(m[1]) / Number(m[2]) : Number(part);
    if (!Number.isFinite(n)) return 0;
    total += n;
  }
  return total;
}

// Texto para poner en el campo de cantidad (1/3 en vez de 0,3333…)
export function qtyInputText(q) {
  const t = fracText(Number(q) || 0);
  return t.replace('⅓', ' 1/3').replace('⅔', ' 2/3').replace('¼', ' 1/4').replace('½', ' 1/2').replace('¾', ' 3/4').trim();
}

export function qtyLabel(qty, unit) {
  const u = UNITS[unit] || UNITS.g;
  const q = Number(qty) || 0;
  if (unit === 'g' || unit === 'ml') return `${Math.round(q * 10) / 10} ${u.one}`;
  const shown = fracText(q);
  return `${shown} ${q > 0 && q <= 1 ? u.one : u.many}`;
}

// Etiqueta de una entrada del diario, con la equivalencia en g/ml si aplica.
export function entryLabel(e) {
  if (!e.unit || e.unit === 'g' || e.unit === 'ml') return qtyLabel(e.amount, e.unit || 'g');
  if (e.kind === 'meal') return null;
  const base = e.items && e.items[0] ? Math.round(e.items[0].grams) : null;
  return `${qtyLabel(e.amount, e.unit)}${base ? ` (${base} ${e.liquid ? 'ml' : 'g'})` : ''}`;
}
