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

const frac = { 0.25: '¼', 0.5: '½', 0.75: '¾', 1.5: '1½', 2.5: '2½' };

export function qtyLabel(qty, unit) {
  const u = UNITS[unit] || UNITS.g;
  const q = Number(qty) || 0;
  if (unit === 'g' || unit === 'ml') return `${Math.round(q * 10) / 10} ${u.one}`;
  const shown = frac[q] || String(Math.round(q * 100) / 100).replace('.', ',');
  return `${shown} ${q > 0 && q <= 1 ? u.one : u.many}`;
}

// Etiqueta de una entrada del diario, con la equivalencia en g/ml si aplica.
export function entryLabel(e) {
  if (!e.unit || e.unit === 'g' || e.unit === 'ml') return qtyLabel(e.amount, e.unit || 'g');
  if (e.kind === 'meal') return null;
  const base = e.items && e.items[0] ? Math.round(e.items[0].grams) : null;
  return `${qtyLabel(e.amount, e.unit)}${base ? ` (${base} ${e.liquid ? 'ml' : 'g'})` : ''}`;
}
