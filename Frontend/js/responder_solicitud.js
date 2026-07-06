let solicitudActual = null;
let perfilSolicitante = null;
let decisionSeleccionada = null;

document.addEventListener('DOMContentLoaded', function() {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    
    if (token) {
        cargarSolicitud(token);
    } else {
        mostrarError('Token no proporcionado');
    }
});

async function cargarSolicitud(token) {
    try {
        const response = await fetch(`${window.API_URL_PHP}controller/get_solicitud_por_token.php?token=${token}`);
        const data = await response.json();
        
        if (data.exito) {
            solicitudActual = data.solicitud;
            perfilSolicitante = data.perfil_solicitante;
            mostrarSolicitud(data.solicitud);
        } else {
            mostrarError(data.mensaje || 'Token inválido o expirado');
        }
    } catch (error) {
        console.error('Error al cargar solicitud:', error);
        mostrarError('Error de conexión');
    }
}

function mostrarSolicitud(solicitud) {
    const contenedor = document.getElementById('contenido-principal');
    
    contenedor.innerHTML = `
        <div class="solicitud-info">
            <h2 class="proyecto-titulo">${solicitud.titulo_proyecto}</h2>
            <p><strong>Descripción del proyecto:</strong> ${solicitud.descripcion_proyecto}</p>
            
            <div class="solicitante-info">
                <h3>Información del Solicitante</h3>
                <div class="info-item">
                    <span class="info-label">Nombre:</span>
                    ${solicitud.nombre} ${solicitud.apellido}
                </div>
                <div class="info-item">
                    <span class="info-label">Correo:</span>
                    ${solicitud.correo}
                </div>
                <div class="info-item">
                    <span class="info-label">Fecha:</span>
                    ${formatearFecha(solicitud.fecha_solicitud)}
                </div>
                
                <div class="motivacion">
                    <strong>Motivación para unirse al proyecto:</strong><br>
                    "${solicitud.descripcion}"
                </div>

                ${perfilSolicitante ? `
                    <button class="btn-ver-perfil" onclick="window.open('perfil_creativo.html?id=${perfilSolicitante.id_pcreativa}', '_blank')">
                        👤 Ver Perfil Completo
                    </button>
                ` : ''}
            </div>
        </div>
        
        <div class="respuesta-form">
            <h3>Tu Respuesta</h3>
            
            <div class="decision-buttons">
                <button class="btn-decision btn-aceptar" onclick="seleccionarDecision('aceptada')">
                    ✅ Aceptar Solicitud
                </button>
                <button class="btn-decision btn-rechazar" onclick="seleccionarDecision('rechazada')">
                    ❌ Rechazar Solicitud
                </button>
            </div>
            
            <form id="form-respuesta" onsubmit="enviarRespuesta(event)">
                <div class="form-group">
                    <label for="respuesta">Mensaje para el solicitante:</label>
                    <textarea 
                        id="respuesta" 
                        name="respuesta" 
                        placeholder="Escribe un mensaje explicando tu decisión..."
                        required
                    ></textarea>
                </div>
                
                <button type="submit" class="btn-enviar" disabled>
                    Enviar Respuesta
                </button>
            </form>
        </div>
    `;
}

function seleccionarDecision(decision) {
    decisionSeleccionada = decision;
    
    // Actualizar botones
    const botones = document.querySelectorAll('.btn-decision');
    botones.forEach(btn => btn.classList.remove('selected'));
    
    const botonSeleccionado = decision === 'aceptada' 
        ? document.querySelector('.btn-aceptar')
        : document.querySelector('.btn-rechazar');
    
    botonSeleccionado.classList.add('selected');
    
    // Habilitar botón de envío
    const btnEnviar = document.querySelector('.btn-enviar');
    btnEnviar.disabled = false;
    
    // Actualizar placeholder del textarea
    const textarea = document.getElementById('respuesta');
    if (decision === 'aceptada') {
        textarea.placeholder = 'Ej: ¡Bienvenido al proyecto! Me parece excelente tu propuesta y creo que puedes aportar mucho valor...';
    } else {
        textarea.placeholder = 'Ej: Gracias por tu interés. En esta ocasión hemos decidido no continuar con tu solicitud porque...';
    }
}

async function enviarRespuesta(e) {
    e.preventDefault();
    
    if (!decisionSeleccionada) {
        mostrarMensaje('Por favor, selecciona si aceptas o rechazas la solicitud', 'error');
        return;
    }
    
    const formData = new FormData(e.target);
    const respuesta = formData.get('respuesta');
    
    if (!respuesta.trim()) {
        mostrarMensaje('Por favor, escribe un mensaje para el solicitante', 'error');
        return;
    }
    
    const btnEnviar = document.querySelector('.btn-enviar');
    btnEnviar.disabled = true;
    btnEnviar.textContent = 'Enviando...';
    
    try {
        const urlParams = new URLSearchParams(window.location.search);
        const token = urlParams.get('token');
        
        const response = await fetch(`${window.API_URL_PHP}controller/procesar_respuesta_solicitud.php`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                token: token,
                decision: decisionSeleccionada,
                respuesta: respuesta
            })
        });
        
        const resultado = await response.json();
        
        if (resultado.exito) {
            mostrarExito(decisionSeleccionada);
        } else {
            mostrarMensaje(resultado.mensaje || 'Error al procesar la respuesta', 'error');
            btnEnviar.disabled = false;
            btnEnviar.textContent = 'Enviar Respuesta';
        }
    } catch (error) {
        console.error('Error:', error);
        mostrarMensaje('Error de conexión. Por favor, intenta nuevamente.', 'error');
        btnEnviar.disabled = false;
        btnEnviar.textContent = 'Enviar Respuesta';
    }
}

function mostrarExito(decision) {
    const contenedor = document.getElementById('contenido-principal');
    const mensaje = decision === 'aceptada' 
        ? '¡Solicitud aceptada exitosamente! El solicitante recibirá tu respuesta por correo.'
        : 'Solicitud rechazada. El solicitante recibirá tu respuesta por correo.';
    
    contenedor.innerHTML = `
        <div class="mensaje-exito">
            <h2>✅ Respuesta Enviada</h2>
            <p>${mensaje}</p>
            <p><small>Puedes cerrar esta ventana.</small></p>
        </div>
    `;
}

function mostrarError(mensaje) {
    const contenedor = document.getElementById('contenido-principal');
    contenedor.innerHTML = `
        <div class="token-invalido">
            <h2>❌ Error</h2>
            <p>${mensaje}</p>
            <p><small>Verifica que el enlace sea correcto y no haya expirado.</small></p>
        </div>
    `;
}

function mostrarMensaje(mensaje, tipo) {
    // Remover mensajes anteriores
    const mensajesAnteriores = document.querySelectorAll('.mensaje-exito, .mensaje-error');
    mensajesAnteriores.forEach(msg => msg.remove());
    
    // Crear nuevo mensaje
    const div = document.createElement('div');
    div.className = tipo === 'exito' ? 'mensaje-exito' : 'mensaje-error';
    div.innerHTML = `<p>${mensaje}</p>`;
    
    // Insertar al inicio del contenedor
    const contenedor = document.getElementById('contenido-principal');
    contenedor.insertBefore(div, contenedor.firstChild);
    
    // Auto-remover después de 5 segundos
    setTimeout(() => {
        div.remove();
    }, 5000);
}

function formatearFecha(fechaString) {
    const fecha = new Date(fechaString);
    return fecha.toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Funciones para el modal del perfil
function mostrarPerfilModal() {
    if (!perfilSolicitante) {
        alert('No se encontró información del perfil');
        return;
    }

    // Crear modal si no existe
    let modal = document.getElementById('modal-perfil');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-perfil';
        modal.className = 'modal-perfil';
        document.body.appendChild(modal);
    }

    // Crear contenido del modal
    const fotoSrc = perfilSolicitante.foto_perfil
        ? `data:image/jpeg;base64,${perfilSolicitante.foto_perfil}`
        : '../assets/default-profile.jpg';

    modal.innerHTML = `
        <div class="modal-perfil-content">
            <span class="modal-perfil-close" onclick="cerrarPerfilModal()">&times;</span>

            <div class="perfil-modal-header">
                <img src="${fotoSrc}" alt="Foto de perfil" class="perfil-modal-foto">
                <div class="perfil-modal-nombre">${perfilSolicitante.nombre} ${perfilSolicitante.apellido}</div>
                <div class="perfil-modal-titulo">${perfilSolicitante.titulo_profesional || 'Sin título especificado'}</div>
            </div>

            <div class="perfil-modal-section">
                <h4>Información de Contacto</h4>
                <p><strong>Correo:</strong> ${perfilSolicitante.correo}</p>
                ${perfilSolicitante.telefono ? `<p><strong>Teléfono:</strong> ${perfilSolicitante.telefono}</p>` : ''}
            </div>

            ${perfilSolicitante.descripcion ? `
                <div class="perfil-modal-section">
                    <h4>Descripción</h4>
                    <p>${perfilSolicitante.descripcion}</p>
                </div>
            ` : ''}

            ${perfilSolicitante.experiencia ? `
                <div class="perfil-modal-section">
                    <h4>Experiencia</h4>
                    <p>${perfilSolicitante.experiencia}</p>
                </div>
            ` : ''}

            ${perfilSolicitante.startdate ? `
                <div class="perfil-modal-section">
                    <h4>Disponibilidad</h4>
                    <p><strong>Desde:</strong> ${formatearFecha(perfilSolicitante.startdate)}</p>
                    ${perfilSolicitante.enddate ? `<p><strong>Hasta:</strong> ${formatearFecha(perfilSolicitante.enddate)}</p>` : ''}
                </div>
            ` : ''}
        </div>
    `;

    modal.style.display = 'block';

    // Cerrar modal al hacer clic fuera
    modal.onclick = function(event) {
        if (event.target === modal) {
            cerrarPerfilModal();
        }
    };
}

function cerrarPerfilModal() {
    const modal = document.getElementById('modal-perfil');
    if (modal) {
        modal.style.display = 'none';
    }
}
