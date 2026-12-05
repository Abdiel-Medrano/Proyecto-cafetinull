<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/auth.php';
iniciar_sesion_cafetinull();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    http_response_code(405);
    header('Allow: POST');
    exit('Método no permitido.');
}

$token = (string)($_POST['csrf_token'] ?? '');
$expected = (string)($_SESSION['csrf_token'] ?? '');
if ($token === '' || $expected === '' || !hash_equals($expected, $token)) {
    http_response_code(403);
    exit('Solicitud no válida. Recarga el panel e inténtalo de nuevo.');
}

$_SESSION = [];
if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'] ?? '', $params['secure'], $params['httponly']);
}
session_destroy();
header('Location: login.php');
exit;
