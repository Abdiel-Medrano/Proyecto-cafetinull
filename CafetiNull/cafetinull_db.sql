-- CafetiNull: instalación nueva.
-- Ejecuta dentro de una base de datos vacía seleccionada en phpMyAdmin.
-- No incluye cobros ni pasarela de pago: solamente registra pedidos.

CREATE TABLE IF NOT EXISTS productos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    categoria ENUM('cafe', 'baguettes', 'frappe', 'pastel') NOT NULL,
    descripcion TEXT NOT NULL,
    precio DECIMAL(10, 2) NOT NULL,
    imagen VARCHAR(255) NOT NULL DEFAULT 'img/cafe.png',
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_productos_nombre (nombre),
    KEY idx_productos_categoria (categoria)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS clientes (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL,
    telefono VARCHAR(20) NOT NULL,
    correo VARCHAR(120) NOT NULL,
    direccion VARCHAR(255) NULL,
    fecha_registro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_clientes_correo (correo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pedidos (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    cliente_id INT UNSIGNED NOT NULL,
    tipo_entrega ENUM('recoger', 'domicilio') NOT NULL,
    direccion_entrega VARCHAR(255) NULL,
    notas VARCHAR(500) NULL,
    total DECIMAL(10, 2) NOT NULL,
    estado ENUM('pendiente', 'confirmado', 'preparando', 'listo', 'entregado', 'cancelado') NOT NULL DEFAULT 'pendiente',
    fecha_pedido TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_pedidos_cliente (cliente_id),
    KEY idx_pedidos_estado_fecha (estado, fecha_pedido),
    CONSTRAINT fk_pedidos_clientes FOREIGN KEY (cliente_id)
        REFERENCES clientes(id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS detalle_pedido (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    pedido_id BIGINT UNSIGNED NOT NULL,
    producto_id INT UNSIGNED NULL,
    nombre_producto VARCHAR(100) NOT NULL,
    cantidad INT UNSIGNED NOT NULL,
    precio_unitario DECIMAL(10, 2) NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    KEY idx_detalle_pedido (pedido_id),
    KEY idx_detalle_producto (producto_id),
    CONSTRAINT fk_detalle_pedidos FOREIGN KEY (pedido_id)
        REFERENCES pedidos(id) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_detalle_productos FOREIGN KEY (producto_id)
        REFERENCES productos(id) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Los cuatro productos vigentes. El café frío fue sustituido por el frappé.
INSERT INTO productos (nombre, categoria, descripcion, precio, imagen)
SELECT 'Café caliente', 'cafe', 'Delicioso café calientito.', 35.00, 'img/cafe2.jpg'
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE nombre = 'Café caliente');

INSERT INTO productos (nombre, categoria, descripcion, precio, imagen)
SELECT 'Baguette', 'baguettes', 'Pan con jamón, queso y vegetales frescos.', 65.00, 'img/bauguette.jpg'
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE nombre = 'Baguette');

INSERT INTO productos (nombre, categoria, descripcion, precio, imagen)
SELECT 'Frappe', 'frappe', 'Mezcla helada de cafecito, lechita y crema batida.', 55.00, 'img/frappe.jpg'
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE nombre = 'Frappe');

INSERT INTO productos (nombre, categoria, descripcion, precio, imagen)
SELECT 'Rebanada de pastelito', 'pastel', 'Queque delicioso con decoración a la vanguardia.', 48.00, 'img/pastel.jpg'
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE nombre = 'Rebanada de pastelito');
