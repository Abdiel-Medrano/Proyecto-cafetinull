# Corrección del registro de clientes y validación CSRF

## Qué ocurría
El formulario público `registro.html` y el panel administrativo compartían `api/clientes.php`. Cuando el navegador ya tenía una sesión de administrador abierta, el endpoint interpretaba también el registro público como una operación administrativa y exigía un token CSRF que el formulario público no envía.

## Qué se cambió
- `api/clientes.php`: ahora solo trata una solicitud POST como operación administrativa si recibe `X-Admin-Action: 1`. El registro público sigue limitado a crear clientes nuevos; no puede editar registros ni enviar un identificador.
- `js/admin.js`: las operaciones del panel envían `X-Admin-Action: 1`, el token CSRF y las cookies de la misma procedencia.
- `admin/panel.php`: añade encabezados para evitar que el navegador reutilice una página con un token CSRF antiguo.

## Cómo actualizar
1. Haz una copia de respaldo de tu carpeta actual.
2. Sustituye estos tres archivos en tu proyecto local: `api/clientes.php`, `js/admin.js` y `admin/panel.php`.
3. Conserva tu `config/secrets.php`; no viene incluido en este paquete.
4. Cierra sesión del panel, cierra las pestañas antiguas de CafetiNull y vuelve a iniciar sesión.
5. Prueba el registro público en `registro.html`, incluso con la sesión administrativa abierta.
6. Prueba también crear, editar y eliminar un cliente desde el panel.

Si el panel sigue mostrando un error CSRF, realiza una recarga forzada (Ctrl+F5) y verifica que `admin/panel.php` y `js/admin.js` se hayan actualizado juntos.
