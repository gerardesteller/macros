// Arranque, sesión y navegación.
import { auth, onAuthStateChanged } from './fb.js';
import { state, start, stop, subscribe } from './store.js';
import { $ } from './ui.js';
import { renderLogin } from './views/login.js';
import { renderToday } from './views/today.js';
import { renderMeals } from './views/meals.js';
import { renderProfile } from './views/profile.js';
import { renderHome } from './views/home.js';
import { openAdd } from './views/add.js';
import { scanProduct, askAmount } from './views/pickers.js';
import { logProduct, defaultSlot, resetTargetDate } from './views/add.js';
import { toast, sheet } from './ui.js';
import { invFor } from './store.js';
import { addToHome } from './views/home.js';
import { applyStepsFromUrl } from './views/day.js';

const main = $('#main');
const nav = $('#nav');

const ROUTES = {
  hoy: renderToday,
  comidas: renderMeals,
  casa: renderHome,
  perfil: renderProfile,
};
// Vistas con formularios: no se repintan cuando llegan datos nuevos.
const STATIC = new Set(['perfil']);

let lastRoute = null;
let lastUid;
let authReady = false;
let stepsApplied = false;

function route() {
  return (location.hash.replace('#/', '') || 'hoy').split('?')[0];
}

function render(fromData = false) {
  if (!authReady) {
    nav.hidden = true;
    main.innerHTML = '<div class="loading">Cargando…</div>';
    return;
  }
  if (!state.uid) {
    nav.hidden = true;
    renderLogin(main);
    lastRoute = 'login';
    return;
  }
  if (!state.profileLoaded) {
    nav.hidden = true;
    main.innerHTML = '<div class="loading">Cargando…</div>';
    lastRoute = 'loading';
    return;
  }
  if (!state.profile) {
    nav.hidden = true;
    if (lastRoute !== 'onboarding') renderProfile(main, { onboarding: true });
    lastRoute = 'onboarding';
    return;
  }
  nav.hidden = false;
  if (!stepsApplied) { stepsApplied = true; applyStepsFromUrl(); }
  let r = route();
  if (!ROUTES[r]) r = 'hoy';
  if (fromData && STATIC.has(r) && lastRoute === r) return;
  const changed = r !== lastRoute;
  const y = window.scrollY;
  ROUTES[r](main);
  if (changed) window.scrollTo(0, 0);
  else window.scrollTo(0, y);
  lastRoute = r;
  nav.querySelectorAll('[data-route]').forEach((a) => a.classList.toggle('on', a.dataset.route === r));
}

onAuthStateChanged(auth, (user) => {
  const uid = user ? user.uid : null;
  const first = !authReady;
  authReady = true;
  if (uid === lastUid && !first) return;
  lastUid = uid;
  if (uid) start(uid);
  else stop();
  lastRoute = null;
  render();
});

subscribe(() => render(true));
window.addEventListener('hashchange', () => render());

$('#nav-add').onclick = () => openAdd();
// Escanear desde la barra: elegir entre apuntarlo como comida o guardarlo en casa.
$('#nav-scan').onclick = () => {
  scanProduct((p) => {
    const have = invFor(p.id, { includeFrozen: true }).reduce((a, i) => a + i.qty, 0);
    sheet(p.name, (body, close) => {
      body.innerHTML = `
        ${have ? `<p class="muted center">Ya tienes ${Math.round(have)} ${p.liquid ? 'ml' : 'g'} en casa.</p>` : ''}
        <button class="btn primary full" id="ch-eat">Me lo como ahora</button>
        <button class="btn full" id="ch-home">Guardar la compra en casa</button>`;
      body.querySelector('#ch-eat').onclick = () => {
        close();
        const slot = defaultSlot();
        resetTargetDate();
        askAmount(p, (amt) => { logProduct(p, slot, amt); toast(`${p.name} añadido`); });
      };
      body.querySelector('#ch-home').onclick = () => { close(); addToHome(p); };
    });
  });
};

// Service worker: offline + instalación. Recarga cuando hay versión nueva.
// Service worker: offline + instalación. Si hay versión nueva, se aplica sola recargando.
if ('serviceWorker' in navigator) {
  let current = navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // La primera vez solo toma el control; los cambios siguientes son versiones nuevas.
    if (!current) { current = navigator.serviceWorker.controller; return; }
    if (reloaded) return;
    reloaded = true;
    location.reload();
  });
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
}

render();
