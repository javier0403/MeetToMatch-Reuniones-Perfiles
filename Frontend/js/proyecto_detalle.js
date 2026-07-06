let imagenActual = 0;
let totalImagenes = 0;
let proyectoActual = null;

document.addEventListener('DOMContentLoaded', function () {
    const urlParams = new URLSearchParams(window.location.search);
    const proyectoId = urlParams.get('id');

    if (proyectoId) {
        cargarProyecto(proyectoId);
    } else {
        mostrarError('ID de proyecto no especificado');
    }
});

async function cargarProyecto(id) {
    try {
        const response = await fetch(`${window.API_URL_PHP}controller/get_proyecto.php?id=${id}`);
        const data = await response.json();

        if (data.exito) {
            mostrarProyecto(data.proyecto);
        } else {
            mostrarError(data.mensaje || 'No se encontró el proyecto.');
        }
    } catch (error) {
        console.error('Error al cargar el proyecto:', error);
        mostrarError('Error al cargar el proyecto.');
    }
}

function mostrarProyecto(proyecto) {
    proyectoActual = proyecto;
    const contenedor = document.getElementById('proyecto-contenido');

    const imagenesHTML = proyecto.imagenes && proyecto.imagenes.length > 0
        ? generarCarrusel(proyecto.imagenes)
        : '<div class="sin-imagenes">No hay imágenes disponibles para este proyecto</div>';


    const creativoHTML = generarTarjetaCreativo(proyecto);


    contenedor.innerHTML = `
        <div class="botones-header">
            <button class="btn-volver" onclick="volverAProyectos()">
                ← Volver a Proyectos
            </button>
            <button class="btn-unirse-proyecto" onclick="abrirModal()">
                🚀 Unirse al Proyecto
            </button>
        </div>

        <div class="proyecto-layout">
            <div class="proyecto-main">
                <div class="proyecto-header">
                    <h1 class="proyecto-titulo">${proyecto.titulo_proyecto}</h1>
                    <p class="proyecto-descripcion">${proyecto.descripcion}</p>
                </div>


                <div class="imagenes-seccion">
                    <h2 class="imagenes-titulo">Imágenes del Proyecto</h2>
                    ${imagenesHTML}
                </div>

                ${generarHitosTimeline(proyecto.hitos)}
                ${generarSeccionQPC(proyecto)}

                ${generarColaboradores('main', proyecto.colaboradores)}
            </div>

            <div class="proyecto-sidebar">
                ${creativoHTML}
                ${generarSpotifyPlayer(proyecto)}
            </div>
        </div>
    `;

    if (proyecto.imagenes && proyecto.imagenes.length > 0) {
        inicializarCarrusel(proyecto.imagenes);
    }
}

function generarTarjetaCreativo(proyecto) {
    if (!proyecto.creativo_nombre) {
        return '';
    }

    const fotoSrc = proyecto.foto_perfil_base64 || '../assets/default-profile.jpg';
    const nombreCompleto = `${proyecto.creativo_nombre} ${proyecto.creativo_apellido}`;

    return `
        <div class="creativo-seccion-sidebar">
            <h2 class="creativo-titulo-sidebar"></h2>
            <div class="creativo-card-sidebar" onclick="window.open('perfil_creativo.html?id=${proyecto.id_pcreativa}', '_blank')" style="cursor:pointer;">
                <div class="creativo-avatar-sidebar">
                    <img src="${fotoSrc}" alt="${nombreCompleto}" class="creativo-foto-sidebar">
                </div>
                <div class="creativo-info-sidebar">
                    <h3 class="creativo-nombre-sidebar">${nombreCompleto}</h3>
                    <p class="creativo-rol-sidebar">Responsable del proyecto</p>
                </div>
            </div>
        </div>
    `;
}

function generarSpotifyPlayer(proyecto) {
    if (!proyecto.spotify_url || proyecto.spotify_url.trim() === '') {
        return '';
    }

    return `
        <div class="spotify-seccion-sidebar">
            <h3 class="spotify-titulo">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
                </svg>
                Música del Proyecto
            </h3>
            <div class="spotify-player">
                ${proyecto.spotify_url}
            </div>
        </div>
    `;
}

function generarColaboradores(ubicacion, colaboradores) {
    if (!Array.isArray(colaboradores) || colaboradores.length === 0) return '';

    const items = colaboradores.map(c => {
        const foto = c.foto_perfil_base64 || '../assets/default-profile.jpg';
        const nombre = `${c.nombre} ${c.apellido}`.trim();
        return `
        <div class="colab-item" onclick="window.open('perfil_creativo.html?id=${c.id_pcreativa}', '_blank')" style="cursor:pointer;">
            <img class="colab-foto" src="${foto}" alt="${nombre}">
            <div class="colab-info">
                <p class="colab-nombre">${nombre}</p>
                <p class="colab-rol">Creativo</p>
            </div>
        </div>`;
    }).join('');

    if (ubicacion === 'sidebar') {
        return `
            <div class="colabs-seccion-sidebar">
                <h3 class="colabs-titulo">Colaboradores</h3>
                ${items}
            </div>
        `;
    }


    return `
        <div class="colabs-seccion-main">
            <h3 class="colabs-titulo-small">Colaboradores</h3>
            <div class="colabs-list-h">${items}</div>
        </div>
    `;
}
function generarHitosTimeline(hitos) {
    if (!hitos || hitos.length === 0) {
        return '';
    }

    const hitosHTML = hitos.map((hito, index) => {
        const fecha = new Date(hito.fecha_hito).toLocaleDateString('es-ES', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });


        let topPosition;
        let nombreCorto;

        if (hitos.length === 1) {
            topPosition = 50;
            nombreCorto = hito.nombre_hito;
        } else {
            const margen = 8;
            const espacioUtil = 100 - (margen * 2);
            topPosition = margen + (index / (hitos.length - 1)) * espacioUtil;
            nombreCorto = hito.nombre_hito;
        }

        const lado = (index % 2 === 0) ? 'left' : 'right';
        return `
            <div class="hito-item ${lado}"
                 data-tooltip="${hito.descripcion_hito || 'Sin descripción'}"
                 style="top: ${topPosition}%; left: 50%">
                <div class="hito-punto"></div>
                <div class="hito-contenido">
                    <div class="hito-nombre" title="${hito.nombre_hito}">${nombreCorto}</div>
                    <div class="hito-fecha">${fecha}</div>
                </div>
            </div>
        `;
    }).join('');


    const claseContainer = hitos.length > 5 ? 'timeline-container vertical muchos-hitos' : 'timeline-container vertical';
    const alturaPx = Math.max(400, hitos.length * 140);

    return `
        <div class="hitos-seccion">
            <h2 class="hitos-titulo">🎯 Hitos del Proyecto</h2>
            <div class="${claseContainer}" style="height: ${alturaPx}px;">
                <div class="timeline-line"></div>
                ${hitosHTML}
            </div>
        </div>
    `;
}

function generarSeccionQPC(p) {
    const que = (p.que_hacemos || '').trim();
    const porque = (p.por_que_lo_hacemos || '').trim();
    const como = (p.como_lo_hacemos || '').trim();

    if (!que && !porque && !como) return '';

    const cards = [];
    if (que) {
        cards.push(`
            <div class="qpc-card qpc-que">
                <h3>Qué hacemos</h3>
                <p>${que}</p>
            </div>
        `);
    }
    if (porque) {
        cards.push(`
            <div class="qpc-card qpc-por-que">
                <h3>Por qué lo hacemos</h3>
                <p>${porque}</p>
            </div>
        `);
    }
    if (como) {
        cards.push(`
            <div class="qpc-card qpc-como">
                <h3>Cómo lo hacemos</h3>
                <p>${como}</p>
            </div>
        `);
    }

    return `
        <div class="que-por-que-como">
            <div class="qpc-grid">
                ${cards.join('')}
            </div>
        </div>`;
}

function generarCarrusel(imagenes) {
    totalImagenes = imagenes.length;

    if (totalImagenes === 0) {
        return '<div class="sin-imagenes">No hay imágenes disponibles</div>';
    }

    const imagenesHTML = imagenes.map((imagen, index) => `
        <div class="carrusel-imagen ${index === 0 ? 'activa' : ''}" data-index="${index}">
            <img src="data:image/jpeg;base64,${imagen.imagen_base64}" alt="Imagen del proyecto ${index + 1}">
        </div>
    `).join('');

    const indicadoresHTML = imagenes.map((_, index) => `
        <div class="indicador ${index === 0 ? 'activo' : ''}" data-index="${index}" onclick="irAImagen(${index})"></div>
    `).join('');

    return `
        <div class="carrusel-container">
            <div class="carrusel">
                ${imagenesHTML}
                ${totalImagenes > 1 ? `
                    <button class="carrusel-controles btn-anterior" onclick="imagenAnterior()">‹</button>
                    <button class="carrusel-controles btn-siguiente" onclick="imagenSiguiente()">›</button>
                ` : ''}
            </div>
            ${totalImagenes > 1 ? `
                <div class="carrusel-indicadores">
                    ${indicadoresHTML}
                </div>
                <div class="contador-imagenes">
                    <span id="imagen-actual">1</span> / ${totalImagenes}
                </div>
            ` : ''}
        </div>
    `;
}

function inicializarCarrusel(imagenes) {
    totalImagenes = imagenes.length;
    imagenActual = 0;

    // Auto-avanzar cada 5 segundos si hay más de una imagen
    if (totalImagenes > 1) {
        setInterval(() => {
            imagenSiguiente();
        }, 5000);
    }
}

function imagenSiguiente() {
    if (totalImagenes <= 1) return;

    imagenActual = (imagenActual + 1) % totalImagenes;
    actualizarCarrusel();
}

function imagenAnterior() {
    if (totalImagenes <= 1) return;

    imagenActual = (imagenActual - 1 + totalImagenes) % totalImagenes;
    actualizarCarrusel();
}

function irAImagen(index) {
    if (index >= 0 && index < totalImagenes) {
        imagenActual = index;
        actualizarCarrusel();
    }
}

function actualizarCarrusel() {
    // Actualizar imágenes
    const imagenes = document.querySelectorAll('.carrusel-imagen');
    imagenes.forEach((img, index) => {
        img.classList.toggle('activa', index === imagenActual);
    });

    // Actualizar indicadores
    const indicadores = document.querySelectorAll('.indicador');
    indicadores.forEach((indicador, index) => {
        indicador.classList.toggle('activo', index === imagenActual);
    });

    // Actualizar contador
    const contadorActual = document.getElementById('imagen-actual');
    if (contadorActual) {
        contadorActual.textContent = imagenActual + 1;
    }
}

function volverAProyectos() {
    window.location.href = 'lista_proyectos.html';
}

function mostrarError(mensaje) {
    const contenedor = document.getElementById('proyecto-contenido');
    contenedor.innerHTML = `<p class="error">${mensaje}</p>`;
}

// Variables para alertas personalizadas
let correoValidado = false;

// Funciones para alertas personalizadas
function mostrarAlerta(titulo, mensaje) {
    const alertTitle = document.getElementById('alert-title');
    const alertMessage = document.getElementById('alert-message');
    const alertOverlay = document.getElementById('alert-overlay');
    const customAlert = document.getElementById('custom-alert');

    alertTitle.textContent = titulo;
    alertMessage.textContent = mensaje;
    alertOverlay.classList.add('show');
    customAlert.classList.add('show');
}

function ocultarAlerta() {
    const alertOverlay = document.getElementById('alert-overlay');
    const customAlert = document.getElementById('custom-alert');
    alertOverlay.classList.remove('show');
    customAlert.classList.remove('show');
}

// Funciones para el modal de unirse al proyecto
function abrirModal() {
    // Abrimos primero el pop-up de verificación de perfil
    const modalCheck = document.getElementById('modal-perfil-check');
    modalCheck.classList.add('show');
    document.body.style.overflow = 'hidden';
}

function continuarSeleccionPerfil() {
    const seleccion = document.querySelector('input[name="tienePerfil"]:checked');
    if (!seleccion) {
        mostrarMensaje('Selecciona una opción para continuar', 'error', '#modal-perfil-check');
        return;
    }

    if (seleccion.value === 'si') {
        // Ir al flujo actual (formulario directo) - aquí se validará el correo
        const modalCheck = document.getElementById('modal-perfil-check');
        modalCheck.classList.remove('show');
        const modalUnirse = document.getElementById('modal-unirse');
        modalUnirse.classList.add('show');

        // Configurar validación de correo en tiempo real
        configurarValidacionCorreo();
    } else {
        // Abrir modal "sin perfil"
        const modalCheck = document.getElementById('modal-perfil-check');
        modalCheck.classList.remove('show');
        const modalSinPerfil = document.getElementById('modal-sin-perfil');
        modalSinPerfil.classList.add('show');
    }
}

// Función para configurar validación de correo en tiempo real
function configurarValidacionCorreo() {
    const correoInput = document.getElementById('correo');
    const validationDiv = document.getElementById('correo-validation');

    if (!correoInput || !validationDiv) return;

    let timeoutId;

    correoInput.addEventListener('input', function() {
        clearTimeout(timeoutId);
        correoValidado = false;
        validationDiv.classList.remove('show');

        const correo = this.value.trim();
        if (correo && correo.includes('@')) {
            timeoutId = setTimeout(() => {
                validarCorreoEnBaseDatos(correo);
            }, 800); // Esperar 800ms después de que el usuario deje de escribir
        }
    });
}

// Función para validar correo en la base de datos
async function validarCorreoEnBaseDatos(correo) {
    const validationDiv = document.getElementById('correo-validation');

    try {
        const response = await fetch(`${window.API_URL_PHP}controller/validar_correo_perfil.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ correo: correo })
        });

        const resultado = await response.json();

        if (resultado.exito) {
            if (resultado.existe) {
                // Correo encontrado - mostrar mensaje de éxito
                validationDiv.textContent = `✓ Perfil encontrado: ${resultado.perfil.nombre} ${resultado.perfil.apellido}`;
                validationDiv.className = 'warning-message show';
                validationDiv.style.background = '#d4edda';
                validationDiv.style.borderColor = '#c3e6cb';
                validationDiv.style.color = '#155724';
                correoValidado = true;
            } else {
                // Correo no encontrado - mostrar advertencia
                validationDiv.textContent = '⚠️ Este correo no está registrado como perfil creativo';
                validationDiv.className = 'warning-message show error';
                correoValidado = false;
            }
        }
    } catch (error) {
        console.error('Error al validar correo:', error);
        validationDiv.textContent = '⚠️ Error al validar el correo';
        validationDiv.className = 'warning-message show error';
        correoValidado = false;
    }
}

function cerrarModal() {
    const modalUnirse = document.getElementById('modal-unirse');
    const modalCheck = document.getElementById('modal-perfil-check');
    const modalSinPerfil = document.getElementById('modal-sin-perfil');
    if (modalUnirse) modalUnirse.classList.remove('show');
    if (modalCheck) modalCheck.classList.remove('show');
    if (modalSinPerfil) modalSinPerfil.classList.remove('show');
    document.body.style.overflow = 'auto';

    // Limpiar formularios
    const formUnirse = document.getElementById('form-unirse');
    if (formUnirse) formUnirse.reset();
    const formSP = document.getElementById('form-sin-perfil');
    if (formSP) formSP.reset();

    // Limpiar mensajes
    const mensajes = document.querySelectorAll('.mensaje-exito, .mensaje-error');
    mensajes.forEach(msg => msg.remove());
}

// Cerrar modal al hacer clic fuera
document.addEventListener('click', function(e) {
    const modalUnirse = document.getElementById('modal-unirse');
    const modalCheck = document.getElementById('modal-perfil-check');
    const modalSP = document.getElementById('modal-sin-perfil');
    if (e.target === modalUnirse || e.target === modalCheck || e.target === modalSP) {
        cerrarModal();
    }
});

// Manejar envío del formulario SIN PERFIL y configurar alertas
document.addEventListener('DOMContentLoaded', function() {
    const formSP = document.getElementById('form-sin-perfil');
    if (formSP) {
        formSP.addEventListener('submit', enviarSinPerfil);
    }

    // Configurar event listeners para alertas
    const alertOk = document.getElementById('alert-ok');
    const alertOverlay = document.getElementById('alert-overlay');

    if (alertOk) {
        alertOk.addEventListener('click', ocultarAlerta);
    }

    if (alertOverlay) {
        alertOverlay.addEventListener('click', ocultarAlerta);
    }
});

async function enviarSinPerfil(e) {
    e.preventDefault();
    if (!proyectoActual) {
        mostrarMensaje('Error: No se ha cargado el proyecto', 'error', '#modal-sin-perfil');
        return;
    }
    const form = e.target;
    const datos = {
        id_proyecto: proyectoActual.id_proyectos,
        nombre_completo: form.nombre_completo.value.trim(),
        correo: form.correo.value.trim(),
        referencia: form.referencia.value.trim(),
        rol: (form.rol.value || '').trim(),
        desea_contacto: form.desea_contacto.value
    };

    if (!datos.nombre_completo || !datos.correo || !datos.rol || (datos.desea_contacto !== '1' && datos.desea_contacto !== '0')) {
        mostrarMensaje('Completa los campos obligatorios', 'error', '#modal-sin-perfil');
        return;
    }

    const btn = form.querySelector('.btn-enviar');
    if (btn) { btn.disabled = true; btn.textContent = 'Enviando...'; }

    try {
        const resp = await fetch(`${window.API_URL_PHP}controller/solicitar_union_sin_perfil.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(datos)
        });
        const r = await resp.json();
        if (r.exito) {
            mostrarMensaje('¡Enviado! Te contactaremos si eres seleccionado.', 'exito', '#modal-sin-perfil');
            setTimeout(() => { cerrarModal(); }, 2500);
        } else {
            mostrarMensaje(r.mensaje || 'No se pudo enviar', 'error', '#modal-sin-perfil');
        }
    } catch (err) {
        mostrarMensaje('Error de conexión. Intenta nuevamente.', 'error', '#modal-sin-perfil');
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Enviar'; }
    }
}

// Manejar envío del formulario
document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('form-unirse');
    if (form) {
        form.addEventListener('submit', enviarSolicitud);
    }
});

async function enviarSolicitud(e) {
    e.preventDefault();

    if (!proyectoActual) {
        mostrarMensaje('Error: No se ha cargado la información del proyecto', 'error', '#modal-unirse');
        return;
    }

    const formData = new FormData(e.target);
    const datos = {
        id_proyecto: proyectoActual.id_proyectos,
        nombre: formData.get('nombre'),
        apellido: formData.get('apellido'),
        correo: formData.get('correo'),
        descripcion: formData.get('descripcion')
    };

    // Validar campos
    if (!datos.nombre || !datos.apellido || !datos.correo || !datos.descripcion) {
        mostrarMensaje('Por favor, completa todos los campos obligatorios', 'error', '#modal-unirse');
        return;
    }

    // Validar que el correo esté registrado como perfil creativo
    if (!correoValidado) {
        mostrarAlerta(
            'Correo no registrado',
            'El correo electrónico que ingresaste no está registrado como perfil creativo en nuestra plataforma. Para unirte a este proyecto necesitas tener un perfil creativo activo. Por favor, dirigite a la opción "No tengo perfil".'
        );
        return;
    }

    // Deshabilitar botón de envío (solo dentro del formulario actual)
    const btnEnviar = e.target.querySelector('.btn-enviar');
    if (btnEnviar) {
        btnEnviar.disabled = true;
        btnEnviar.textContent = 'Enviando...';
    }

    try {
        const response = await fetch(`${window.API_URL_PHP}controller/solicitar_union_proyecto.php`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(datos)
        });

        const resultado = await response.json();

        if (resultado.exito) {
            mostrarMensaje('¡Solicitud enviada exitosamente! El dueño del proyecto recibirá tu solicitud por correo.', 'exito', '#modal-unirse');
            setTimeout(() => {
                cerrarModal();
            }, 3000);
        } else {
            mostrarMensaje(resultado.mensaje || 'Error al enviar la solicitud', 'error', '#modal-unirse');
        }
    } catch (error) {
        mostrarMensaje('Error de conexión. Por favor, intenta nuevamente.', 'error', '#modal-unirse');
    } finally {
        // Rehabilitar botón
        const btnEnviar = e.target.querySelector('.btn-enviar');
        if (btnEnviar) {
            btnEnviar.disabled = false;
            btnEnviar.textContent = 'Enviar Solicitud';
        }
    }
}

function mostrarMensaje(mensaje, tipo, scopeSelector) {
    const scope = scopeSelector ? document.querySelector(scopeSelector) : document;

    // Remover mensajes anteriores dentro del scope
    const mensajesAnteriores = scope.querySelectorAll('.mensaje-exito, .mensaje-error');
    mensajesAnteriores.forEach(msg => msg.remove());

    // Crear nuevo mensaje
    const div = document.createElement('div');
    div.className = tipo === 'exito' ? 'mensaje-exito' : 'mensaje-error';
    div.textContent = mensaje;

    // Insertar antes de los botones dentro del scope correcto
    const modalButtons = scope.querySelector('.modal-buttons');
    if (modalButtons && modalButtons.parentNode) {
        modalButtons.parentNode.insertBefore(div, modalButtons);
    }
}
