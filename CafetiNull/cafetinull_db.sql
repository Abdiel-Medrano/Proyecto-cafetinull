-- CafetiNull: base de datos para menú y registro de clientes.
-- Ejecuta este archivo dentro de una base de datos vacía seleccionada en phpMyAdmin.
-- Incluye solamente las tablas productos y clientes. No crea tabla de pedidos.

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
