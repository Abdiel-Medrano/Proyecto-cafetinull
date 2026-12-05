'use strict';

const API_PRODUCTOS = '../api/productos.php';
const API_CLIENTES = '../api/clientes.php';
const API_PEDIDOS = '../api/pedidos.php';
function obtenerTokenCsrf() { return document.querySelector('meta[name="csrf-token"]')?.content || ''; }

let productos = [];
let clientes = [];
let pedidos = [];

function escaparHTML(valor) {
    return String(valor ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
function formatoPrecio(valor) {
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(valor) || 0);
}
function mostrarEstado(id, mensaje, esError = false) {
    const elemento = document.getElementById(id);
    if (!elemento) return;
    elemento.textContent = mensaje;
    elemento.className = `mensaje-formulario ${esError ? 'mensaje-error' : 'mensaje-exito'}`;
}

async function solicitar(url, opciones = {}) {
    const headers = new Headers(opciones.headers || {});
    headers.set('Accept', 'application/json');
    const metodo = String(opciones.method || 'GET').toUpperCase();
    if (metodo !== 'GET') {
        headers.set('X-CSRF-Token', obtenerTokenCsrf());
        headers.set('X-Admin-Action', '1');
    }
    if (opciones.body && !(opciones.body instanceof FormData)) headers.set('Content-Type', 'application/json');
    const respuesta = await fetch(url, { ...opciones, method: metodo, headers, credentials: 'same-origin', cache: 'no-store' });
    let resultado;
    try { resultado = await respuesta.json(); } catch { throw new Error('El servidor devolvió una respuesta inesperada.'); }
    if (!respuesta.ok) {
        if (respuesta.status === 401) { window.location.href = 'login.php'; throw new Error('Tu sesión terminó.'); }
        throw new Error(resultado.error || 'No se pudo completar la operación.');
    }
    return resultado;
}

function actualizarResumen() {
    const p = document.getElementById('total-productos');
    const c = document.getElementById('total-clientes');
    const o = document.getElementById('total-pedidos');
    if (p) p.textContent = String(productos.length);
    if (c) c.textContent = String(clientes.length);
    if (o) o.textContent = String(pedidos.length);
}

async function cargarProductos() {
    const tbody = document.getElementById('tabla-productos');
    try {
        productos = await solicitar(API_PRODUCTOS);
        if (!Array.isArray(productos)) throw new Error('La lista de productos tiene un formato inesperado.');
        tbody.innerHTML = productos.map((p) => `<tr><td>#${Number(p.id)}</td><td><strong>${escaparHTML(p.nombre)}</strong></td><td>${escaparHTML(p.categoria)}</td><td>${escaparHTML(p.descripcion)}</td><td>${formatoPrecio(p.precio)}</td><td class="acciones-tabla"><button type="button" class="btn-tabla btn-editar" data-accion="editar-producto" data-id="${Number(p.id)}">Editar</button><button type="button" class="btn-tabla btn-eliminar" data-accion="eliminar-producto" data-id="${Number(p.id)}">Eliminar</button></td></tr>`).join('') || '<tr><td colspan="6">Todavía no hay productos.</td></tr>';
        mostrarEstado('estado-productos', 'Productos cargados correctamente.');
    } catch (e) { tbody.innerHTML = '<tr><td colspan="6">No fue posible cargar los productos.</td></tr>'; mostrarEstado('estado-productos', e.message, true); }
    actualizarResumen();
}

async function cargarClientes() {
    const tbody = document.getElementById('tabla-clientes');
    try {
        clientes = await solicitar(API_CLIENTES);
        if (!Array.isArray(clientes)) throw new Error('La lista de clientes tiene un formato inesperado.');
        tbody.innerHTML = clientes.map((c) => `<tr><td>#${Number(c.id)}</td><td><strong>${escaparHTML(c.nombre)}</strong></td><td>${escaparHTML(c.telefono)}</td><td>${escaparHTML(c.correo)}</td><td>${escaparHTML(c.direccion || '—')}</td><td>${escaparHTML(c.fecha_registro || '—')}</td><td class="acciones-tabla"><button type="button" class="btn-tabla btn-editar" data-accion="editar-cliente" data-id="${Number(c.id)}">Editar</button><button type="button" class="btn-tabla btn-eliminar" data-accion="eliminar-cliente" data-id="${Number(c.id)}">Eliminar</button></td></tr>`).join('') || '<tr><td colspan="7">Todavía no hay clientes registrados.</td></tr>';
        mostrarEstado('estado-clientes', 'Clientes cargados correctamente.');
    } catch (e) { tbody.innerHTML = '<tr><td colspan="7">No fue posible cargar los clientes.</td></tr>'; mostrarEstado('estado-clientes', e.message, true); }
    actualizarResumen();
}

const ESTADOS_PEDIDO = [
    ['pendiente', 'Pendiente'], ['confirmado', 'Confirmado'], ['preparando', 'En preparación'],
    ['listo', 'Listo'], ['entregado', 'Entregado'], ['cancelado', 'Cancelado']
];
function fechaLegible(valor) {
    if (!valor) return '—';
    const fecha = new Date(String(valor).replace(' ', 'T'));
    return Number.isNaN(fecha.getTime()) ? String(valor) : fecha.toLocaleString('es-MX');
}
async function cargarPedidos() {
    const tbody = document.getElementById('tabla-pedidos');
    if (!tbody) return;
    try {
        pedidos = await solicitar(API_PEDIDOS);
        if (!Array.isArray(pedidos)) throw new Error('La lista de pedidos tiene un formato inesperado.');
        tbody.innerHTML = pedidos.map((p) => {
            const detalle = Array.isArray(p.detalles) ? p.detalles.map((d) => `${Number(d.cantidad)} × ${escaparHTML(d.nombre_producto)} (${formatoPrecio(d.subtotal)})`).join('<br>') : '—';
            const entrega = p.tipo_entrega === 'domicilio'
                ? `<strong>A domicilio</strong><br>${escaparHTML(p.direccion_entrega || 'Sin dirección')}`
                : '<strong>Recoger en cafetería</strong>';
            const opciones = ESTADOS_PEDIDO.map(([valor, etiqueta]) => `<option value="${valor}" ${p.estado === valor ? 'selected' : ''}>${etiqueta}</option>`).join('');
            return `<tr><td><strong>#${Number(p.id)}</strong></td><td>${escaparHTML(p.cliente_nombre)}<br><small>${escaparHTML(p.telefono)}<br>${escaparHTML(p.correo)}</small></td><td>${entrega}${p.notas ? `<br><small>Nota: ${escaparHTML(p.notas)}</small>` : ''}</td><td>${detalle}</td><td><strong>${formatoPrecio(p.total)}</strong></td><td>${escaparHTML(fechaLegible(p.fecha_pedido))}</td><td><select class="select-estado-pedido" id="estado-pedido-${Number(p.id)}" aria-label="Estado del pedido ${Number(p.id)}">${opciones}</select></td><td><button type="button" class="btn-tabla btn-editar" data-accion="actualizar-pedido" data-id="${Number(p.id)}">Guardar estado</button></td></tr>`;
        }).join('') || '<tr><td colspan="8">Todavía no hay pedidos.</td></tr>';
        mostrarEstado('estado-pedidos', 'Pedidos cargados correctamente.');
    } catch (e) { tbody.innerHTML = '<tr><td colspan="8">No fue posible cargar los pedidos.</td></tr>'; mostrarEstado('estado-pedidos', e.message, true); }
    actualizarResumen();
}

function limpiarProducto() { document.getElementById('form-producto').reset(); document.getElementById('prod-id').value = ''; document.getElementById('btn-guardar-prod').textContent = 'Guardar producto'; }
function limpiarCliente() { document.getElementById('form-cliente').reset(); document.getElementById('cli-id').value = ''; document.getElementById('btn-guardar-cli').textContent = 'Guardar cliente'; }
function editarProducto(id) {
    const p = productos.find((x) => Number(x.id) === Number(id)); if (!p) return;
    document.getElementById('prod-id').value = p.id; document.getElementById('prod-nombre').value = p.nombre;
    document.getElementById('prod-categoria').value = p.categoria; document.getElementById('prod-desc').value = p.descripcion || '';
    document.getElementById('prod-precio').value = p.precio; document.getElementById('prod-imagen').value = p.imagen || 'img/cafe.png';
    document.getElementById('btn-guardar-prod').textContent = 'Actualizar producto';
    document.getElementById('form-producto').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
function editarCliente(id) {
    const c = clientes.find((x) => Number(x.id) === Number(id)); if (!c) return;
    document.getElementById('cli-id').value = c.id; document.getElementById('cli-nombre').value = c.nombre;
    document.getElementById('cli-telefono').value = c.telefono; document.getElementById('cli-correo').value = c.correo;
    document.getElementById('cli-direccion').value = c.direccion || '';
    document.getElementById('btn-guardar-cli').textContent = 'Actualizar cliente';
    document.getElementById('form-cliente').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

async function eliminarRegistro(tipo, id) {
    const producto = tipo === 'producto';
    if (!window.confirm(producto ? '¿Eliminar este producto del menú? Los pedidos anteriores conservarán su descripción y precio.' : '¿Eliminar este cliente? No se podrá eliminar si tiene pedidos asociados.')) return;
    const url = producto ? API_PRODUCTOS : API_CLIENTES;
    const estado = producto ? 'estado-productos' : 'estado-clientes';
    try { const r = await solicitar(`${url}?id=${encodeURIComponent(id)}`, { method: 'DELETE' }); mostrarEstado(estado, r.mensaje); if (producto) await cargarProductos(); else await cargarClientes(); }
    catch (e) { mostrarEstado(estado, e.message, true); }
}

async function actualizarEstadoPedido(id) {
    const select = document.getElementById(`estado-pedido-${id}`);
    if (!select) return;
    try {
        const resultado = await solicitar(API_PEDIDOS, { method: 'PATCH', body: JSON.stringify({ id: Number(id), estado: select.value }) });
        mostrarEstado('estado-pedidos', resultado.mensaje || 'Estado actualizado.');
        await cargarPedidos();
    } catch (e) { mostrarEstado('estado-pedidos', e.message, true); }
}

function configurarFormularios() {
    document.getElementById('form-producto').addEventListener('submit', async (ev) => {
        ev.preventDefault(); const form = ev.currentTarget; if (!form.reportValidity()) return;
        const datos = { id: document.getElementById('prod-id').value || null, nombre: document.getElementById('prod-nombre').value.trim(), categoria: document.getElementById('prod-categoria').value, descripcion: document.getElementById('prod-desc').value.trim(), precio: document.getElementById('prod-precio').value, imagen: document.getElementById('prod-imagen').value };
        const boton = document.getElementById('btn-guardar-prod'); boton.disabled = true;
        try { const r = await solicitar(API_PRODUCTOS, { method: 'POST', body: JSON.stringify(datos) }); limpiarProducto(); mostrarEstado('estado-productos', r.mensaje); await cargarProductos(); }
        catch (e) { mostrarEstado('estado-productos', e.message, true); } finally { boton.disabled = false; }
    });
    document.getElementById('form-cliente').addEventListener('submit', async (ev) => {
        ev.preventDefault(); const form = ev.currentTarget; if (!form.reportValidity()) return;
        const datos = { id: document.getElementById('cli-id').value || null, nombre: document.getElementById('cli-nombre').value.trim(), telefono: document.getElementById('cli-telefono').value.trim(), correo: document.getElementById('cli-correo').value.trim(), direccion: document.getElementById('cli-direccion').value.trim() };
        const boton = document.getElementById('btn-guardar-cli'); boton.disabled = true;
        try { const r = await solicitar(API_CLIENTES, { method: 'POST', body: JSON.stringify(datos) }); limpiarCliente(); mostrarEstado('estado-clientes', r.mensaje); await cargarClientes(); }
        catch (e) { mostrarEstado('estado-clientes', e.message, true); } finally { boton.disabled = false; }
    });
    document.getElementById('btn-cancelar-prod').addEventListener('click', limpiarProducto);
    document.getElementById('btn-cancelar-cli').addEventListener('click', limpiarCliente);
}

document.addEventListener('DOMContentLoaded', () => {
    const year = document.getElementById('anio-actual'); if (year) year.textContent = String(new Date().getFullYear());
    configurarFormularios();
    document.addEventListener('click', (ev) => {
        const boton = ev.target.closest('[data-accion][data-id]'); if (!boton) return;
        const id = boton.dataset.id;
        if (boton.dataset.accion === 'editar-producto') editarProducto(id);
        if (boton.dataset.accion === 'eliminar-producto') eliminarRegistro('producto', id);
        if (boton.dataset.accion === 'editar-cliente') editarCliente(id);
        if (boton.dataset.accion === 'eliminar-cliente') eliminarRegistro('cliente', id);
        if (boton.dataset.accion === 'actualizar-pedido') actualizarEstadoPedido(id);
    });
    cargarProductos(); cargarClientes(); cargarPedidos();
});
