'use strict';

document.addEventListener('DOMContentLoaded', () => {
    const formulario = document.getElementById('form-registro-cliente');
    const mensaje = document.getElementById('mensaje-respuesta');
    const botonEnviar = document.getElementById('btn-registro');

    if (!formulario || !mensaje || !botonEnviar) return;

    formulario.addEventListener('submit', async (evento) => {
        evento.preventDefault();
        mensaje.textContent = '';
        mensaje.className = 'mensaje-formulario';

        if (!formulario.reportValidity()) return;

        const datos = {
            nombre: document.getElementById('nombre').value.trim(),
            telefono: document.getElementById('telefono').value.trim(),
            correo: document.getElementById('correo').value.trim(),
            direccion: document.getElementById('direccion').value.trim(),
            website: document.getElementById('sitio-web').value.trim()
        };

        botonEnviar.disabled = true;
        botonEnviar.textContent = 'Enviando…';

        try {
            const respuesta = await fetch('api/clientes.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json'
                },
                body: JSON.stringify(datos)
            });

            const resultado = await respuesta.json();
            if (!respuesta.ok) {
                throw new Error(resultado.error || 'No fue posible completar el registro.');
            }

            mensaje.classList.add('mensaje-exito');
            mensaje.textContent = resultado.mensaje || '¡Registro completado correctamente!';
            formulario.reset();
        } catch (error) {
            mensaje.classList.add('mensaje-error');
            mensaje.textContent = error.message || 'No se pudo conectar con el servidor. Inténtalo nuevamente.';
        } finally {
            botonEnviar.disabled = false;
            botonEnviar.textContent = 'Completar registro';
        }
    });
});
