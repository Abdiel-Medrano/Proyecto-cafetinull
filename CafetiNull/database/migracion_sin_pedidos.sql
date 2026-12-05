-- MIGRACIÓN OPCIONAL para una base existente de la versión anterior de CafetiNull.
-- PASO OBLIGATORIO: exporta un respaldo completo desde phpMyAdmin antes de ejecutar.
-- Esta migración elimina TODOS los pedidos históricos y el producto Café frío.
-- La tabla clientes y sus registros no se eliminan.
-- Ejecútala solo si confirmas que ya no necesitas la información de pedidos.

-- Revisión previa: consulta cuántos pedidos se perderán.
SELECT COUNT(*) AS pedidos_que_se_eliminaran FROM pedidos;

-- Al eliminar la tabla pedidos, también desaparecen sus relaciones foráneas.
DROP TABLE IF EXISTS pedidos;

-- Quita el café frío en las variantes de escritura más comunes.
DELETE FROM productos
WHERE nombre IN ('Café frio', 'Cafe frio', 'Café frío', 'Cafe frío');

-- Revisión final: deben mostrarse los cuatro productos vigentes.
SELECT id, nombre, categoria, precio, imagen
FROM productos
ORDER BY id ASC;
