<?php
declare(strict_types=1);

$secretsFile = __DIR__ . '/secrets.php';
if (!is_file($secretsFile)) {
    error_log('CafetiNull: falta config/secrets.php. Copia secrets.example.php y completa los datos.');
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'La conexión con la base de datos no está configurada.']);
    exit;
}

$config = require $secretsFile;
$dbConfig = $config['db'] ?? [];

$host = (string)($dbConfig['host'] ?? '');
$db = (string)($dbConfig['name'] ?? '');
$user = (string)($dbConfig['user'] ?? '');
$pass = (string)($dbConfig['password'] ?? '');
$charset = (string)($dbConfig['charset'] ?? 'utf8mb4');

if ($host === '' || $db === '' || $user === '') {
    error_log('CafetiNull: la configuración de MySQL está incompleta.');
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'La conexión con la base de datos no está configurada correctamente.']);
    exit;
}

$dsn = "mysql:host={$host};dbname={$db};charset={$charset}";
$options = [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
];

try {
    $pdo = new PDO($dsn, $user, $pass, $options);
} catch (PDOException $exception) {
    error_log('CafetiNull DB connection error: ' . $exception->getMessage());
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'No se pudo conectar con la base de datos.']);
    exit;
}
