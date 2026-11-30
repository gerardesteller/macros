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
  'auth/operation-not-allowed': 'Este método de acceso no está activado en Firebase.',
  'auth/network-request-failed': 'Sin conexión. Inténtalo de nuevo.',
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
      <label class="field"><span>Contraseña</span><input class="input" id="lg-pass" type="password" autocomplete="current-password"></label>
      <button class="btn full" id="lg-in">Entrar</button>
      <div class="row-actions center">
        <button class="link" id="lg-reg">Crear cuenta</button>
        <button class="link" id="lg-reset">He olvidado la contraseña</button>
      </div>
    </div>`;
  const email = () => $('#lg-email', root).value.trim();
  const pass = () => $('#lg-pass', root).value;
  const run = async (fn) => {
    try { await fn(); } catch (e) { toast(msg(e)); console.error(e); }
  };
  $('#lg-google', root).onclick = () => run(login.google);
  $('#lg-in', root).onclick = () => run(() => login.email(email(), pass()));
  $('#lg-reg', root).onclick = () => run(() => login.register(email(), pass()));
  $('#lg-reset', root).onclick = () => run(async () => {
    if (!email()) { toast('Escribe tu email primero'); return; }
    await login.reset(email());
    toast('Te he enviado un email para cambiarla');
  });
}
