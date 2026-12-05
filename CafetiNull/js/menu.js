'use strict';

const CATEGORIAS = { cafe: 'Café', baguettes: 'Baguettes', frappe: 'Frappé', pastel: 'Pastel' };
const CLAVE_CARRITO = 'cafetinull_carrito_v1';
let productosCargados = [];
let carrito = cargarCarritoGuardado();

function cargarCarritoGuardado() {
    try {
        const valor = JSON.parse(localStorage.getItem(CLAVE_CARRITO) || '{}');
        if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return {};
        const limpio = {};
        Object.entries(valor).forEach(([id, cantidad]) => {
            const pid = Number(id), qty = Number(cantidad);
            if (Number.isInteger(pid) && pid > 0 && Number.isInteger(qty) && qty > 0 && qty <= 30) limpio[pid] = qty;
        });
        return limpio;
    } catch { return {}; }
}

function guardarCarrito() {
    try { localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito)); } catch { /* El carrito sigue funcionando en memoria. */ }
}

function formatearPrecio(valor) {
    const numero = Number(valor);
    if (!Number.isFinite(numero)) return 'Precio no disponible';
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(numero);
}

function obtenerRutaImagen(ruta) {
    const valor = String(ruta || '').trim();
    return /^img\/[a-zA-Z0-9_.-]+\.(?:png|jpe?g|webp)$/i.test(valor) && !valor.includes('..') ? valor : 'img/cafe.png';
}

function crearTarjetaProducto(producto) {
    const tarjeta = document.createElement('article');
    tarjeta.className = 'card-producto';
    const imagen = document.createElement('img');
    imagen.src = obtenerRutaImagen(producto.imagen);
    imagen.alt = `Imagen de ${String(producto.nombre || 'producto de CafetiNull')}`;
    imagen.loading = 'lazy';
    imagen.decoding = 'async';
    imagen.onerror = () => { imagen.onerror = null; imagen.src = 'img/cafe.png'; };

    const contenido = document.createElement('div');
    contenido.className = 'card-info';
    const categoria = document.createElement('span');
    categoria.className = 'categoria-tag';
    categoria.textContent = CATEGORIAS[producto.categoria] || 'Producto';
    const nombre = document.createElement('h2');
    nombre.textContent = String(producto.nombre || 'Producto');
    const descripcion = document.createElement('p');
    descripcion.textContent = String(producto.descripcion || 'Consulta este producto en CafetiNull.');
    const pie = document.createElement('div');
    pie.className = 'precio-producto';
    const precio = document.createElement('span');
    precio.className = 'precio-fijo';
    precio.textContent = formatearPrecio(producto.precio);
    const agregar = document.createElement('button');
    agregar.type = 'button';
    agregar.className = 'btn-naranja btn-agregar-carrito';
    agregar.textContent = 'Agregar al pedido';
    agregar.addEventListener('click', () => agregarAlCarrito(Number(producto.id)));
    pie.append(precio, agregar);
    contenido.append(categoria, nombre, descripcion, pie);
    tarjeta.append(imagen, contenido);
    return tarjeta;
}

function mostrarProductos(lista) {
    const grid = document.getElementById('grid-productos');
    if (!grid) return;
    grid.replaceChildren();
    if (!lista.length) {
        const mensaje = document.createElement('p');
        mensaje.className = 'mensaje-vacio';
        mensaje.textContent = 'No hay productos disponibles en esta categoría.';
        grid.appendChild(mensaje);
        return;
    }
    const fragmento = document.createDocumentFragment();
    lista.forEach((producto) => fragmento.appendChild(crearTarjetaProducto(producto)));
    grid.appendChild(fragmento);
}

function filtrarMenu(categoriaSeleccionada, botonSeleccionado) {
    document.querySelectorAll('.btn-filtro').forEach((boton) => {
        const seleccionado = boton === botonSeleccionado;
        boton.classList.toggle('activo', seleccionado);
        boton.setAttribute('aria-pressed', String(seleccionado));
    });
    const filtrados = categoriaSeleccionada === 'todos'
        ? productosCargados : productosCargados.filter((producto) => producto.categoria === categoriaSeleccionada);
    mostrarProductos(filtrados);
}

function agregarAlCarrito(id) {
    const producto = productosCargados.find((p) => Number(p.id) === id);
    if (!producto) return;
    carrito[id] = Math.min(30, (carrito[id] || 0) + 1);
    guardarCarrito();
    renderizarCarrito();
    const estado = document.getElementById('estado-pedido');
    if (estado) { estado.className = 'mensaje-formulario mensaje-exito'; estado.textContent = `${producto.nombre} se agregó a tu pedido.`; }
}

function cambiarCantidad(id, cambio) {
    const nueva = (carrito[id] || 0) + cambio;
    if (nueva <= 0) delete carrito[id];
    else carrito[id] = Math.min(30, nueva);
    guardarCarrito();
    renderizarCarrito();
}

function renderizarCarrito() {
    const lista = document.getElementById('lista-carrito');
    const vacio = document.getElementById('carrito-vacio');
    const totalEl = document.getElementById('total-carrito');
    const contador = document.getElementById('contador-carrito');
    const formulario = document.getElementById('form-pedido');
    if (!lista) return;
    lista.replaceChildren();
    let total = 0;
    let unidades = 0;
    const fragmento = document.createDocumentFragment();

    Object.entries(carrito).forEach(([idTexto, cantidad]) => {
        const producto = productosCargados.find((p) => Number(p.id) === Number(idTexto));
        if (!producto) return;
        const id = Number(producto.id);
        const subtotal = Number(producto.precio) * cantidad;
        total += subtotal;
        unidades += cantidad;

        const fila = document.createElement('article');
        fila.className = 'item-carrito';
        const info = document.createElement('div');
        info.className = 'item-carrito-info';
        const nombre = document.createElement('strong');
        nombre.textContent = producto.nombre;
        const precio = document.createElement('span');
        precio.textContent = `${formatearPrecio(producto.precio)} c/u · ${formatearPrecio(subtotal)}`;
        info.append(nombre, precio);

        const controles = document.createElement('div');
        controles.className = 'controles-cantidad';
        const menos = document.createElement('button');
        menos.type = 'button'; menos.textContent = '−'; menos.setAttribute('aria-label', `Quitar una unidad de ${producto.nombre}`);
        menos.addEventListener('click', () => cambiarCantidad(id, -1));
        const cantidadEl = document.createElement('span'); cantidadEl.textContent = String(cantidad);
        const mas = document.createElement('button');
        mas.type = 'button'; mas.textContent = '+'; mas.setAttribute('aria-label', `Agregar una unidad de ${producto.nombre}`);
        mas.addEventListener('click', () => cambiarCantidad(id, 1));
        const quitar = document.createElement('button');
        quitar.type = 'button'; quitar.className = 'btn-quitar-item'; quitar.textContent = 'Quitar';
        quitar.addEventListener('click', () => { delete carrito[id]; guardarCarrito(); renderizarCarrito(); });
        controles.append(menos, cantidadEl, mas, quitar);
        fila.append(info, controles);
        fragmento.appendChild(fila);
    });

    lista.appendChild(fragmento);
    if (vacio) vacio.hidden = unidades > 0;
    if (totalEl) totalEl.textContent = formatearPrecio(total);
    if (contador) contador.textContent = String(unidades);
    if (formulario) formulario.classList.toggle('pedido-desactivado', unidades === 0);
    const vaciar = document.getElementById('vaciar-carrito');
    if (vaciar) vaciar.disabled = unidades === 0;
    const confirmar = document.getElementById('btn-confirmar-pedido');
    if (confirmar) confirmar.disabled = unidades === 0;
}

function alternarDireccion() {
    const tipo = document.getElementById('tipo-entrega');
    const bloque = document.getElementById('bloque-direccion');
    const direccion = document.getElementById('direccion-entrega');
    const domicilio = tipo?.value === 'domicilio';
    if (bloque) bloque.hidden = !domicilio;
    if (direccion) direccion.required = Boolean(domicilio);
}

async function cargarMenu() {
    const estado = document.getElementById('estado-menu');
    const grid = document.getElementById('grid-productos');
    if (estado) estado.textContent = 'Cargando menú…';
    try {
        const respuesta = await fetch('api/productos.php', { headers: { Accept: 'application/json' }, cache: 'no-store' });
        const resultado = await respuesta.json();
        if (!respuesta.ok || !Array.isArray(resultado)) throw new Error(resultado.error || 'No se pudo cargar el menú.');
        productosCargados = resultado;
        const idsValidos = new Set(productosCargados.map((p) => String(Number(p.id))));
        Object.keys(carrito).forEach((id) => { if (!idsValidos.has(id)) delete carrito[id]; });
        guardarCarrito();
        mostrarProductos(productosCargados);
        if (estado) estado.textContent = productosCargados.length ? `${productosCargados.length} productos disponibles.` : 'Aún no hay productos registrados.';
        renderizarCarrito();
    } catch (error) {
        if (grid) grid.replaceChildren();
        if (estado) estado.textContent = error.message || 'No se pudo conectar con el servidor.';
    }
}

function configurarPedido() {
    const form = document.getElementById('form-pedido');
    if (!form) return;
    document.getElementById('vaciar-carrito')?.addEventListener('click', () => {
        carrito = {}; guardarCarrito(); renderizarCarrito();
    });
    document.getElementById('tipo-entrega')?.addEventListener('change', alternarDireccion);
    alternarDireccion();
    form.addEventListener('submit', async (evento) => {
        evento.preventDefault();
        const estado = document.getElementById('estado-pedido');
        const boton = document.getElementById('btn-confirmar-pedido');
        if (!form.reportValidity()) return;
        const items = Object.entries(carrito).map(([id, cantidad]) => ({ producto_id: Number(id), cantidad }));
        if (!items.length) {
            estado.textContent = 'Agrega al menos un producto antes de confirmar.';
            estado.className = 'mensaje-formulario mensaje-error';
            return;
        }
        const datos = {
            nombre: document.getElementById('pedido-nombre').value.trim(),
            telefono: document.getElementById('pedido-telefono').value.trim(),
            correo: document.getElementById('pedido-correo').value.trim(),
            tipo_entrega: document.getElementById('tipo-entrega').value,
            direccion_entrega: document.getElementById('direccion-entrega').value.trim(),
            notas: document.getElementById('notas-pedido').value.trim(),
            website: document.getElementById('pedido-sitio').value.trim(),
            items
        };
        boton.disabled = true; boton.textContent = 'Registrando pedido…';
        estado.textContent = ''; estado.className = 'mensaje-formulario';
        try {
            const respuesta = await fetch('api/pedidos.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify(datos),
                credentials: 'same-origin'
            });
            const resultado = await respuesta.json();
            if (!respuesta.ok) throw new Error(resultado.error || 'No se pudo registrar el pedido.');
            carrito = {}; guardarCarrito(); renderizarCarrito(); form.reset(); alternarDireccion();
            estado.className = 'mensaje-formulario mensaje-exito';
            estado.textContent = `¡Pedido #${resultado.pedido_id} registrado! Total: ${formatearPrecio(resultado.total)}. Modalidad: ${resultado.tipo_entrega === 'domicilio' ? 'entrega a domicilio' : 'recoger en cafetería'}. No se realizó ningún cobro.`;
            estado.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } catch (error) {
            estado.className = 'mensaje-formulario mensaje-error';
            estado.textContent = error.message || 'No fue posible registrar el pedido.';
        } finally {
            boton.disabled = false; boton.textContent = 'Confirmar pedido';
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.btn-filtro').forEach((boton) => boton.addEventListener('click', () => filtrarMenu(boton.dataset.categoria, boton)));
    const anio = document.getElementById('anio-actual');
    if (anio) anio.textContent = String(new Date().getFullYear());
    configurarPedido();
    renderizarCarrito();
    cargarMenu();
});
