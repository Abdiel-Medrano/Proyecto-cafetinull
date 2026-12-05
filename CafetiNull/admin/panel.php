<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/auth.php';
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Expires: 0');
iniciar_sesion_cafetinull();
if (empty($_SESSION['admin_autenticado'])) {
    header('Location: login.php');
    exit;
}
$csrf = crear_token_csrf();
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="<?= htmlspecialchars($csrf, ENT_QUOTES, 'UTF-8') ?>">
    <meta name="theme-color" content="#873311">
    <title>Panel de administración - CafetiNull</title>
    <link rel="stylesheet" href="../css/sistema.css">
    <link rel="stylesheet" href="../css/pedidos.css">
</head>
<body>
    <header class="encabezado">
        <a class="marca" href="../menu.html" aria-label="CafetiNull, ir al menú">
            <img src="../img/cafetinull.png" alt="Logo de CafetiNull">
            <span class="marca-texto"><strong>CafetiNull</strong><small>Panel de administración</small></span>
        </a>
        <button class="menu-toggle" type="button" aria-label="Abrir menú de navegación" aria-controls="nav-principal" aria-expanded="false">
            <span class="menu-toggle-icon" aria-hidden="true">☰</span>
        </button>
        <nav id="nav-principal" class="nav-principal" aria-label="Navegación principal">
            <a href="../menu.html">Ver menú</a>
            <a href="../registro.html">Registro</a>
            <form method="post" action="logout.php" class="logout-form">
                <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrf, ENT_QUOTES, 'UTF-8') ?>">
                <button type="submit" class="btn-nav-naranja">Cerrar sesión</button>
            </form>
        </nav>
    </header>

    <main class="contenedor panel-admin">
        <section class="panel-bienvenida">
            <div>
                <p class="eyebrow">GESTIÓN DEL NEGOCIO</p>
                <h1>Panel de administración</h1>
                <p>Administra los productos que aparecen en el menú y los clientes registrados en CafetiNull.</p>
            </div>
            <div class="panel-resumen">
                <div class="resumen-item"><strong id="total-productos">—</strong><span>Productos</span></div>
                <div class="resumen-item"><strong id="total-clientes">—</strong><span>Clientes</span></div>
                <div class="resumen-item"><strong id="total-pedidos">—</strong><span>Pedidos</span></div>
            </div>
        </section>

        <section class="tarjeta panel-seccion" aria-labelledby="titulo-productos-admin">
            <div class="panel-titulo-seccion">
                <div><p class="eyebrow">MENÚ</p><h2 id="titulo-productos-admin">Administrar productos</h2></div>
                <p class="texto-secundario">Agrega, modifica o elimina los productos que ven los visitantes.</p>
            </div>
            <form id="form-producto" class="form-admin-grid">
                <input type="hidden" id="prod-id">
                <div class="campo"><label for="prod-nombre">Nombre</label><input type="text" id="prod-nombre" maxlength="100" required></div>
                <div class="campo"><label for="prod-categoria">Categoría</label>
                    <select id="prod-categoria" required>
                        <option value="cafe">Café</option><option value="baguettes">Baguettes</option>
                        <option value="frappe">Frappé</option><option value="pastel">Pastel</option>
                    </select>
                </div>
                <div class="campo campo-ancho"><label for="prod-desc">Descripción</label><textarea id="prod-desc" rows="3" maxlength="2000" required></textarea></div>
                <div class="campo"><label for="prod-precio">Precio (MXN)</label><input type="number" id="prod-precio" min="0.01" max="999999.99" step="0.01" required></div>
                <div class="campo"><label for="prod-imagen">Imagen</label>
                    <select id="prod-imagen" required>
                        <option value="img/cafe2.jpg">Café caliente</option>
                        <option value="img/bauguette.jpg">Baguette</option>
                        <option value="img/frappe.jpg">Frappé</option>
                        <option value="img/pastel.jpg">Pastel</option>
                        <option value="img/cafe.png">Imagen alternativa de café</option>
                    </select>
                </div>
                <div class="grupo-botones campo-ancho">
                    <button type="submit" id="btn-guardar-prod" class="btn-naranja">Guardar producto</button>
                    <button type="button" id="btn-cancelar-prod" class="btn-gris">Limpiar</button>
                </div>
            </form>
            <p id="estado-productos" class="mensaje-formulario" role="status" aria-live="polite"></p>
            <div class="tabla-responsive" role="region" aria-label="Lista de productos" tabindex="0">
                <table>
                    <thead><tr><th>ID</th><th>Producto</th><th>Categoría</th><th>Descripción</th><th>Precio</th><th>Acciones</th></tr></thead>
                    <tbody id="tabla-productos"><tr><td colspan="6">Cargando productos…</td></tr></tbody>
                </table>
            </div>
        </section>

        <section class="tarjeta panel-seccion" aria-labelledby="titulo-clientes-admin">
            <div class="panel-titulo-seccion">
                <div><p class="eyebrow">REGISTROS</p><h2 id="titulo-clientes-admin">Administrar clientes</h2></div>
                <p class="texto-secundario">Consulta, corrige o elimina registros de clientes.</p>
            </div>
            <form id="form-cliente" class="form-admin-grid">
                <input type="hidden" id="cli-id">
                <div class="campo"><label for="cli-nombre">Nombre completo</label><input type="text" id="cli-nombre" maxlength="120" required></div>
                <div class="campo"><label for="cli-telefono">Teléfono</label><input type="tel" id="cli-telefono" maxlength="20" required></div>
                <div class="campo"><label for="cli-correo">Correo electrónico</label><input type="email" id="cli-correo" maxlength="120" required></div>
                <div class="campo"><label for="cli-direccion">Dirección (opcional)</label><input type="text" id="cli-direccion" maxlength="255"></div>
                <div class="grupo-botones campo-ancho">
                    <button type="submit" id="btn-guardar-cli" class="btn-naranja">Guardar cliente</button>
                    <button type="button" id="btn-cancelar-cli" class="btn-gris">Limpiar</button>
                </div>
            </form>
            <p id="estado-clientes" class="mensaje-formulario" role="status" aria-live="polite"></p>
            <div class="tabla-responsive" role="region" aria-label="Lista de clientes registrados" tabindex="0">
                <table>
                    <thead><tr><th>ID</th><th>Nombre</th><th>Teléfono</th><th>Correo</th><th>Dirección</th><th>Registro</th><th>Acciones</th></tr></thead>
                    <tbody id="tabla-clientes"><tr><td colspan="7">Cargando clientes…</td></tr></tbody>
                </table>
            </div>
            <p class="nota-privacidad">Los datos de esta sección son privados. Cierra sesión al terminar de administrar los registros.</p>
        </section>

        <section class="tarjeta panel-seccion" aria-labelledby="titulo-pedidos-admin">
            <div class="panel-titulo-seccion">
                <div><p class="eyebrow">VENTAS</p><h2 id="titulo-pedidos-admin">Administrar pedidos</h2></div>
                <p class="texto-secundario">Consulta pedidos, revisa los artículos y actualiza su estado. No se procesan pagos en línea.</p>
            </div>
            <p id="estado-pedidos" class="mensaje-formulario" role="status" aria-live="polite"></p>
            <div class="tabla-responsive" role="region" aria-label="Lista de pedidos" tabindex="0">
                <table class="tabla-pedidos">
                    <thead><tr><th>Pedido</th><th>Cliente</th><th>Entrega</th><th>Productos</th><th>Total</th><th>Fecha</th><th>Estado</th><th>Actualizar</th></tr></thead>
                    <tbody id="tabla-pedidos"><tr><td colspan="8">Cargando pedidos…</td></tr></tbody>
                </table>
            </div>
        </section>
    </main>

    <footer class="pie-pagina"><p>&copy; <span id="anio-actual"></span> CafetiNull · Administración</p></footer>
    <script src="../js/responsive.js" defer></script>
    <script src="../js/admin.js?v=orders-1" defer></script>
</body>
</html>
