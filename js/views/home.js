// Pantalla Casa: inventario (fase 3) y Cesta (fase 4).
export function renderHome(root) {
  root.innerHTML = `
    <header class="topbar"><h1>Casa</h1></header>
    <section class="card">
      <h2>Próximamente</h2>
      <p class="muted">Aquí estarán la nevera, el congelador y la despensa con sus cantidades y caducidades, y la Cesta de la compra.</p>
      <p class="muted small">Los ingredientes que registras ya se guardan con sus gramos, así que el inventario podrá descontarlos en cuanto esté listo.</p>
    </section>`;
}
