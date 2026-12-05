# Sistema de pedidos de CafetiNull

## Funcionalidad
- El cliente agrega productos al carrito y modifica cantidades.
- Puede elegir recoger en cafetería o entrega a domicilio.
- Para entrega a domicilio la dirección es obligatoria.
- El formulario solicita nombre, teléfono y correo.
- Si el correo ya existe en clientes, el pedido se asocia al registro; si no existe, el cliente se registra automáticamente.
- El servidor consulta los precios vigentes en MySQL. No acepta precios calculados por el navegador.
- El pedido queda inicialmente en estado `pendiente`.
- No hay pasarela de pago, cobro, tarjeta ni captura de datos bancarios.
- El administrador puede consultar pedidos y actualizar sus estados.

## Estados
`pendiente`, `confirmado`, `preparando`, `listo`, `entregado`, `cancelado`.

## Tablas
- `productos`: catálogo vigente.
- `clientes`: datos de contacto.
- `pedidos`: datos generales, entrega, total y estado.
- `detalle_pedido`: productos, cantidades y precio histórico de cada artículo.

## SQL
- Instalación nueva: `cafetinull_db.sql`.
- Base existente: ejecutar `database/migracion_agregar_pedidos.sql` después de exportar un respaldo desde phpMyAdmin.

## Pruebas recomendadas en XAMPP
1. Confirmar que `api/productos.php` devuelve los productos.
2. Agregar más de un producto al carrito.
3. Crear un pedido para recoger.
4. Crear un pedido a domicilio y verificar que exige dirección.
5. Revisar que el precio guardado corresponde al precio de MySQL.
6. Entrar al panel y actualizar estados.
7. Verificar que un cliente con pedidos asociados no pueda eliminarse accidentalmente.
8. Confirmar que no se solicita ni procesa ningún pago.
