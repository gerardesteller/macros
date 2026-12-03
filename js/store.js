// Estado de la app sincronizado con Firestore (users/{uid}/...).
// Firestore guarda una copia local, así que todo funciona sin conexión.
import { db, collection, doc, setDoc, deleteDoc, onSnapshot, query, where } from './fb.js';
import { todayStr, addDays } from './calc.js';
import { weekDates } from './activity.js';
import { nameCase } from './off.js';
import { haptic } from './theme.js';

export const state = {
  uid: null,
  profile: null,
  profileLoaded: false,
  products: new Map(),
  meals: new Map(),
  inventory: new Map(),
  history: [],       // entradas de los últimos 28 días (tendencias)
  historyDays: new Map(), // días (entrenos) de los últimos 28 días
  basket: new Map(), // la Cesta
  weights: [],       // pesajes de los últimos 90 días
  aliases: new Map(), // texto de ticket -> producto
  date: todayStr(),
  diary: [],        // entradas del día seleccionado
  weekDiary: [],    // entradas de la semana del día seleccionado
  days: new Map(),  // fecha -> {steps, workouts, dayType, aiEstimate, freeText, checkinDone}
  week: [],
};

const listeners = new Set();
let unsubs = [];
let diaryUnsub = null;
let daysUnsub = null;
let weekKey = null;

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function emit() {
  listeners.forEach((fn) => fn(state));
}

export const uuid = () =>
  (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

const userCol = (name) => collection(db, 'users', state.uid, name);
const userDoc = (name, id) => doc(db, 'users', state.uid, name, id);

function mapFromSnap(snap) {
  const m = new Map();
  snap.forEach((d) => m.set(d.id, { id: d.id, ...d.data() }));
  return m;
}

export function start(uid) {
  stop();
  state.uid = uid;
  unsubs.push(
    onSnapshot(doc(db, 'users', uid, 'profile', 'main'), (s) => {
      state.profile = s.exists() ? s.data() : null;
      state.profileLoaded = true;
      emit();
    }),
    onSnapshot(userCol('products'), (s) => { state.products = mapFromSnap(s); fixNames(); emit(); }),
    onSnapshot(userCol('meals'), (s) => { state.meals = mapFromSnap(s); emit(); }),
    onSnapshot(userCol('inventory'), (s) => { state.inventory = mapFromSnap(s); emit(); }),
    onSnapshot(userCol('basket'), (s) => { state.basket = mapFromSnap(s); emit(); }),
    onSnapshot(query(userCol('days'), where('date', '>=', addDays(todayStr(), -28))), (s) => { state.historyDays = mapFromSnap(s); emit(); }),
    onSnapshot(userCol('receiptAliases'), (s) => { state.aliases = mapFromSnap(s); emit(); }),
    onSnapshot(query(userCol('weights'), where('date', '>=', addDays(todayStr(), -90))), (s) => {
      state.weights = [...mapFromSnap(s).values()].sort((a, b) => a.date.localeCompare(b.date));
      emit();
    }),
    onSnapshot(query(userCol('diary'), where('date', '>=', addDays(todayStr(), -28))), (s) => {
      const list = [];
      s.forEach((d) => list.push({ id: d.id, ...d.data() }));
      state.history = list;
      emit();
    }),
  );
  setDate(state.date);
}

export function stop() {
  unsubs.forEach((u) => u());
  unsubs = [];
  if (diaryUnsub) diaryUnsub();
  if (daysUnsub) daysUnsub();
  diaryUnsub = null; daysUnsub = null; weekKey = null;
  Object.assign(state, { uid: null, profile: null, profileLoaded: false, products: new Map(), meals: new Map(), inventory: new Map(), basket: new Map(), aliases: new Map(), historyDays: new Map(), weights: [], history: [], diary: [], weekDiary: [], days: new Map() });
}

export function setDate(date) {
  state.date = date;
  const dates = weekDates(date);
  const key = dates[0];
  if (key !== weekKey) {
    weekKey = key;
    state.week = dates;
    if (diaryUnsub) diaryUnsub();
    if (daysUnsub) daysUnsub();
    state.weekDiary = [];
    state.days = new Map();
    diaryUnsub = onSnapshot(query(userCol('diary'), where('date', '>=', dates[0]), where('date', '<=', dates[6])), (s) => {
      const list = [];
      s.forEach((d) => list.push({ id: d.id, ...d.data() }));
      list.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      state.weekDiary = list;
      state.diary = list.filter((e) => e.date === state.date);
      emit();
    });
    daysUnsub = onSnapshot(query(userCol('days'), where('date', '>=', dates[0]), where('date', '<=', dates[6])), (s) => {
      state.days = mapFromSnap(s);
      emit();
    });
  }
  state.diary = state.weekDiary.filter((e) => e.date === date);
  emit();
}

export const dayOf = (date) => state.days.get(date) || { date };

export function saveDay(date, patch) {
  const cur = state.days.get(date) || { id: date, date };
  const data = stamp({ ...cur, ...patch, id: date, date }, !state.days.has(date));
  state.days.set(date, data);
  write(setDoc(userDoc('days', date), data, { merge: true }));
  emit();
  return data;
}

const stamp = (obj, isNew) => {
  const now = Date.now();
  return { ...obj, updatedAt: now, ...(isNew ? { createdAt: now } : {}) };
};

// Las escrituras no se esperan: con caché offline se aplican al momento en local.
const write = (p) => p.catch((e) => console.error('Error guardando', e));

export function saveProfile(profile) {
  write(setDoc(doc(db, 'users', state.uid, 'profile', 'main'), stamp(profile, !state.profile), { merge: true }));
}

// Los productos escaneados que ya tenías guardados pasan al mismo formato de nombre.
let namesFixed = false;
function fixNames() {
  if (namesFixed) return;
  namesFixed = true;
  for (const p of state.products.values()) {
    if (!p.barcode || !p.name) continue;
    const n = nameCase(p.name);
    if (n !== p.name) { p.name = n; write(setDoc(userDoc('products', p.id), { name: n }, { merge: true })); }
  }
}

export function saveProduct(prod) {
  const isNew = !prod.id || !state.products.has(prod.id);
  const id = prod.id || uuid();
  const data = stamp({ ...prod, id }, isNew);
  state.products.set(id, data);
  write(setDoc(userDoc('products', id), data, { merge: true }));
  return data;
}

export function deleteProduct(id) {
  write(deleteDoc(userDoc('products', id)));
}

export function findProductByBarcode(code) {
  for (const p of state.products.values()) if (p.barcode === code) return p;
  return null;
}

export function saveMeal(meal) {
  const isNew = !meal.id || !state.meals.has(meal.id);
  const id = meal.id || uuid();
  const data = stamp({ ...meal, id }, isNew);
  state.meals.set(id, data);
  write(setDoc(userDoc('meals', id), data, { merge: true }));
  return data;
}

export function deleteMeal(id) {
  write(deleteDoc(userDoc('meals', id)));
}

// entry: {date, slot, kind:'product'|'meal', refId, name, amount, unit, macros}
export function addEntry(entry) {
  const id = uuid();
  const data = stamp({ ...entry, id }, true);
  write(setDoc(userDoc('diary', id), data));
  touch(entry.kind, entry.refId);
  haptic();
  return data;
}

export function updateEntry(entry) {
  write(setDoc(userDoc('diary', entry.id), stamp(entry, false), { merge: true }));
}

export function deleteEntry(id) {
  write(deleteDoc(userDoc('diary', id)));
}

// Recientes: contador y último uso en el propio producto o comida.
function touch(kind, id) {
  const col = kind === 'meal' ? 'meals' : 'products';
  const map = kind === 'meal' ? state.meals : state.products;
  const item = map.get(id);
  if (!item) return;
  write(setDoc(userDoc(col, id), { lastUsed: Date.now(), useCount: (item.useCount || 0) + 1 }, { merge: true }));
}

export function toggleFav(kind, id) {
  const col = kind === 'meal' ? 'meals' : 'products';
  const map = kind === 'meal' ? state.meals : state.products;
  const item = map.get(id);
  if (!item) return;
  write(setDoc(userDoc(col, id), { fav: !item.fav }, { merge: true }));
}

// ---------- Inventario (nevera, congelador, despensa) ----------
// item: { id, productId, name, zone, qty (g o ml que quedan), initialQty, portionSize?,
//         expiresAt, openedAt?, frozenAt?, purchasedAt }

export function saveInv(item) {
  const isNew = !item.id || !state.inventory.has(item.id);
  const id = item.id || uuid();
  const data = stamp({ ...item, id }, isNew);
  state.inventory.set(id, data);
  write(setDoc(userDoc('inventory', id), data, { merge: true }));
  return data;
}

export function deleteInv(id) {
  state.inventory.delete(id);
  write(deleteDoc(userDoc('inventory', id)));
}

// Lo que hay de un producto, listo para usar (sin congelador), primero lo que caduca antes.
export function invFor(productId, { includeFrozen = false } = {}) {
  return [...state.inventory.values()]
    .filter((i) => i.productId === productId && i.qty > 0 && (includeFrozen || i.zone !== 'congelador'))
    .sort((a, b) => (a.openedAt ? 0 : 1) - (b.openedAt ? 0 : 1) || (a.expiresAt || Infinity) - (b.expiresAt || Infinity));
}

// Resta del inventario. Devuelve lo descontado para poder devolverlo si se borra la comida.
export function deductInv(productId, grams, { onOpen } = {}) {
  let left = grams;
  const taken = [];
  for (const it of invFor(productId)) {
    if (left <= 0) break;
    const take = Math.min(it.qty, left);
    left -= take;
    const qty = Math.round((it.qty - take) * 10) / 10;
    taken.push({ invId: it.id, grams: take, snapshot: { ...it } });
    if (qty <= 0.5) deleteInv(it.id);
    else saveInv({ ...it, qty, ...(it.openedAt ? {} : onOpen ? onOpen(it) : { openedAt: Date.now() }) });
  }
  return taken;
}

export function restoreInv(taken = []) {
  for (const t of taken) {
    const cur = state.inventory.get(t.invId);
    if (cur) saveInv({ ...cur, qty: Math.round((cur.qty + t.grams) * 10) / 10 });
    else if (t.snapshot) saveInv({ ...t.snapshot, qty: Math.round(t.grams * 10) / 10 });
  }
}

// ---------- Cesta ----------
// item: { id, productId?, name, qty (g/ml, opcional), units?, note?, source: 'auto'|'manual', done }
export function saveBasket(item) {
  const isNew = !item.id || !state.basket.has(item.id);
  const id = item.id || uuid();
  const data = stamp({ ...item, id }, isNew);
  state.basket.set(id, data);
  write(setDoc(userDoc('basket', id), data, { merge: true }));
  emit();
  return data;
}

export function deleteBasket(id) {
  state.basket.delete(id);
  write(deleteDoc(userDoc('basket', id)));
  emit();
}

// ---------- Peso ----------
export function saveWeight(date, kg) {
  const data = stamp({ id: date, date, kg }, true);
  state.weights = [...state.weights.filter((w) => w.date !== date), data].sort((a, b) => a.date.localeCompare(b.date));
  write(setDoc(userDoc('weights', date), data, { merge: true }));
  emit();
}

export function deleteWeight(date) {
  state.weights = state.weights.filter((w) => w.date !== date);
  write(deleteDoc(userDoc('weights', date)));
  emit();
}

// ---------- Alias de ticket ----------
export const aliasKey = (store, raw) =>
  `${store}|${raw}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9|]+/g, '-').slice(0, 140);

export function saveAlias(store, raw, productId) {
  const id = aliasKey(store, raw);
  const data = stamp({ id, store, raw, productId }, !state.aliases.has(id));
  state.aliases.set(id, data);
  write(setDoc(userDoc('receiptAliases', id), data, { merge: true }));
}
