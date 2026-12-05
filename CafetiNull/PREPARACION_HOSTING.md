# CafetiNull: menú, registro y panel de administración

## Funciones incluidas

1. Menú público con productos consultados desde MySQL y filtros por categoría.
2. Registro público de clientes.
3. Acceso administrativo protegido por sesión.
4. Panel para consultar, agregar, editar y eliminar productos del menú.
5. Panel para consultar, agregar, editar y eliminar clientes registrados.

No se incluye sistema de pedidos ni tabla `pedidos`.

## Estructura importante

- `index.html`: redirige a `menu.html`.
- `menu.html`: menú público.
- `registro.html`: formulario público de clientes.
- `admin/login.php`: inicio de sesión administrativo.
- `admin/panel.php`: panel privado de productos y clientes.
- `admin/logout.php`: cierre de sesión protegido con token CSRF.
- `api/productos.php`: GET público; POST y DELETE solo administrador.
- `api/clientes.php`: POST público para registrar; GET, edición y DELETE solo administrador.
- `config/db.php`: conexión PDO.
- `config/auth.php`: sesiones, autorización administrativa y protección CSRF.
- `config/secrets.example.php`: plantilla de credenciales.
- `js/admin.js`: operaciones del panel.
- `js/responsive.js`: navegación adaptable a móviles.

## Configurar `config/secrets.php`

1. Copia `config/secrets.example.php` y renombra la copia como `secrets.php`.
2. Completa los datos de `db` con tu configuración MySQL.
3. Genera el hash de la contraseña administrativa con PHP:

   ```bash
   php -r "echo password_hash('TU_CONTRASENA_NUEVA', PASSWORD_DEFAULT), PHP_EOL;"
   ```

4. Pega el resultado en `admin.password_hash` y elige un nombre de usuario para `admin.username`.
5. No subas `config/secrets.php` a GitHub. Está excluido mediante `.gitignore` y el acceso web a `config/` se bloquea con `.htaccess`.

## Base de datos nueva

1. Crea una base vacía en phpMyAdmin.
2. Selecciónala y ejecuta `cafetinull_db.sql`.
3. Comprueba que existan `productos` y `clientes`.
4. La tabla `productos` incluye Café caliente, Baguette, Frappe y Rebanada de pastelito. El café frío fue sustituido por el frappé.

## Base de datos existente

Antes de ejecutar cualquier cambio, exporta un respaldo completo desde phpMyAdmin.

`database/migracion_sin_pedidos.sql` elimina la tabla `pedidos` y el producto café frío. No elimina los clientes existentes. Ejecútala solo si confirmas que ya no necesitas los pedidos históricos.

## Acceso administrativo local

Con Apache y MySQL activos en XAMPP, abre:

`http://localhost/CafetiNull/admin/login.php`

Utiliza el usuario y contraseña configurados en `config/secrets.php`.

## Seguridad

- El listado de clientes requiere sesión administrativa.
- Las operaciones de alta, edición y eliminación desde el panel requieren sesión y token CSRF.
- El registro público solo puede insertar clientes nuevos; no puede consultar, editar ni borrar registros.
- El listado de productos es público; solo el administrador puede modificarlos.
- Las consultas SQL utilizan sentencias preparadas.
- El panel escapa los valores antes de mostrarlos en tablas.
- Usa HTTPS en producción y una contraseña administrativa única.
- Agrega un aviso de privacidad antes de recopilar información real de clientes.

## Pruebas locales

1. Inicia Apache y MySQL en XAMPP.
2. Abre `http://localhost/CafetiNull/` y revisa el menú.
3. Abre `http://localhost/CafetiNull/api/productos.php`; debe devolver los cuatro productos iniciales.
4. Abre `http://localhost/CafetiNull/registro.html` y registra un cliente de prueba.
5. Abre `http://localhost/CafetiNull/admin/login.php` e inicia sesión.
6. Verifica que el panel muestre los cuatro productos y los clientes registrados.
7. Prueba agregar, editar y eliminar un producto de prueba.
8. Prueba editar y eliminar un cliente de prueba.
9. Cierra sesión y verifica que `admin/panel.php` redirija a `login.php`.
10. Abre directamente `api/clientes.php` sin sesión; debe responder HTTP 401.

## Nota sobre datos

La tabla `clientes` contiene información personal. Restringe su consulta al panel administrativo, limita quién puede utilizar la cuenta administradora y conserva respaldos seguros.


## Sistema de pedidos

Antes de publicar, crear las tablas `pedidos` y `detalle_pedido` ejecutando `database/migracion_agregar_pedidos.sql` en la base existente. Para una instalación nueva, el archivo `cafetinull_db.sql` ya incluye las cuatro tablas. No hay pasarela ni proceso de pagos en línea.
