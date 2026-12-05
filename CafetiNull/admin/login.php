<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/auth.php';
iniciar_sesion_cafetinull();

if (!empty($_SESSION['admin_autenticado'])) {
    header('Location: panel.php');
    exit;
}

$configFile = __DIR__ . '/../config/secrets.php';
$config = is_file($configFile) ? require $configFile : [];
$adminConfig = is_array($config) ? ($config['admin'] ?? []) : [];
$error = '';
$csrf = crear_token_csrf();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $token = (string)($_POST['csrf_token'] ?? '');
    if ($token === '' || !hash_equals($csrf, $token)) {
        $error = 'La sesión del formulario expiró. Recarga la página e inténtalo nuevamente.';
    } else {
        $usuario = trim((string)($_POST['usuario'] ?? ''));
        $password = (string)($_POST['password'] ?? '');
        $usuarioConfigurado = (string)($adminConfig['username'] ?? '');
        $hash = (string)($adminConfig['password_hash'] ?? '');
        $usuarioCorrecto = $usuarioConfigurado !== '' && hash_equals($usuarioConfigurado, $usuario);
        $passwordCorrecta = $hash !== '' && password_verify($password, $hash);

        if ($usuarioCorrecto && $passwordCorrecta) {
            session_regenerate_id(true);
            $_SESSION['admin_autenticado'] = true;
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
            $_SESSION['admin_login_at'] = time();
            header('Location: panel.php');
            exit;
        }
        $error = 'Usuario o contraseña incorrectos.';
    }
} elseif (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    http_response_code(405);
    header('Allow: GET, POST');
    exit('Método no permitido.');
}
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="theme-color" content="#873311">
    <title>Acceso de administración - CafetiNull</title>
    <link rel="stylesheet" href="../css/sistema.css">
    <link rel="stylesheet" href="../css/pedidos.css">
</head>
<body>
    <header class="encabezado">
        <a class="marca" href="../menu.html" aria-label="CafetiNull, ir al menú">
            <img src="../img/cafetinull.png" alt="Logo de CafetiNull">
            <span class="marca-texto"><strong>CafetiNull</strong><small>Administración</small></span>
        </a>
        <button class="menu-toggle" type="button" aria-label="Abrir menú de navegación" aria-controls="nav-principal" aria-expanded="false">
            <span class="menu-toggle-icon" aria-hidden="true">☰</span>
        </button>
        <nav id="nav-principal" class="nav-principal" aria-label="Navegación principal">
            <a href="../menu.html">Ver menú</a>
            <a href="../registro.html" class="btn-nav-naranja">Registro</a>
        </nav>
    </header>

    <main class="contenedor contenedor-login">
        <section class="tarjeta tarjeta-registro">
            <p class="eyebrow">ÁREA RESTRINGIDA</p>
            <h1>Acceso administrador</h1>
            <p class="texto-intro">Inicia sesión para administrar productos, clientes y pedidos de CafetiNull.</p>
            <form method="post" class="form-vertical" autocomplete="on">
                <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrf, ENT_QUOTES, 'UTF-8') ?>">
                <div class="campo">
                    <label for="usuario">Usuario</label>
                    <input type="text" id="usuario" name="usuario" autocomplete="username" maxlength="80" required>
                </div>
                <div class="campo">
                    <label for="password">Contraseña</label>
                    <input type="password" id="password" name="password" autocomplete="current-password" required>
                </div>
                <button type="submit" class="btn-naranja btn-registro">Entrar al panel</button>
            </form>
            <?php if ($error !== ''): ?>
                <p class="mensaje-formulario mensaje-error" role="alert"><?= htmlspecialchars($error, ENT_QUOTES, 'UTF-8') ?></p>
            <?php endif; ?>
        </section>
    </main>
    <script src="../js/responsive.js" defer></script>
</body>
</html>
