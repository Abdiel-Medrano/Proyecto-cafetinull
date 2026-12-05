'use strict';

// Controla únicamente la interacción del menú móvil; el diseño adaptable está en CSS.
document.addEventListener('DOMContentLoaded', () => {
    const encabezado = document.querySelector('.encabezado');
    const boton = document.querySelector('.menu-toggle');
    const navegacion = document.getElementById('nav-principal');

    if (!encabezado || !boton || !navegacion) return;

    const cerrarMenu = () => {
        encabezado.classList.remove('nav-abierto');
        boton.setAttribute('aria-expanded', 'false');
        boton.setAttribute('aria-label', 'Abrir menú de navegación');
        const icono = boton.querySelector('.menu-toggle-icon');
        if (icono) icono.textContent = '☰';
    };

    const alternarMenu = () => {
        const abierto = encabezado.classList.toggle('nav-abierto');
        boton.setAttribute('aria-expanded', String(abierto));
        boton.setAttribute('aria-label', abierto ? 'Cerrar menú de navegación' : 'Abrir menú de navegación');
        const icono = boton.querySelector('.menu-toggle-icon');
        if (icono) icono.textContent = abierto ? '✕' : '☰';
    };

    boton.addEventListener('click', alternarMenu);

    navegacion.addEventListener('click', (evento) => {
        if (evento.target.closest('a')) cerrarMenu();
    });

    document.addEventListener('click', (evento) => {
        if (!encabezado.contains(evento.target)) cerrarMenu();
    });

    document.addEventListener('keydown', (evento) => {
        if (evento.key === 'Escape') cerrarMenu();
    });

    window.addEventListener('resize', () => {
        if (window.matchMedia('(min-width: 769px)').matches) cerrarMenu();
    });
});
