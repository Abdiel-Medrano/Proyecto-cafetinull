'use strict';

const API_PRODUCTOS = '../api/productos.php';
const API_CLIENTES = '../api/clientes.php';
const TOKEN_CSRF = document.querySelector('meta[name="csrf-token"]')?.content || '';

let productos = [];
let clientes = [];

function escaparHTML(valor) {
    return String(valor ?? '').replace(/[&<>"']/g, (caracter) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[caracter]);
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
        headers.set('X-CSRF-Token', TOKEN_CSRF);
    }
    if (opciones.body && !(opciones.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }

    const respuesta = await fetch(url, { ...opciones, method: metodo, headers, cache: 'no-store' });
    let resultado;
    try {
        resultado = await respuesta.json();
    } catch {
        throw new Error('El servidor devolvió una respuesta inesperada.');
    }

    if (!respuesta.ok) {
        if (respuesta.status === 401) {
            window.location.href = 'login.php';
            throw new Error('Tu sesión terminó. Inicia sesión nuevamente.');
        }
        throw new Error(resultado.error || 'No se pudo completar la operación.');
    }
    return resultado;
}

function actualizarResumen() {
    const totalProductos = document.getElementById('total-productos');
    const totalClientes = document.getElementById('total-clientes');
    if (totalProductos) totalProductos.textContent = String(productos.length);
    if (totalClientes) totalClientes.textContent = String(clientes.length);
}

async function cargarProductos() {
    const tbody = document.getElementById('tabla-productos');
    try {
        productos = await solicitar(API_PRODUCTOS);
        if (!Array.isArray(productos)) throw new Error('La lista de productos tiene un formato inesperado.');

        tbody.innerHTML = productos.map((producto) => `
            <tr>
                <td>#${Number(producto.id)}</td>
                <td><strong>${escaparHTML(producto.nombre)}</strong></td>
                <td>${escaparHTML(producto.categoria)}</td>
                <td>${escaparHTML(producto.descripcion)}</td>
                <td>$${Number(producto.precio).toFixed(2)}</td>
                <td class="acciones-tabla">
                    <button type="button" class="btn-tabla btn-editar" data-accion="editar-producto" data-id="${Number(producto.id)}">Editar</button>
                    <button type="button" class="btn-tabla btn-eliminar" data-accion="eliminar-producto" data-id="${Number(producto.id)}">Eliminar</button>
                </td>
            </tr>`).join('') || '<tr><td colspan="6">Todavía no hay productos.</td></tr>';
        mostrarEstado('estado-productos', 'Productos cargados correctamente.');
    } catch (error) {
        tbody.innerHTML = '<tr><td colspan="6">No fue posible cargar los productos.</td></tr>';
        mostrarEstado('estado-productos', error.message, true);
    }
    actualizarResumen();
}

async function cargarClientes() {
    const tbody = document.getElementById('tabla-clientes');
    try {
        clientes = await solicitar(API_CLIENTES);
        if (!Array.isArray(clientes)) throw new Error('La lista de clientes tiene un formato inesperado.');

        tbody.innerHTML = clientes.map((cliente) => `
            <tr>
                <td>#${Number(cliente.id)}</td>
                <td><strong>${escaparHTML(cliente.nombre)}</strong></td>
                <td>${escaparHTML(cliente.telefono)}</td>
                <td>${escaparHTML(cliente.correo)}</td>
                <td>${escaparHTML(cliente.direccion || '—')}</td>
                <td>${escaparHTML(cliente.fecha_registro || '—')}</td>
                <td class="acciones-tabla">
                    <button type="button" class="btn-tabla btn-editar" data-accion="editar-cliente" data-id="${Number(cliente.id)}">Editar</button>
                    <button type="button" class="btn-tabla btn-eliminar" data-accion="eliminar-cliente" data-id="${Number(cliente.id)}">Eliminar</button>
                </td>
            </tr>`).join('') || '<tr><td colspan="7">Todavía no hay clientes registrados.</td></tr>';
        mostrarEstado('estado-clientes', 'Clientes cargados correctamente.');
    } catch (error) {
        tbody.innerHTML = '<tr><td colspan="7">No fue posible cargar los clientes.</td></tr>';
        mostrarEstado('estado-clientes', error.message, true);
    }
    actualizarResumen();
}

function limpiarProducto() {
    document.getElementById('form-producto').reset();
    document.getElementById('prod-id').value = '';
    document.getElementById('btn-guardar-prod').textContent = 'Guardar producto';
}

function limpiarCliente() {
    document.getElementById('form-cliente').reset();
    document.getElementById('cli-id').value = '';
    document.getElementById('btn-guardar-cli').textContent = 'Guardar cliente';
}

function editarProducto(id) {
    const producto = productos.find((elemento) => Number(elemento.id) === Number(id));
    if (!producto) return;
    document.getElementById('prod-id').value = producto.id;
    document.getElementById('prod-nombre').value = producto.nombre;
    document.getElementById('prod-categoria').value = producto.categoria;
    document.getElementById('prod-desc').value = producto.descripcion || '';
    document.getElementById('prod-precio').value = producto.precio;
    document.getElementById('prod-imagen').value = producto.imagen || 'img/cafe.png';
    document.getElementById('btn-guardar-prod').textContent = 'Actualizar producto';
    document.getElementById('prod-nombre').focus();
    document.getElementById('form-producto').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function editarCliente(id) {
    const cliente = clientes.find((elemento) => Number(elemento.id) === Number(id));
    if (!cliente) return;
    document.getElementById('cli-id').value = cliente.id;
    document.getElementById('cli-nombre').value = cliente.nombre;
    document.getElementById('cli-telefono').value = cliente.telefono;
    document.getElementById('cli-correo').value = cliente.correo;
    document.getElementById('cli-direccion').value = cliente.direccion || '';
    document.getElementById('btn-guardar-cli').textContent = 'Actualizar cliente';
    document.getElementById('cli-nombre').focus();
    document.getElementById('form-cliente').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

async function eliminarRegistro(tipo, id) {
    const esProducto = tipo === 'producto';
    const confirmado = window.confirm(esProducto
        ? '¿Seguro que deseas eliminar este producto del menú?'
        : '¿Seguro que deseas eliminar este cliente? Esta acción no se puede deshacer.');
    if (!confirmado) return;

    const url = esProducto ? API_PRODUCTOS : API_CLIENTES;
    const estadoId = esProducto ? 'estado-productos' : 'estado-clientes';
    try {
        const resultado = await solicitar(`${url}?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
        mostrarEstado(estadoId, resultado.mensaje || 'Registro eliminado.');
        if (esProducto) await cargarProductos();
        else await cargarClientes();
    } catch (error) {
        mostrarEstado(estadoId, error.message, true);
    }
}

function configurarFormularios() {
    document.getElementById('form-producto').addEventListener('submit', async (evento) => {
        evento.preventDefault();
        const formulario = evento.currentTarget;
        if (!formulario.reportValidity()) return;

        const datos = {
            id: document.getElementById('prod-id').value || null,
            nombre: document.getElementById('prod-nombre').value.trim(),
            categoria: document.getElementById('prod-categoria').value,
            descripcion: document.getElementById('prod-desc').value.trim(),
            precio: document.getElementById('prod-precio').value,
            imagen: document.getElementById('prod-imagen').value
        };
        const boton = document.getElementById('btn-guardar-prod');
        boton.disabled = true;
        try {
            const resultado = await solicitar(API_PRODUCTOS, { method: 'POST', body: JSON.stringify(datos) });
            limpiarProducto();
            mostrarEstado('estado-productos', resultado.mensaje);
            await cargarProductos();
        } catch (error) {
            mostrarEstado('estado-productos', error.message, true);
        } finally {
            boton.disabled = false;
        }
    });

    document.getElementById('form-cliente').addEventListener('submit', async (evento) => {
        evento.preventDefault();
        const formulario = evento.currentTarget;
        if (!formulario.reportValidity()) return;

        const datos = {
            id: document.getElementById('cli-id').value || null,
            nombre: document.getElementById('cli-nombre').value.trim(),
            telefono: document.getElementById('cli-telefono').value.trim(),
            correo: document.getElementById('cli-correo').value.trim(),
            direccion: document.getElementById('cli-direccion').value.trim()
        };
        const boton = document.getElementById('btn-guardar-cli');
        boton.disabled = true;
        try {
            const resultado = await solicitar(API_CLIENTES, { method: 'POST', body: JSON.stringify(datos) });
            limpiarCliente();
            mostrarEstado('estado-clientes', resultado.mensaje);
            await cargarClientes();
        } catch (error) {
            mostrarEstado('estado-clientes', error.message, true);
        } finally {
            boton.disabled = false;
        }
    });

    document.getElementById('btn-cancelar-prod').addEventListener('click', limpiarProducto);
    document.getElementById('btn-cancelar-cli').addEventListener('click', limpiarCliente);
}

document.addEventListener('DOMContentLoaded', () => {
    const year = document.getElementById('anio-actual');
    if (year) year.textContent = String(new Date().getFullYear());

    configurarFormularios();
    document.addEventListener('click', (evento) => {
        const boton = evento.target.closest('[data-accion][data-id]');
        if (!boton) return;
        const id = boton.dataset.id;
        if (boton.dataset.accion === 'editar-producto') editarProducto(id);
        if (boton.dataset.accion === 'eliminar-producto') eliminarRegistro('producto', id);
        if (boton.dataset.accion === 'editar-cliente') editarCliente(id);
        if (boton.dataset.accion === 'eliminar-cliente') eliminarRegistro('cliente', id);
    });

    cargarProductos();
    cargarClientes();
});
