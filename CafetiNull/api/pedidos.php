<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/auth.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, max-age=0');

$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
$estadosPermitidos = ['pendiente', 'confirmado', 'preparando', 'listo', 'entregado', 'cancelado'];

function longitud_pedido(string $valor): int
{
    if (function_exists('mb_strlen')) return mb_strlen($valor, 'UTF-8');
    preg_match_all('/./us', $valor, $m);
    return count($m[0] ?? []);
}

function validar_origen_pedido(): void
{
    $origin = trim((string)($_SERVER['HTTP_ORIGIN'] ?? ''));
    if ($origin === '') return; // JSON + same-origin fetch; el endpoint no habilita CORS.
    $hostOrigen = parse_url($origin, PHP_URL_HOST);
    $hostActual = (string)($_SERVER['HTTP_HOST'] ?? '');
    if (!is_string($hostOrigen) || strcasecmp($hostOrigen, preg_replace('/:\\d+$/', '', $hostActual)) !== 0) {
        responder_json(['error' => 'No se pudo validar el origen de la solicitud.'], 403);
    }
}

if ($method === 'POST') {
    validar_origen_pedido();
    $tipoContenido = strtolower((string)($_SERVER['CONTENT_TYPE'] ?? ''));
    if (!str_contains($tipoContenido, 'application/json')) {
        responder_json(['error' => 'El formato de la solicitud no es válido.'], 415);
    }
    $data = leer_json();
    if (trim((string)($data['website'] ?? '')) !== '') {
        responder_json(['error' => 'No fue posible procesar el pedido.'], 400);
    }

    $nombre = trim((string)($data['nombre'] ?? ''));
    $telefono = trim((string)($data['telefono'] ?? ''));
    $correo = strtolower(trim((string)($data['correo'] ?? '')));
    $tipoEntrega = trim((string)($data['tipo_entrega'] ?? ''));
    $direccion = trim((string)($data['direccion_entrega'] ?? ''));
    $notas = trim((string)($data['notas'] ?? ''));
    $items = $data['items'] ?? null;

    if ($nombre === '' || longitud_pedido($nombre) > 120 ||
        $telefono === '' || longitud_pedido($telefono) > 20 || !preg_match('/^[0-9+().\\s-]{7,20}$/', $telefono) ||
        !filter_var($correo, FILTER_VALIDATE_EMAIL) || longitud_pedido($correo) > 120 ||
        !in_array($tipoEntrega, ['recoger', 'domicilio'], true) ||
        longitud_pedido($direccion) > 255 || longitud_pedido($notas) > 500 ||
        ($tipoEntrega === 'domicilio' && $direccion === '') ||
        !is_array($items) || count($items) < 1 || count($items) > 20) {
        responder_json(['error' => 'Revisa tus datos, la modalidad de entrega y los productos del pedido.'], 422);
    }

    $cantidades = [];
    foreach ($items as $item) {
        if (!is_array($item)) responder_json(['error' => 'Hay un producto inválido en el carrito.'], 422);
        $productoId = filter_var($item['producto_id'] ?? null, FILTER_VALIDATE_INT);
        $cantidad = filter_var($item['cantidad'] ?? null, FILTER_VALIDATE_INT);
        if ($productoId === false || $productoId === null || $productoId < 1 ||
            $cantidad === false || $cantidad === null || $cantidad < 1 || $cantidad > 30) {
            responder_json(['error' => 'Revisa las cantidades de los productos.'], 422);
        }
        $cantidades[$productoId] = ($cantidades[$productoId] ?? 0) + $cantidad;
        if ($cantidades[$productoId] > 30) responder_json(['error' => 'La cantidad máxima por producto es 30.'], 422);
    }

    require_once __DIR__ . '/../config/db.php';
    try {
        $pdo->beginTransaction();

        // Consultar precios actuales en MySQL: nunca confiar en precios del navegador.
        $ids = array_keys($cantidades);
        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $consultaProductos = $pdo->prepare(
            "SELECT id, nombre, precio FROM productos WHERE id IN ($placeholders) ORDER BY id ASC"
        );
        $consultaProductos->execute($ids);
        $productosDb = $consultaProductos->fetchAll();
        if (count($productosDb) !== count($ids)) {
            $pdo->rollBack();
            responder_json(['error' => 'Uno o más productos ya no están disponibles. Actualiza el menú e inténtalo de nuevo.'], 409);
        }

        // Asociar el pedido con un cliente existente por correo; si no existe, registrarlo.
        $consultaCliente = $pdo->prepare('SELECT id FROM clientes WHERE correo = ? LIMIT 1');
        $consultaCliente->execute([$correo]);
        $cliente = $consultaCliente->fetch();
        if ($cliente) {
            $clienteId = (int)$cliente['id'];
            $actualizarCliente = $pdo->prepare(
                "UPDATE clientes SET nombre = ?, telefono = ?, direccion = COALESCE(NULLIF(?, ''), direccion) WHERE id = ?"
            );
            $actualizarCliente->execute([$nombre, $telefono, $direccion, $clienteId]);
        } else {
            $insertarCliente = $pdo->prepare(
                'INSERT INTO clientes (nombre, telefono, correo, direccion) VALUES (?, ?, ?, ?)'
            );
            $insertarCliente->execute([$nombre, $telefono, $correo, $direccion !== '' ? $direccion : null]);
            $clienteId = (int)$pdo->lastInsertId();
        }

        $total = 0.0;
        $lineas = [];
        foreach ($productosDb as $producto) {
            $id = (int)$producto['id'];
            $cantidad = $cantidades[$id];
            $precio = (float)$producto['precio'];
            $subtotal = round($precio * $cantidad, 2);
            $total = round($total + $subtotal, 2);
            $lineas[] = [
                'producto_id' => $id,
                'nombre' => (string)$producto['nombre'],
                'cantidad' => $cantidad,
                'precio' => number_format($precio, 2, '.', ''),
                'subtotal' => number_format($subtotal, 2, '.', ''),
            ];
        }

        $insertarPedido = $pdo->prepare(
            'INSERT INTO pedidos (cliente_id, tipo_entrega, direccion_entrega, notas, total)
             VALUES (?, ?, ?, ?, ?)'
        );
        $insertarPedido->execute([
            $clienteId,
            $tipoEntrega,
            $tipoEntrega === 'domicilio' ? $direccion : null,
            $notas !== '' ? $notas : null,
            number_format($total, 2, '.', ''),
        ]);
        $pedidoId = (int)$pdo->lastInsertId();

        $insertarDetalle = $pdo->prepare(
            'INSERT INTO detalle_pedido (pedido_id, producto_id, nombre_producto, cantidad, precio_unitario, subtotal)
             VALUES (?, ?, ?, ?, ?, ?)'
        );
        foreach ($lineas as $linea) {
            $insertarDetalle->execute([
                $pedidoId, $linea['producto_id'], $linea['nombre'], $linea['cantidad'],
                $linea['precio'], $linea['subtotal'],
            ]);
        }

        $pdo->commit();
        responder_json([
            'mensaje' => '¡Tu pedido fue registrado correctamente! No se realizó ningún cobro.',
            'pedido_id' => $pedidoId,
            'total' => number_format($total, 2, '.', ''),
            'estado' => 'pendiente',
            'tipo_entrega' => $tipoEntrega,
        ], 201);
    } catch (PDOException $exception) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        error_log('CafetiNull pedidos POST: ' . $exception->getMessage());
        responder_json(['error' => 'No fue posible registrar el pedido. Inténtalo nuevamente.'], 500);
    }
}

if ($method === 'GET') {
    exigir_admin_api(false);
    require_once __DIR__ . '/../config/db.php';
    try {
        $consulta = $pdo->query(
            'SELECT p.id, p.tipo_entrega, p.direccion_entrega, p.notas, p.total, p.estado,
                    p.fecha_pedido, c.nombre AS cliente_nombre, c.telefono, c.correo
             FROM pedidos p INNER JOIN clientes c ON c.id = p.cliente_id
             ORDER BY p.fecha_pedido DESC, p.id DESC'
        );
        $pedidos = $consulta->fetchAll();
        if ($pedidos) {
            $idsPedidos = array_map(static fn($p) => (int)$p['id'], $pedidos);
            $placeholders = implode(',', array_fill(0, count($idsPedidos), '?'));
            $detalles = $pdo->prepare(
                "SELECT pedido_id, nombre_producto, cantidad, precio_unitario, subtotal
                 FROM detalle_pedido WHERE pedido_id IN ($placeholders) ORDER BY id ASC"
            );
            $detalles->execute($idsPedidos);
            $porPedido = [];
            foreach ($detalles->fetchAll() as $detalle) {
                $porPedido[(int)$detalle['pedido_id']][] = $detalle;
            }
            foreach ($pedidos as &$pedido) {
                $pedido['detalles'] = $porPedido[(int)$pedido['id']] ?? [];
            }
            unset($pedido);
        }
        responder_json($pedidos);
    } catch (PDOException $exception) {
        error_log('CafetiNull pedidos GET: ' . $exception->getMessage());
        responder_json(['error' => 'No fue posible cargar los pedidos.'], 500);
    }
}

if ($method === 'PATCH') {
    exigir_admin_api(true);
    $data = leer_json();
    $id = filter_var($data['id'] ?? null, FILTER_VALIDATE_INT);
    $estado = trim((string)($data['estado'] ?? ''));
    if ($id === false || $id === null || $id < 1 || !in_array($estado, $estadosPermitidos, true)) {
        responder_json(['error' => 'El pedido o el estado indicado no son válidos.'], 422);
    }
    require_once __DIR__ . '/../config/db.php';
    try {
        $actualizar = $pdo->prepare('UPDATE pedidos SET estado = ? WHERE id = ?');
        $actualizar->execute([$estado, $id]);
        if ($actualizar->rowCount() === 0) {
            $verificar = $pdo->prepare('SELECT id FROM pedidos WHERE id = ?');
            $verificar->execute([$id]);
            if (!$verificar->fetch()) responder_json(['error' => 'El pedido no existe.'], 404);
        }
        responder_json(['mensaje' => 'Estado del pedido actualizado correctamente.']);
    } catch (PDOException $exception) {
        error_log('CafetiNull pedidos PATCH: ' . $exception->getMessage());
        responder_json(['error' => 'No fue posible actualizar el pedido.'], 500);
    }
}

header('Allow: GET, POST, PATCH');
responder_json(['error' => 'Método no permitido.'], 405);
