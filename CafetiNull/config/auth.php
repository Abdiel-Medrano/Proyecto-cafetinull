<?php
declare(strict_types=1);

function iniciar_sesion_cafetinull(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }

    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');

    $https = isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== '' && strtolower((string)$_SERVER['HTTPS']) !== 'off';
    session_name('cafetinull_admin');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => $https,
        'httponly' => true,
        'samesite' => 'Strict',
    ]);
    session_start();
}

function crear_token_csrf(): string
{
    iniciar_sesion_cafetinull();
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return (string)$_SESSION['csrf_token'];
}

function responder_json(array $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, max-age=0');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function leer_json(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || strlen($raw) > 20000) {
        responder_json(['error' => 'La solicitud no es válida.'], 400);
    }

    $data = json_decode($raw, true);
    if (!is_array($data)) {
        responder_json(['error' => 'La solicitud contiene datos inválidos.'], 400);
    }
    return $data;
}

function exigir_admin_api(bool $validarCsrf = false): void
{
    iniciar_sesion_cafetinull();
    if (empty($_SESSION['admin_autenticado'])) {
        responder_json(['error' => 'Debes iniciar sesión como administrador.'], 401);
    }

    if ($validarCsrf) {
        $token = (string)($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
        $esperado = (string)($_SESSION['csrf_token'] ?? '');
        if ($token === '' || $esperado === '' || !hash_equals($esperado, $token)) {
            responder_json(['error' => 'La solicitud no superó la validación de seguridad. Recarga el panel e inténtalo de nuevo.'], 403);
        }
    }
}
