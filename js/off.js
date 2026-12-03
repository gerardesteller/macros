// Open Food Facts: datos de productos por código de barras o por nombre.
import { per100FromOFF } from './calc.js';

const FIELDS = 'product_quantity,product_quantity_unit,nutrition_data_per,code,product_name,product_name_es,product_name_en,brands,nutriments,serving_quantity,quantity,image_front_small_url';

// Contenido del envase: "650 g", "1 l", "4 x 125 g" → { total, count, each } en g o ml.
export function parseQuantity(q, num, unit) {
  const toBase = (n, u) => {
    const v = Number(String(n).replace(',', '.'));
    u = (u || '').toLowerCase();
    return u === 'kg' || u === 'l' ? v * 1000 : u === 'cl' ? v * 10 : v;
  };
  const text = String(q || '');
  const multi = text.match(/(\d+)\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l)\b/i);
  if (multi) {
    const count = Number(multi[1]);
    const each = toBase(multi[2], multi[3]);
    return { total: count * each, count, each };
  }
  if (Number(num) > 0) return { total: toBase(num, unit || 'g'), count: null, each: null };
  const one = text.match(/(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l)\b/i);
  if (one) return { total: toBase(one[1], one[2]), count: null, each: null };
  return null;
}

// Nombre en minúsculas con la primera letra en mayúscula ("LECHE ENTERA" → "Leche entera").
export function nameCase(s) {
  const t = String(s || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');
  return t ? t[0].toLocaleUpperCase('es') + t.slice(1) : t;
}

function toProduct(p) {
  const name = p.product_name_es || p.product_name || p.product_name_en || 'Producto sin nombre';
  const per100 = per100FromOFF(p.nutriments);
  const complete = !!(p.nutriments && (p.nutriments['energy-kcal_100g'] != null || p.nutriments['energy_100g'] != null));
  return {
    barcode: p.code,
    name: nameCase(name),
    brand: (p.brands || '').split(',')[0].trim(),
    per100,
    servingGrams: Number(p.serving_quantity) || null,
    ...(() => {
      const pq = parseQuantity(p.quantity, p.product_quantity, p.product_quantity_unit);
      return pq ? { packageQty: Math.round(pq.total), packageText: p.quantity || '', packageCount: pq.count, ...(pq.each && !p.serving_quantity ? { servingGrams: pq.each } : {}) } : { packageQty: null, packageText: p.quantity || '' };
    })(),
    image: p.image_front_small_url || null,
    liquid: p.product_quantity_unit === 'ml' || /^100\s*ml$/i.test(p.nutrition_data_per || '') || /\d\s*(ml|cl|l)\b/i.test(p.quantity || ''),
    source: 'off',
    complete,
  };
}

export async function lookupBarcode(code) {
  const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`);
  if (!res.ok) return null;
  const data = await res.json();
  if (data.status !== 1 || !data.product) return null;
  return toProduct({ code, ...data.product });
}

// Búsqueda por nombre. Open Food Facts limita las búsquedas a 10 por minuto y el buscador antiguo es lento,
// así que: primero el buscador nuevo (search-a-licious), si falla el antiguo; caché por texto y
// se cancela la búsqueda anterior si escribes otra cosa.
const searchCache = new Map();
let inflight = null;

const pickText = (v) => (v && typeof v === 'object' ? v.es || v.en || v.main || Object.values(v)[0] : v) || '';

async function fetchJSON(url, ms, signal) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  const onAbort = () => ctl.abort();
  signal?.addEventListener('abort', onAbort);
  try {
    const res = await fetch(url, { signal: ctl.signal });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } finally {
    clearTimeout(t);
    signal?.removeEventListener('abort', onAbort);
  }
}

async function searchNew(text, signal) {
  const url = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(text)}&page_size=24&langs=es,en&fields=code,product_name,brands,quantity,product_quantity,product_quantity_unit,serving_quantity,nutriments,image_front_small_url`;
  const data = await fetchJSON(url, 8000, signal);
  return (data.hits || []).filter((h) => h.code).map((h) => toProduct({
    ...h, product_name: pickText(h.product_name), brands: Array.isArray(h.brands) ? h.brands.join(',') : pickText(h.brands),
  }));
}

async function searchOld(text, signal) {
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(text)}&search_simple=1&action=process&json=1&page_size=24&sort_by=unique_scans_n&lc=es&fields=${FIELDS}`;
  const data = await fetchJSON(url, 20000, signal);
  return (data.products || []).filter((p) => p.code).map(toProduct);
}

export async function searchByName(text) {
  const key = text.trim().toLowerCase();
  if (searchCache.has(key)) return searchCache.get(key);
  inflight?.abort();
  const ctl = new AbortController();
  inflight = ctl;
  let out;
  try {
    out = await searchNew(key, ctl.signal);
  } catch (e) {
    if (ctl.signal.aborted) throw Object.assign(new Error('aborted'), { aborted: true });
    out = await searchOld(key, ctl.signal);
  }
  searchCache.set(key, out);
  return out;
}
