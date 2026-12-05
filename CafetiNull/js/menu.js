'use strict';

const CATEGORIAS = {
    cafe: 'Café',
    baguettes: 'Baguettes',
    frappe: 'Frappé',
    pastel: 'Pastel'
};

let productosCargados = [];

function formatearPrecio(valor) {
    const numero = Number(valor);
    if (!Number.isFinite(numero)) return 'Precio no disponible';

    return new Intl.NumberFormat('es-MX', {
        style: 'currency',
        currency: 'MXN'
    }).format(numero);
}

function obtenerRutaImagen(ruta) {
    const valor = String(ruta || '').trim();
    // Solo admite imágenes locales dentro de img/; bloquea rutas ascendentes.
    if (/^img\/[a-zA-Z0-9_.-]+$/.test(valor) && !valor.includes('..')) {
        return valor;
    }
    return 'img/cafe.png';
}

function crearTarjetaProducto(producto) {
    const tarjeta = document.createElement('article');
    tarjeta.className = 'card-producto';

    const imagen = document.createElement('img');
    imagen.src = obtenerRutaImagen(producto.imagen);
    imagen.alt = `Imagen de ${String(producto.nombre || 'producto de CafetiNull')}`;
    imagen.loading = 'lazy';
    imagen.decoding = 'async';
    imagen.onerror = () => {
        imagen.onerror = null;
        imagen.src = 'img/cafe.png';
    };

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

    pie.appendChild(precio);
    contenido.append(categoria, nombre, descripcion, pie);
    tarjeta.append(imagen, contenido);

    return tarjeta;
}

function mostrarProductos(lista) {
    const grid = document.getElementById('grid-productos');
    if (!grid) return;

    grid.replaceChildren();

    if (lista.length === 0) {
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
        ? productosCargados
        : productosCargados.filter((producto) => producto.categoria === categoriaSeleccionada);

    mostrarProductos(filtrados);
}

async function cargarMenu() {
    const estado = document.getElementById('estado-menu');
    const grid = document.getElementById('grid-productos');

    if (estado) estado.textContent = 'Cargando menú…';

    try {
        const respuesta = await fetch('api/productos.php', {
            method: 'GET',
            headers: { Accept: 'application/json' },
            cache: 'no-store'
        });

        const resultado = await respuesta.json();
        if (!respuesta.ok) {
            throw new Error(resultado.error || 'No se pudo cargar el menú.');
        }
        if (!Array.isArray(resultado)) {
            throw new Error('El servidor devolvió una respuesta inesperada.');
        }

        productosCargados = resultado;
        mostrarProductos(productosCargados);
        if (estado) estado.textContent = productosCargados.length
            ? `${productosCargados.length} productos disponibles.`
            : 'Aún no hay productos registrados.';
    } catch (error) {
        if (grid) grid.replaceChildren();
        if (estado) estado.textContent = error.message || 'No se pudo conectar con el servidor.';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.btn-filtro').forEach((boton) => {
        boton.addEventListener('click', () => {
            filtrarMenu(boton.dataset.categoria, boton);
        });
    });

    const anio = document.getElementById('anio-actual');
    if (anio) anio.textContent = String(new Date().getFullYear());

    cargarMenu();
});
