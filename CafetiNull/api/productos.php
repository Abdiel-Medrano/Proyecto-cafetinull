<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/auth.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, max-age=0');

$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
$categoriasPermitidas = ['cafe', 'baguettes', 'frappe', 'pastel'];

if ($method === 'GET') {
    $categoria = isset($_GET['categoria']) ? trim((string)$_GET['categoria']) : '';
    if ($categoria !== '' && !in_array($categoria, $categoriasPermitidas, true)) {
        responder_json(['error' => 'La categoría solicitada no es válida.'], 400);
    }

    require_once __DIR__ . '/../config/db.php';
    try {
        if ($categoria !== '') {
            $consulta = $pdo->prepare(
                'SELECT id, nombre, categoria, descripcion, precio, imagen
                 FROM productos WHERE categoria = :categoria ORDER BY id ASC'
            );
            $consulta->execute([':categoria' => $categoria]);
        } else {
            $consulta = $pdo->query(
                'SELECT id, nombre, categoria, descripcion, precio, imagen
                 FROM productos ORDER BY id ASC'
            );
        }
        responder_json($consulta->fetchAll());
    } catch (PDOException $exception) {
        error_log('CafetiNull productos GET: ' . $exception->getMessage());
        responder_json(['error' => 'No fue posible cargar el menú.'], 500);
    }
}

if ($method === 'POST') {
    exigir_admin_api(true);
    $data = leer_json();

    $id = filter_var($data['id'] ?? null, FILTER_VALIDATE_INT);
    $nombre = trim((string)($data['nombre'] ?? ''));
    $categoria = trim((string)($data['categoria'] ?? ''));
    $descripcion = trim((string)($data['descripcion'] ?? ''));
    $precioRaw = $data['precio'] ?? null;
    $imagen = trim((string)($data['imagen'] ?? ''));

    $longitudNombre = function_exists('mb_strlen') ? mb_strlen($nombre, 'UTF-8') : strlen($nombre);
    $longitudDescripcion = function_exists('mb_strlen') ? mb_strlen($descripcion, 'UTF-8') : strlen($descripcion);
    $precio = filter_var($precioRaw, FILTER_VALIDATE_FLOAT);
    $imagenValida = preg_match('/^img\/[A-Za-z0-9_.-]+\.(?:png|jpe?g|webp)$/i', $imagen) === 1 && !str_contains($imagen, '..');

    if (
        ($id !== false && $id !== null && $id < 1) ||
        $nombre === '' || $longitudNombre > 100 ||
        !in_array($categoria, $categoriasPermitidas, true) ||
        $longitudDescripcion > 2000 ||
        $precio === false || $precio <= 0 || $precio > 999999.99 ||
        !$imagenValida
    ) {
        responder_json(['error' => 'Revisa el nombre, categoría, descripción, precio e imagen del producto.'], 422);
    }

    require_once __DIR__ . '/../config/db.php';
    try {
        if ($id !== false && $id !== null) {
            $consulta = $pdo->prepare(
                'UPDATE productos SET nombre = :nombre, categoria = :categoria,
                 descripcion = :descripcion, precio = :precio, imagen = :imagen WHERE id = :id'
            );
            $consulta->execute([
                ':nombre' => $nombre,
                ':categoria' => $categoria,
                ':descripcion' => $descripcion,
                ':precio' => number_format((float)$precio, 2, '.', ''),
                ':imagen' => $imagen,
                ':id' => $id,
            ]);
            if ($consulta->rowCount() === 0) {
                $verificar = $pdo->prepare('SELECT id FROM productos WHERE id = ?');
                $verificar->execute([$id]);
                if (!$verificar->fetch()) {
                    responder_json(['error' => 'El producto que intentas modificar ya no existe.'], 404);
                }
            }
            responder_json(['mensaje' => 'Producto actualizado correctamente.']);
        }

        $consulta = $pdo->prepare(
            'INSERT INTO productos (nombre, categoria, descripcion, precio, imagen)
             VALUES (:nombre, :categoria, :descripcion, :precio, :imagen)'
        );
        $consulta->execute([
            ':nombre' => $nombre,
            ':categoria' => $categoria,
            ':descripcion' => $descripcion,
            ':precio' => number_format((float)$precio, 2, '.', ''),
            ':imagen' => $imagen,
        ]);
        responder_json(['mensaje' => 'Producto agregado correctamente.', 'id' => (int)$pdo->lastInsertId()], 201);
    } catch (PDOException $exception) {
        error_log('CafetiNull productos POST: ' . $exception->getMessage());
        if ($exception->getCode() === '23000') {
            responder_json(['error' => 'Ya existe un producto con ese nombre.'], 409);
        }
        responder_json(['error' => 'No fue posible guardar el producto.'], 500);
    }
}

if ($method === 'DELETE') {
    exigir_admin_api(true);
    $id = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);
    if ($id === false || $id === null || $id < 1) {
        responder_json(['error' => 'El identificador del producto no es válido.'], 400);
    }

    require_once __DIR__ . '/../config/db.php';
    try {
        $consulta = $pdo->prepare('DELETE FROM productos WHERE id = ?');
        $consulta->execute([$id]);
        if ($consulta->rowCount() === 0) {
            responder_json(['error' => 'El producto ya no existe.'], 404);
        }
        responder_json(['mensaje' => 'Producto eliminado correctamente.']);
    } catch (PDOException $exception) {
        error_log('CafetiNull productos DELETE: ' . $exception->getMessage());
        responder_json(['error' => 'No fue posible eliminar el producto.'], 500);
    }
}

header('Allow: GET, POST, DELETE');
responder_json(['error' => 'Método no permitido.'], 405);
