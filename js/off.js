// Open Food Facts: datos de productos por código de barras o por nombre.
import { per100FromOFF } from './calc.js';

const FIELDS = 'product_quantity_unit,nutrition_data_per,code,product_name,product_name_es,product_name_en,brands,nutriments,serving_quantity,quantity,image_front_small_url';

function toProduct(p) {
  const name = p.product_name_es || p.product_name || p.product_name_en || 'Producto sin nombre';
  const per100 = per100FromOFF(p.nutriments);
  const complete = !!(p.nutriments && (p.nutriments['energy-kcal_100g'] != null || p.nutriments['energy_100g'] != null));
  return {
    barcode: p.code,
    name: name.trim(),
    brand: (p.brands || '').split(',')[0].trim(),
    per100,
    servingGrams: Number(p.serving_quantity) || null,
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

export async function searchByName(text) {
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(text)}&search_simple=1&action=process&json=1&page_size=24&sort_by=unique_scans_n&lc=es&fields=${FIELDS}`;
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 10000);
  const res = await fetch(url, { signal: ctl.signal }).finally(() => clearTimeout(t));
  if (!res.ok) return [];
  const data = await res.json();
  return (data.products || []).filter((p) => p.code).map(toProduct);
}
