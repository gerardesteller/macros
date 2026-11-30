# Macros

App web personal para seguir calorías y macros, instalable en el iPhone.

Fase actual: **0 y 1** (inicio de sesión, objetivos, escáner, diario, mains, sides y recetas).

## Publicar en GitHub Pages

1. Sube todo el contenido de esta carpeta a la raíz del repositorio `macros`.
2. En GitHub: *Settings → Pages → Build and deployment → Source: Deploy from a branch*, rama `main`, carpeta `/ (root)` → *Save*.
3. En un par de minutos estará en `https://gerardesteller.github.io/macros/`.

## Configuración de Firebase (una sola vez)

- **Reglas de Firestore:** copia el contenido de `firestore.rules` en *Firestore Database → Reglas* y pulsa *Publicar*.
- **Dominio autorizado:** *Authentication → Configuración → Dominios autorizados* → añade `gerardesteller.github.io`.
- **Email y contraseña:** *Authentication → Método de inicio de sesión* → activa *Correo electrónico/contraseña*. Sirve de alternativa si el acceso con Google falla dentro de la app instalada.

## Instalar en el iPhone

Abre la dirección en Safari → botón Compartir → *Añadir a pantalla de inicio*.

## Actualizaciones

Al publicar cambios, sube `VERSION` en `sw.js`. La app se actualiza al reabrirla.

## Estructura

- `js/calc.js`: objetivos (Mifflin-St Jeor) y cálculo de macros.
- `js/store.js`: datos en Firestore (`users/{uid}/...`) con caché sin conexión.
- `js/off.js`: Open Food Facts. `js/scanner.js`: lector de códigos (ZXing).
- `js/views/`: pantallas.
- `vendor/`: Firebase 13.4.0 y ZXing 0.23.0 empaquetados localmente.
