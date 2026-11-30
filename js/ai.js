// Estimación de macros con IA (Gemini a través de Firebase AI Logic, plan gratuito).
import { app } from './fb.js';

// Clave de reCAPTCHA Enterprise para App Check (Firebase la exige para usar AI Logic).
// Déjala vacía si desactivas la "aplicación obligatoria" de App Check para AI Logic.
export const APP_CHECK_SITE_KEY = '';

// Se prueban en orden: si un modelo deja de existir, se usa el siguiente.
const MODELS = ['gemini-3-flash', 'gemini-3-flash-preview', 'gemini-2.5-flash'];

let sdk;
async function load() {
  if (sdk) return sdk;
  const m = await import('../vendor/firebase-ai.js');
  if (APP_CHECK_SITE_KEY) {
    try {
      m.initializeAppCheck(app, { provider: new m.ReCaptchaEnterpriseProvider(APP_CHECK_SITE_KEY), isTokenAutoRefreshEnabled: true });
    } catch (e) { console.warn('App Check', e); }
  }
  const ai = m.getAI(app, { backend: new m.GoogleAIBackend() });
  sdk = { m, ai };
  return sdk;
}

const PROMPT = (text) => `Eres un nutricionista. Estima las calorías y macronutrientes de lo que comió una persona en España durante un día, a partir de su descripción.
Usa raciones típicas de España si no se indica la cantidad. Si algo es ambiguo, elige la opción más habitual.
Responde SOLO con JSON con esta forma exacta:
{"items":[{"name":"texto corto","kcal":0,"p":0,"c":0,"f":0}],"kcal":0,"p":0,"c":0,"f":0,"note":"una frase sobre lo que has supuesto"}
Donde p = proteína (g), c = carbohidratos (g), f = grasa (g), y los totales son la suma de items. Números enteros.

Descripción: """${text.slice(0, 2000)}"""`;

function parse(raw) {
  const txt = raw.trim().replace(/^```(json)?/i, '').replace(/```$/, '').trim();
  const j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
  const n = (x) => Math.max(0, Math.round(Number(x) || 0));
  const items = (j.items || []).map((i) => ({ name: String(i.name || ''), kcal: n(i.kcal), p: n(i.p), c: n(i.c), f: n(i.f) }));
  const tot = items.reduce((a, i) => ({ kcal: a.kcal + i.kcal, p: a.p + i.p, c: a.c + i.c, f: a.f + i.f }), { kcal: 0, p: 0, c: 0, f: 0 });
  return { items, kcal: items.length ? tot.kcal : n(j.kcal), p: items.length ? tot.p : n(j.p), c: items.length ? tot.c : n(j.c), f: items.length ? tot.f : n(j.f), note: String(j.note || '') };
}

export async function estimateDay(text) {
  const { m, ai } = await load();
  let lastErr;
  for (const name of MODELS) {
    try {
      const model = m.getGenerativeModel(ai, { model: name, generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } });
      const res = await model.generateContent(PROMPT(text));
      return { ...parse(res.response.text()), model: name };
    } catch (e) {
      lastErr = e;
      const msg = String(e && (e.message || e));
      if (!/not found|404|not supported|does not exist|unsupported/i.test(msg)) break;
    }
  }
  throw lastErr;
}

export function aiErrorText(e) {
  const msg = String(e && (e.message || e));
  if (/app.?check|attestation|401|403|unauthenticated|permission/i.test(msg)) return 'La IA está bloqueada por App Check en Firebase. Mira las instrucciones de configuración; mientras tanto, puedes poner los macros a mano.';
  if (/quota|429|exhausted|rate/i.test(msg)) return 'Se ha agotado la cuota gratuita de la IA por ahora. Prueba más tarde o pon los macros a mano.';
  if (/network|fetch|offline|Failed to/i.test(msg)) return 'Sin conexión: no se puede usar la IA ahora. Puedes poner los macros a mano.';
  if (/api.*not.*enabled|has not been used|disabled/i.test(msg)) return 'AI Logic no está activado en Firebase (Gemini Developer API).';
  return `La IA no ha respondido (${msg.slice(0, 120)}). Puedes poner los macros a mano.`;
}
