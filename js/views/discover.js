// Recetas: catálogo inicial y "Descubrir" con Spoonacular según lo que tienes en casa.
import { state, saveProduct, saveMeal, saveProfile } from '../store.js';
import { FOODS } from '../foods.js';
import { CATALOG } from '../catalog.js';
import { esc, $, sheet, toast, fmt, macroLine } from '../ui.js';

// ---------- Catálogo inicial ----------
function genericProduct(name) {
  const f = FOODS.find((x) => x.name === name);
  if (!f) return null;
  const have = [...state.products.values()].find((p) => p.genericId === f.id);
  if (have) return have;
  const { id, generic, ...rest } = f;
  return saveProduct({ ...rest, genericId: id, source: 'generic' });
}

export function importCatalog() {
  const names = new Set([...state.meals.values()].map((m) => m.name.toLowerCase()));
  let n = 0;
  for (const [name, type, servings, tags, ings] of CATALOG) {
    if (names.has(name.toLowerCase())) continue;
    const items = ings.map(([food, grams]) => { const p = genericProduct(food); return p ? { productId: p.id, name: p.name, grams } : null; }).filter(Boolean);
    saveMeal({ type, name, servings, tags, items, source: 'catalogo' });
    n++;
  }
  toast(n ? `${n} recetas añadidas` : 'Ya tenías todas las recetas de ejemplo');
}

// ---------- Spoonacular ----------
const ES_EN = [
  [/pollo|chicken/, 'chicken'], [/pavo/, 'turkey'], [/ternera|vacuno|beef/, 'beef'], [/cerdo|lomo/, 'pork'], [/salm[oó]n/, 'salmon'],
  [/at[uú]n/, 'tuna'], [/merluza|bacalao|pescado blanco/, 'white fish'], [/gamba|langostino/, 'shrimp'], [/huevo/, 'eggs'],
  [/arroz/, 'rice'], [/pasta|macarr|espagueti/, 'pasta'], [/noodle/, 'noodles'], [/patata/, 'potatoes'], [/boniato/, 'sweet potato'],
  [/lentej/, 'lentils'], [/garbanzo/, 'chickpeas'], [/alubia/, 'beans'], [/quinoa/, 'quinoa'], [/avena/, 'oats'], [/pan\b|wrap|tortilla de trigo/, 'bread'],
  [/tomate/, 'tomato'], [/cebolla/, 'onion'], [/ajo/, 'garlic'], [/pimiento/, 'bell pepper'], [/calabac/, 'zucchini'], [/berenjena/, 'eggplant'],
  [/br[oó]coli/, 'broccoli'], [/espinaca/, 'spinach'], [/lechuga/, 'lettuce'], [/zanahoria/, 'carrot'], [/champi/, 'mushrooms'], [/pepino/, 'cucumber'],
  [/pl[aá]tano/, 'banana'], [/manzana/, 'apple'], [/fresa/, 'strawberries'], [/ar[aá]ndano/, 'blueberries'], [/aguacate/, 'avocado'], [/lim[oó]n/, 'lemon'],
  [/yogur/, 'yogurt'], [/leche/, 'milk'], [/queso/, 'cheese'], [/mozzarella/, 'mozzarella'], [/nata/, 'cream'], [/mantequilla de cacahuete|crema de cacahuete/, 'peanut butter'],
  [/aceite/, 'olive oil'], [/tofu/, 'tofu'], [/jam[oó]n/, 'ham'], [/chorizo/, 'chorizo'], [/bacon|beicon/, 'bacon'],
];
const toEnglish = (name) => {
  const n = name.toLowerCase();
  const hit = ES_EN.find(([re]) => re.test(n));
  return hit ? hit[1] : n.replace(/\(.*?\)/g, '').trim();
};

const cache = {
  get(k) { try { const v = JSON.parse(localStorage.getItem('sp:' + k)); return v && Date.now() - v.t < 7 * 864e5 ? v.d : null; } catch { return null; } },
  set(k, d) { try { localStorage.setItem('sp:' + k, JSON.stringify({ t: Date.now(), d })); } catch {} },
};

async function sp(path, params) {
  const key = state.profile?.spoonKey;
  const q = new URLSearchParams({ ...params, apiKey: key }).toString();
  const ck = path + '?' + new URLSearchParams(params).toString();
  const hit = cache.get(ck);
  if (hit) return hit;
  const res = await fetch(`https://api.spoonacular.com${path}?${q}`);
  if (res.status === 401) throw new Error('KEY');
  if (res.status === 402) throw new Error('QUOTA');
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const data = await res.json();
  cache.set(ck, data);
  return data;
}
const spError = (e) => (e.message === 'KEY' ? 'La clave de Spoonacular no es válida.' : e.message === 'QUOTA' ? 'Has gastado la cuota gratuita de hoy de Spoonacular. Vuelve mañana.' : 'No se ha podido conectar con Spoonacular.');

function keySheet(then) {
  sheet('Clave de Spoonacular', (body, close) => {
    body.innerHTML = `
      <p class="small">Para buscar recetas nuevas con lo que tienes uso Spoonacular, que es gratis con una clave personal:</p>
      <ol class="steps-help"><li>Entra en <b>spoonacular.com/food-api/console</b> y crea una cuenta (plan gratis, sin tarjeta).</li>
        <li>En <b>Profile</b> copia tu <b>API Key</b> y pégala aquí.</li></ol>
      <label class="field"><span>API Key</span><input class="input" id="sk-key" value="${esc(state.profile?.spoonKey || '')}" autocomplete="off"></label>
      <button class="btn primary full" id="sk-save">Guardar</button>`;
    $('#sk-save', body).onclick = () => {
      const k = $('#sk-key', body).value.trim();
      if (k.length < 10) { toast('Pega la clave completa'); return; }
      saveProfile({ ...state.profile, spoonKey: k });
      close();
      setTimeout(then, 300);
    };
  });
}

export function discoverSheet() {
  if (!state.profile?.spoonKey) { keySheet(discoverSheet); return; }
  const have = [...new Set([...state.inventory.values()].filter((i) => i.zone !== 'congelador' && i.qty > 0)
    .map((i) => toEnglish(state.products.get(i.productId)?.name || i.name)))].slice(0, 12);
  sheet('Descubrir recetas', (body) => {
    body.innerHTML = `
      <p class="muted small">${have.length ? `Con lo que tienes en casa: ${esc(have.join(', '))}.` : 'No tienes nada en Casa: añade la compra para que busque con lo que tienes.'}</p>
      <div class="search-bar"><input class="input" id="dc-q" placeholder="O escribe ingredientes (en inglés): chicken, rice"></div>
      <button class="btn primary full" id="dc-go">Buscar recetas</button>
      <div id="dc-list"></div>
      <button class="link full" id="dc-key">Cambiar la clave de Spoonacular</button>`;
    const list = $('#dc-list', body);
    let results = [];
    const go = async () => {
      const typed = $('#dc-q', body).value.trim();
      const ingredients = typed || have.join(',');
      if (!ingredients) { toast('Escribe algún ingrediente'); return; }
      list.innerHTML = '<p class="muted pad">Buscando…</p>';
      try {
        results = await sp('/recipes/findByIngredients', { ingredients, number: 12, ranking: 2, ignorePantry: true });
        list.innerHTML = results.length ? `<div class="list">${results.map((r, i) => `<button class="row" data-sp="${i}">
            ${r.image ? `<img class="sp-img" src="${esc(r.image)}" alt="">` : ''}
            <div class="row-main"><div class="row-title">${esc(r.title)}</div>
            <div class="row-sub">Usa ${r.usedIngredientCount} de tus ingredientes · faltan ${r.missedIngredientCount}</div></div></button>`).join('')}</div>`
          : '<p class="muted pad">Sin resultados.</p>';
      } catch (e) { list.innerHTML = `<p class="note">${esc(spError(e))}</p>`; }
    };
    $('#dc-go', body).onclick = go;
    $('#dc-key', body).onclick = () => keySheet(() => {});
    list.onclick = (e) => { const b = e.target.closest('[data-sp]'); if (b) recipeSheet(results[Number(b.dataset.sp)]); };
  });
}

function nutrient(info, name) {
  return info.nutrition?.nutrients?.find((n) => n.name === name)?.amount || 0;
}

function recipeSheet(r) {
  sheet(r.title, async (body, close) => {
    body.innerHTML = '<p class="muted pad">Cargando receta…</p>';
    let info;
    try { info = await sp(`/recipes/${r.id}/information`, { includeNutrition: true }); }
    catch (e) { body.innerHTML = `<p class="note">${esc(spError(e))}</p>`; return; }
    const per = { kcal: Math.round(nutrient(info, 'Calories')), p: Math.round(nutrient(info, 'Protein')), c: Math.round(nutrient(info, 'Carbohydrates')), f: Math.round(nutrient(info, 'Fat')) };
    const weight = info.nutrition?.weightPerServing?.amount || 300;
    const ings = (info.extendedIngredients || []).map((i) => {
      const m = i.measures?.metric;
      return `${m ? `${fmt(m.amount, 1)} ${m.unitShort} ` : ''}${i.nameClean || i.name}`;
    });
    body.innerHTML = `
      ${info.image ? `<img class="prod-img" src="${esc(info.image)}" alt="">` : ''}
      <p class="macro-preview">Por ración (${fmt(weight)} g): ${macroLine(per)}</p>
      <p class="muted small">${info.servings} raciones · ${info.readyInMinutes || '?'} min</p>
      <p class="sec">Ingredientes</p>
      <ul class="ing-list">${ings.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      ${info.sourceUrl ? `<p class="small"><a href="${esc(info.sourceUrl)}" target="_blank" rel="noopener">Ver la receta completa</a></p>` : ''}
      <button class="btn primary full" id="rs-save">Guardar en mis recetas</button>`;
    $('#rs-save', body).onclick = () => {
      const k = 100 / weight;
      const prod = saveProduct({
        name: `${info.title} (ración)`, brand: 'Spoonacular', source: 'spoonacular',
        per100: { kcal: Math.round(per.kcal * k), p: Math.round(per.p * k * 10) / 10, c: Math.round(per.c * k * 10) / 10, f: Math.round(per.f * k * 10) / 10 },
        servingGrams: weight,
      });
      saveMeal({
        type: 'receta', name: info.title, servings: info.servings || 1, tags: [], source: 'spoonacular', sourceUrl: info.sourceUrl || '',
        notes: ings.join('\n'), items: [{ productId: prod.id, name: prod.name, grams: Math.round(weight * (info.servings || 1)) }],
      });
      close();
      toast('Receta guardada en Comidas');
    };
  });
}
