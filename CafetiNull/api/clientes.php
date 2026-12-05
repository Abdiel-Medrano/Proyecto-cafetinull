<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/auth.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, max-age=0');

function longitud_cliente(string $texto): int
{
    if (function_exists('mb_strlen')) {
        return mb_strlen($texto, 'UTF-8');
    }
    preg_match_all('/./us', $texto, $coincidencias);
    return count($coincidencias[0] ?? []);
}

function validar_cliente(array $data): array
{
    $nombre = trim((string)($data['nombre'] ?? ''));
    $telefono = trim((string)($data['telefono'] ?? ''));
    $correo = strtolower(trim((string)($data['correo'] ?? '')));
    $direccion = trim((string)($data['direccion'] ?? ''));

    if (
        $nombre === '' || longitud_cliente($nombre) > 120 ||
        $telefono === '' || longitud_cliente($telefono) > 20 ||
        !preg_match('/^[0-9+().\s-]{7,20}$/', $telefono) ||
        !filter_var($correo, FILTER_VALIDATE_EMAIL) || longitud_cliente($correo) > 120 ||
        longitud_cliente($direccion) > 255
    ) {
        responder_json(['error' => 'Revisa el nombre, teléfono, correo y dirección.'], 422);
    }

    return [$nombre, $telefono, $correo, $direccion];
}

$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));

if ($method === 'GET') {
    exigir_admin_api(false);
    require_once __DIR__ . '/../config/db.php';
    try {
        $consulta = $pdo->query(
            'SELECT id, nombre, telefono, correo, direccion, fecha_registro
             FROM clientes ORDER BY fecha_registro DESC, id DESC'
        );
        responder_json($consulta->fetchAll());
    } catch (PDOException $exception) {
        error_log('CafetiNull clientes GET: ' . $exception->getMessage());
        responder_json(['error' => 'No fue posible cargar los clientes.'], 500);
    }
}

if ($method === 'POST') {
    iniciar_sesion_cafetinull();
    $body = leer_json();

    // El registro público y las operaciones del panel comparten este endpoint.
    // Solo tratamos la solicitud como administrativa cuando el JS del panel
    // envía explícitamente X-Admin-Action: 1. Así, un visitante que tenga
    // abierta una sesión administrativa también puede usar registro.html.
    $esAccionAdministrativa = (string)($_SERVER['HTTP_X_ADMIN_ACTION'] ?? '') === '1';
    $id = filter_var($body['id'] ?? null, FILTER_VALIDATE_INT);

    if ($esAccionAdministrativa) {
        exigir_admin_api(true);
        if ($id !== false && $id !== null && $id < 1) {
            responder_json(['error' => 'El identificador del cliente no es válido.'], 400);
        }
        [$nombre, $telefono, $correo, $direccion] = validar_cliente($body);
        require_once __DIR__ . '/../config/db.php';

        try {
            if ($id !== false && $id !== null) {
                $consulta = $pdo->prepare(
                    'UPDATE clientes SET nombre = :nombre, telefono = :telefono,
                     correo = :correo, direccion = :direccion WHERE id = :id'
                );
                $consulta->execute([
                    ':nombre' => $nombre,
                    ':telefono' => $telefono,
                    ':correo' => $correo,
                    ':direccion' => $direccion !== '' ? $direccion : null,
                    ':id' => $id,
                ]);
                if ($consulta->rowCount() === 0) {
                    $verificar = $pdo->prepare('SELECT id FROM clientes WHERE id = ?');
                    $verificar->execute([$id]);
                    if (!$verificar->fetch()) {
                        responder_json(['error' => 'El cliente que intentas modificar ya no existe.'], 404);
                    }
                }
                responder_json(['mensaje' => 'Cliente actualizado correctamente.']);
            }

            $consulta = $pdo->prepare(
                'INSERT INTO clientes (nombre, telefono, correo, direccion)
                 VALUES (:nombre, :telefono, :correo, :direccion)'
            );
            $consulta->execute([
                ':nombre' => $nombre,
                ':telefono' => $telefono,
                ':correo' => $correo,
                ':direccion' => $direccion !== '' ? $direccion : null,
            ]);
            responder_json(['mensaje' => 'Cliente agregado correctamente.', 'id' => (int)$pdo->lastInsertId()], 201);
        } catch (PDOException $exception) {
            error_log('CafetiNull clientes admin POST: ' . $exception->getMessage());
            if ($exception->getCode() === '23000') {
                responder_json(['error' => 'Ese correo electrónico ya está registrado.'], 409);
            }
            responder_json(['error' => 'No fue posible guardar el cliente.'], 500);
        }
    }

    // La ruta pública solo permite registrar clientes nuevos, nunca modificar registros existentes.
    if (array_key_exists('id', $body)) {
        responder_json(['error' => 'Debes iniciar sesión como administrador para modificar clientes.'], 401);
    }
    if (trim((string)($body['website'] ?? '')) !== '') {
        responder_json(['error' => 'No fue posible procesar el registro.'], 400);
    }

    [$nombre, $telefono, $correo, $direccion] = validar_cliente($body);
    require_once __DIR__ . '/../config/db.php';
    try {
        $consulta = $pdo->prepare(
            'INSERT INTO clientes (nombre, telefono, correo, direccion)
             VALUES (:nombre, :telefono, :correo, :direccion)'
        );
        $consulta->execute([
            ':nombre' => $nombre,
            ':telefono' => $telefono,
            ':correo' => $correo,
            ':direccion' => $direccion !== '' ? $direccion : null,
        ]);
        responder_json([
            'mensaje' => '¡Registro completado correctamente! Gracias por formar parte de CafetiNull.',
            'id' => (int)$pdo->lastInsertId(),
        ], 201);
    } catch (PDOException $exception) {
        error_log('CafetiNull clientes public POST: ' . $exception->getMessage());
        if ($exception->getCode() === '23000') {
            responder_json(['error' => 'Ese correo electrónico ya está registrado.'], 409);
        }
        responder_json(['error' => 'No fue posible guardar el registro. Inténtalo más tarde.'], 500);
    }
}

if ($method === 'DELETE') {
    exigir_admin_api(true);
    $id = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);
    if ($id === false || $id === null || $id < 1) {
        responder_json(['error' => 'El identificador del cliente no es válido.'], 400);
    }

    require_once __DIR__ . '/../config/db.php';
    try {
        $consulta = $pdo->prepare('DELETE FROM clientes WHERE id = ?');
        $consulta->execute([$id]);
        if ($consulta->rowCount() === 0) {
            responder_json(['error' => 'El cliente ya no existe.'], 404);
        }
        responder_json(['mensaje' => 'Cliente eliminado correctamente.']);
    } catch (PDOException $exception) {
        error_log('CafetiNull clientes DELETE: ' . $exception->getMessage());
        if ($exception->getCode() === '23000') {
            responder_json(['error' => 'No se puede eliminar este cliente porque tiene pedidos asociados. Conservamos el historial de ventas.'], 409);
        }
        responder_json(['error' => 'No fue posible eliminar el cliente.'], 500);
    }
}

header('Allow: GET, POST, DELETE');
responder_json(['error' => 'Método no permitido.'], 405);
