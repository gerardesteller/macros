// Reglas por tipo de alimento: caducidad cerrado/abierto, congelado y si se puede congelar.
// Días aproximados en nevera salvo que se indique. Editables por producto en la app.
export const CATEGORIES = [
  { key: 'congelado',    label: 'Congelado',        re: /congelad|frozen|helado/, closed: 180, opened: 180, freeze: 180, zone: 'congelador' },
  { key: 'carne_picada', label: 'Carne picada',     re: /picad[ao]|hamburguesa|burger/, closed: 1, opened: 1, freeze: 90, thaw: 1, zone: 'nevera' },
  { key: 'embutido',     label: 'Embutido',         re: /jam[oó]n|pavo cocido|chorizo|salchich[oó]n|fuet|lomo embuchado|mortadela|bacon|beicon|ham\b/, closed: 21, opened: 5, freeze: 60, thaw: 2, zone: 'nevera' },
  { key: 'carne',        label: 'Carne fresca',     re: /pollo|pechuga|muslo|pavo|cerdo|ternera|vacuno|lomo|solomillo|filete|chuleta|cordero|conejo|chicken|beef|pork|turkey/, closed: 2, opened: 2, freeze: 120, thaw: 1, zone: 'nevera' },
  { key: 'pescado',      label: 'Pescado fresco',   re: /salm[oó]n|merluza|bacalao|at[uú]n fresco|lubina|dorada|pescado|sardina|boquer[oó]n|fish|salmon/, closed: 2, opened: 1, freeze: 90, thaw: 1, zone: 'nevera' },
  { key: 'marisco',      label: 'Marisco',          re: /gamba|langostino|mejill[oó]n|calamar|sepia|pulpo|prawn|shrimp/, closed: 1, opened: 1, freeze: 90, thaw: 1, zone: 'nevera' },
  { key: 'huevos',       label: 'Huevos',           re: /huevo|egg/, closed: 28, opened: 28, freeze: null, zone: 'nevera' },
  { key: 'yogur',        label: 'Yogur',            re: /yogur|yogurt|k[eé]fir|skyr|petit/, closed: 21, opened: 3, freeze: null, zone: 'nevera' },
  { key: 'leche',        label: 'Leche',            re: /leche|milk|bebida de (avena|soja|almendra)/, closed: 90, opened: 4, freeze: 60, thaw: 2, zone: 'despensa' },
  { key: 'queso_fresco', label: 'Queso fresco',     re: /queso fresco|burgos|mozzarella|reques[oó]n|cottage|ricotta|queso batido/, closed: 14, opened: 4, freeze: null, zone: 'nevera' },
  { key: 'queso',        label: 'Queso curado',     re: /queso|cheese|parmesano|cheddar|manchego|emmental|gouda/, closed: 60, opened: 21, freeze: 90, thaw: 2, zone: 'nevera' },
  { key: 'salsa',        label: 'Salsas',           re: /salsa|ketchup|mayonesa|mostaza|tomate frito|pesto|hummus/, closed: 180, opened: 21, freeze: null, zone: 'despensa' },
  { key: 'verdura_hoja', label: 'Verdura de hoja',  re: /lechuga|r[uú]cula|can[oó]nigo|espinaca fresca|ensalada|lettuce/, closed: 5, opened: 3, freeze: null, zone: 'nevera' },
  { key: 'no_congelar',  label: 'Fruta/verdura que no se congela', re: /tomate|pepino|aguacate|patata|r[aá]bano|apio|sand[ií]a|mel[oó]n/, closed: 7, opened: 2, freeze: null, zone: 'nevera' },
  { key: 'fruta_verdura',label: 'Fruta y verdura',  re: /pl[aá]tano|manzana|pera|naranja|mandarina|fresa|ar[aá]ndano|uva|kiwi|pimiento|calabac[ií]n|br[oó]coli|zanahoria|cebolla|ajo|champi[ñn][oó]n|berenjena|jud[ií]a verde|fruit|banana|apple/, closed: 7, opened: 3, freeze: 240, thaw: 1, zone: 'nevera' },
  { key: 'pan',          label: 'Pan',              re: /pan\b|barra|baguette|bread|tortilla de trigo|wrap|bagel/, closed: 4, opened: 3, freeze: 90, thaw: 2, zone: 'despensa' },
  { key: 'cocinado',     label: 'Comida cocinada',  re: /cocinad|tupper|sobras/, closed: 3, opened: 3, freeze: 90, thaw: 2, zone: 'nevera' },
  { key: 'despensa',     label: 'Despensa',         re: /arroz|pasta|macarr|espagueti|lentej|garbanzo|alubia|quinoa|avena|harina|az[uú]car|aceite|conserva|lata|at[uú]n|sardinas en|caf[eé]|cacao|frutos secos|nueces|almendra|cacahuete|crema de|miel|cereales|galleta|prote[ií]na|whey/, closed: 365, opened: 90, freeze: null, zone: 'despensa' },
];
const DEFAULT = { key: 'otro', label: 'Otro', closed: 7, opened: 4, freeze: 60, thaw: 2, zone: 'nevera' };

export function categoryOf(product) {
  if (product && product.category) {
    const c = CATEGORIES.find((x) => x.key === product.category);
    if (c) return c;
  }
  const name = (product?.name || '').toLowerCase();
  return CATEGORIES.find((c) => c.re.test(name)) || DEFAULT;
}

export const canFreeze = (product) => {
  if (product?.freezable === false) return false;
  if (product?.freezable === true) return true;
  return categoryOf(product).freeze != null;
};

const DAY = 86400000;
export const daysFromNow = (n) => Date.now() + n * DAY;
export function daysLeft(ts) {
  if (!ts) return null;
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const end = new Date(ts); end.setHours(0, 0, 0, 0);
  return Math.round((end - start) / DAY);
}

// Fecha de caducidad para un artículo según zona y estado.
export function expiryFor(product, { zone, opened = false }) {
  const c = categoryOf(product);
  if (zone === 'congelador') return daysFromNow(product?.freezeDays ?? c.freeze ?? 90);
  const days = opened ? (product?.openedDays ?? c.opened) : (product?.closedDays ?? c.closed);
  return daysFromNow(days);
}

export const ZONES = { nevera: 'Nevera', congelador: 'Congelador', despensa: 'Despensa' };
