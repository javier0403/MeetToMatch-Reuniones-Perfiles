document.addEventListener('DOMContentLoaded', function () {
    inicializarPanelPerfil();
    cargarCreativos();
});

function inicializarPanelPerfil() {
    const overlay = document.getElementById('perfil-overlay');
    const cerrarBtn = document.getElementById('cerrar-perfil-panel');

    if (overlay) {
        overlay.addEventListener('click', cerrarPanelPerfil);
    }

    if (cerrarBtn) {
        cerrarBtn.addEventListener('click', cerrarPanelPerfil);
    }

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
            cerrarPanelPerfil();
        }
    });
}

async function cargarCreativos() {
    try {
        const response = await fetch(`${window.API_URL_PHP}controller/get_creativos.php`);
        const data = await response.json();
        const listaContainer = document.getElementById('lista-creativos');
        const creativesGrid = listaContainer.querySelector('.creatives-grid');
        const cargando = document.querySelector('.cargando');

        if (cargando) cargando.remove();

        if (data.exito && data.creativos.length > 0) {
            data.creativos.forEach((creativo) => {
                const imgSrc = creativo.foto_perfil || 'Frontend/assets/default-profile.jpg';
                const descripcionCorta = recortarTexto(creativo.descripcion, 120);
                const card = document.createElement('div');

                card.className = 'creative-card';
                card.innerHTML = `
                    <div class="creative-image">
                        <img src="${imgSrc}" alt="${escaparHTML(creativo.nombre)} ${escaparHTML(creativo.apellido)}" loading="lazy">
                    </div>
                    <h3 class="creative-name">${escaparHTML(creativo.nombre)} ${escaparHTML(creativo.apellido)}</h3>
                    <p class="creative-role">${escaparHTML(creativo.titulo_profesional || 'Creativo')}</p>
                    <p class="creative-quote">"${escaparHTML(descripcionCorta)}"</p>
                    <button class="btn-perfil" type="button" data-id="${creativo.id_pcreativa}">Ver Perfil</button>
                `;

                card.querySelector('.btn-perfil').addEventListener('click', function () {
                    abrirPanelPerfil(creativo.id_pcreativa);
                });

                creativesGrid.appendChild(card);
            });

            if (typeof window.inicializarCarrusel === 'function') {
                window.inicializarCarrusel();
            }
        } else {
            listaContainer.innerHTML = '<div class="sin-resultados"><p>No se encontraron perfiles.</p></div>';
        }
    } catch (error) {
        console.error('Error al cargar creativos:', error);
        document.getElementById('lista-creativos').innerHTML = `
            <div class="sin-resultados">
                <p>Error al cargar creativos.</p>
            </div>
        `;
    }
}

async function abrirPanelPerfil(id) {
    const panel = document.getElementById('perfil-panel');
    const overlay = document.getElementById('perfil-overlay');
    const content = document.getElementById('perfil-panel-content');

    if (!panel || !overlay || !content) return;

    panel.classList.add('abierto');
    overlay.classList.add('visible');
    panel.setAttribute('aria-hidden', 'false');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('perfil-panel-activo');
    content.innerHTML = '<p class="perfil-panel-loading">Cargando perfil...</p>';

    try {
        const response = await fetch(`${window.API_URL_PHP}controller/get_perfil_creativo.php?id=${id}`);
        const data = await response.json();

        if (!data.exito) {
            content.innerHTML = `<p class="perfil-panel-error">${escaparHTML(data.error || 'No se pudo cargar el perfil.')}</p>`;
            return;
        }

        const perfil = data.perfil;
        const proyectos = await obtenerProyectosPerfil(perfil.id_pcreativa);
        renderizarPerfilPanel(perfil, proyectos);
    } catch (error) {
        console.error('Error al cargar el perfil:', error);
        content.innerHTML = '<p class="perfil-panel-error">Error de conexion al cargar el perfil.</p>';
    }
}

function cerrarPanelPerfil() {
    const panel = document.getElementById('perfil-panel');
    const overlay = document.getElementById('perfil-overlay');

    if (!panel || !overlay) return;

    panel.classList.remove('abierto');
    overlay.classList.remove('visible');
    panel.setAttribute('aria-hidden', 'true');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('perfil-panel-activo');
}

async function obtenerProyectosPerfil(idPerfil) {
    if (!idPerfil) return [];

    try {
        const response = await fetch(`${window.API_URL_PHP}controller/get_proyectos_creativo.php?id_pcreativa=${idPerfil}`);
        const data = await response.json();
        return data.exito ? data.proyectos : [];
    } catch (error) {
        console.error('Error al cargar proyectos del perfil:', error);
        return [];
    }
}

function renderizarPerfilPanel(perfil, proyectos) {
    const content = document.getElementById('perfil-panel-content');
    const imgSrc = perfil.foto_perfil || 'Frontend/assets/default-profile.jpg';
    const disponible = perfil.estado_perfil == 1;
    const fechaInicio = formatearFecha(perfil.startdate);
    const fechaFin = perfil.enddate ? formatearFecha(perfil.enddate) : 'Presente';

    content.innerHTML = `
        <div class="perfil-panel-header">
            <img src="${imgSrc}" alt="Foto de ${escaparHTML(perfil.nombre)} ${escaparHTML(perfil.apellido)}" class="perfil-panel-foto">
            <span class="perfil-panel-estado ${disponible ? 'disponible' : 'no-disponible'}">
                ${disponible ? 'Disponible' : 'No disponible'}
            </span>
            <h2 id="perfil-panel-title">${escaparHTML(perfil.nombre)} ${escaparHTML(perfil.apellido)}</h2>
            <p>${escaparHTML(perfil.titulo_profesional || 'Creativo')}</p>
        </div>

        <div class="perfil-panel-section">
            <h3>Descripci&oacute;n</h3>
            <p>${escaparHTML(perfil.descripcion || 'Sin descripcion disponible.')}</p>
        </div>

        <div class="perfil-panel-section">
            <h3>Experiencia</h3>
            <p class="perfil-panel-fecha">Desde ${fechaInicio} hasta ${fechaFin}</p>
            <p>${escaparHTML(perfil.experiencia || 'Sin experiencia registrada.')}</p>
        </div>

        <div class="perfil-panel-section">
            <h3>Proyectos</h3>
            ${renderizarProyectos(proyectos)}
        </div>
    `;
}

function renderizarProyectos(proyectos) {
    if (!proyectos.length) {
        return '<p>No hay proyectos disponibles.</p>';
    }

    return `
        <div class="perfil-panel-proyectos">
            ${proyectos.map((proyecto) => {
                const imgSrc = proyecto.imagen_base64
                    ? `data:image/jpeg;base64,${proyecto.imagen_base64}`
                    : 'Frontend/assets/default-project.jpg';

                return `
                    <article class="perfil-panel-proyecto">
                        <img src="${imgSrc}" alt="Imagen del proyecto ${escaparHTML(proyecto.titulo_proyecto || '')}">
                        <h4>${escaparHTML(proyecto.titulo_proyecto || 'Proyecto sin titulo')}</h4>
                    </article>
                `;
            }).join('')}
        </div>
    `;
}

function recortarTexto(texto, largoMaximo) {
    if (!texto) return '';
    return texto.length > largoMaximo ? `${texto.substring(0, largoMaximo)}...` : texto;
}

function formatearFecha(fecha) {
    if (!fecha) return 'No especificada';

    const fechaNormalizada = new Date(`${fecha}T00:00:00`);

    if (Number.isNaN(fechaNormalizada.getTime())) {
        return 'No especificada';
    }

    return fechaNormalizada.toLocaleDateString('es-CL', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

function escaparHTML(valor) {
    return String(valor ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
