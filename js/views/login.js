// Inicio de sesión: Google o email y contraseña.
import { login } from '../fb.js';
import { $, toast } from '../ui.js';

const ERR = {
  'auth/invalid-credential': 'Email o contraseña incorrectos.',
  'auth/wrong-password': 'Contraseña incorrecta.',
  'auth/user-not-found': 'No hay ninguna cuenta con ese email.',
  'auth/email-already-in-use': 'Ya existe una cuenta con ese email. Inicia sesión.',
  'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
  'auth/invalid-email': 'El email no es válido.',
  'auth/popup-blocked': 'El navegador bloqueó la ventana. Prueba con email y contraseña.',
  'auth/popup-closed-by-user': 'Se cerró la ventana antes de terminar.',
  'auth/unauthorized-domain': 'Falta autorizar este dominio en Firebase (Authentication → Configuración → Dominios autorizados).',
  'auth/operation-not-allowed': 'El acceso con email y contraseña no está activado en Firebase: Authentication → Método de inicio de sesión → Correo electrónico/contraseña → Habilitar.',
  'auth/network-request-failed': 'Sin conexión. Inténtalo de nuevo.',
  'auth/missing-password': 'Escribe una contraseña.',
  'auth/missing-email': 'Escribe tu email.',
  'auth/admin-restricted-operation': 'El registro con email está desactivado en Firebase (Authentication → Configuración → Acciones de usuario → permitir crear cuentas).',
  'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos.',
};
const msg = (e) => ERR[e?.code] || `No se pudo iniciar sesión (${e?.code || e?.message || 'error'}).`;

export function renderLogin(root) {
  root.innerHTML = `
    <div class="login">
      <div class="logo">M</div>
      <h1>Macros</h1>
      <p class="muted">Tu seguimiento de comida, sincronizado en todos tus dispositivos.</p>
      <button class="btn primary full" id="lg-google">Continuar con Google</button>
      <div class="or"><span>o con email</span></div>
      <label class="field"><span>Email</span><input class="input" id="lg-email" type="email" autocomplete="email"></label>
      <label class="field"><span>Contraseña (mínimo 6 caracteres)</span><input class="input" id="lg-pass" type="password" autocomplete="current-password"></label>
      <button class="btn full" id="lg-in">Entrar</button>
      <p class="login-err" id="lg-err" role="alert" hidden></p>
      <div class="row-actions center">
        <button class="link" id="lg-reg">Crear cuenta</button>
        <button class="link" id="lg-reset">He olvidado la contraseña</button>
      </div>
    </div>`;
  const email = () => $('#lg-email', root).value.trim();
  const pass = () => $('#lg-pass', root).value;
  const errBox = $('#lg-err', root);
  const showErr = (t) => { errBox.textContent = t; errBox.hidden = !t; };
  const run = async (btn, fn) => {
    showErr('');
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Un momento…';
    try { await fn(); } catch (e) { showErr(msg(e)); console.error(e); }
    btn.disabled = false;
    btn.textContent = label;
  };
  const check = (needPass = true) => {
    if (!email()) { showErr('Escribe tu email.'); return false; }
    if (needPass && pass().length < 6) { showErr('La contraseña debe tener al menos 6 caracteres.'); return false; }
    return true;
  };
  $('#lg-google', root).onclick = (e) => run(e.currentTarget, login.google);
  $('#lg-in', root).onclick = (e) => { if (check()) run(e.currentTarget, () => login.email(email(), pass())); };
  $('#lg-reg', root).onclick = (e) => { if (check()) run(e.currentTarget, () => login.register(email(), pass())); };
  $('#lg-reset', root).onclick = (e) => {
    if (!check(false)) return;
    run(e.currentTarget, async () => { await login.reset(email()); toast('Te he enviado un email para cambiarla'); });
  };
}
