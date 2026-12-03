// Apariencia: tema claro/oscuro, color principal, densidad y otras preferencias de la interfaz.
// Se guardan en el perfil (para todos tus dispositivos) y en este dispositivo (para que no parpadee al abrir).
import { state } from './store.js';

export const ACCENTS = {
  verde: { label: 'Verde', fill: '#30D158', ink: '#248A3D', dark: '#30D158' },
  azul: { label: 'Azul', fill: '#0A84FF', ink: '#0062CC', dark: '#409CFF' },
  naranja: { label: 'Naranja', fill: '#FF9F0A', ink: '#C93400', dark: '#FFB340' },
  morado: { label: 'Morado', fill: '#BF5AF2', ink: '#8944AB', dark: '#DA8FFF' },
  rosa: { label: 'Rosa', fill: '#FF375F', ink: '#D70040', dark: '#FF6482' },
};

export const CARDS = {
  anillos: 'Anillos de macros',
  actividad: 'Actividad',
  peso: 'Peso',
  semana: 'Balance de la semana',
  avisos: 'Avisos (caducidad, compra, proteína)',
};

export const DEFAULT_UI = {
  theme: 'auto', accent: 'verde', density: 'normal', units: 'g', sticky: true, anim: true, vib: true,
  cards: Object.keys(CARDS).map((id) => ({ id, on: true })),
};

const LS = 'macros-ui';

export function ui() {
  let local = null;
  try { local = JSON.parse(localStorage.getItem(LS) || 'null'); } catch { /* sin almacenamiento */ }
  const u = { ...DEFAULT_UI, ...(local || {}), ...(state.profile?.ui || {}) };
  // Tarjetas: respeta el orden guardado y añade las nuevas al final.
  const saved = (u.cards || []).filter((c) => CARDS[c.id]);
  for (const id of Object.keys(CARDS)) if (!saved.some((c) => c.id === id)) saved.push({ id, on: true });
  u.cards = saved;
  if (!ACCENTS[u.accent]) u.accent = 'verde';
  return u;
}

export function cardOn(id) {
  return ui().cards.find((c) => c.id === id)?.on !== false;
}

let lastKey = '';
export function applyUi() {
  const u = ui();
  const key = JSON.stringify(u);
  if (key === lastKey) return;
  lastKey = key;
  try { localStorage.setItem(LS, key); } catch { /* sin almacenamiento */ }
  const h = document.documentElement;
  h.dataset.theme = u.theme;
  h.dataset.density = u.density;
  h.dataset.anim = u.anim ? 'on' : 'off';
  const a = ACCENTS[u.accent];
  h.style.setProperty('--accent-fill', a.fill);
  h.style.setProperty('--accent-ink-l', a.ink);
  h.style.setProperty('--accent-ink-d', a.dark);
  const dark = u.theme === 'dark' || (u.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelectorAll('meta[name=theme-color]').forEach((m) => m.setAttribute('content', dark ? '#000000' : '#F2F2F7'));
}

// Vibración ligera (Android; en iPhone Safari no la permite y no hace nada).
export function haptic(ms = 10) {
  if (!ui().vib) return;
  try { navigator.vibrate?.(ms); } catch { /* no disponible */ }
}

matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { lastKey = ''; applyUi(); });
