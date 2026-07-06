function mostrarTarjetas(contactos, estadoFiltro = 'todos') {
  const tarjetasContainer = document.getElementById('tarjetas-container');
  tarjetasContainer.innerHTML = '';

  const filtrados = estadoFiltro === 'todos'
    ? contactos
    : contactos.filter(c => (c.estado || '') === estadoFiltro);

  filtrados.forEach((c) => {
    const card = document.createElement('div');
    card.className = 'contacto-card';
    const estado = c.estado || 'Sin estado';
    const estadoClass = estado.toLowerCase().replace(/\s+/g, '-');

    card.innerHTML = `
      <div class="estado-badge ${estadoClass}">${estado}</div>
      <div class="card-line"><span class="label">📛 Nombre:</span><span>${c.nombre}</span></div>
      <div class="card-line"><span class="label">📞 Teléfono:</span><span>${c.telefono || '-'}</span></div>
      <div class="card-line"><span class="label">✉️ Email:</span><span>${c.email || '-'}</span></div>
      <div class="card-line"><span class="label">📝 Descripción:</span><span>${c.descripcion || '-'}</span></div>
      <div class="card-line"><span class="label">📅 Desde:</span><span>${c.fechainicio || '-'}</span></div>
      <div class="card-line"><span class="label">📅 Hasta:</span><span>${c.fechatermino || '-'}</span></div>
      <div class="card-line"><span class="label">🎨 Creativo:</span><span>${(c.nombre_creativo || '-') + (c.apellido_creativo ? ' ' + c.apellido_creativo : '')}</span></div>
      <div class="card-actions">
        <button class="ver-mas-btn" onclick="verDetallesContacto(${c.id})">Ver más</button>
        <button class="reenviar-btn" onclick="reenviarCorreo(${c.id})">Reenviar Correo</button>
      </div>`;
    tarjetasContainer.appendChild(card);
  });


}


window.verDetallesContacto = function (idContacto) {
  fetch(`${urlRespuestas}?id_contacto=${idContacto}`)
    .then(res => res.json())
    .then(respuestas => mostrarModalDetalles(idContacto, respuestas))
    .catch(() => alert('Error al cargar los detalles'));
};

function mostrarModalDetalles(id_contacto, respuestas) {
  let html = `
    <div class="modal-header">
      <h2>Detalles del match</h2>
      <span class="close" onclick="cerrarModalDetalles()">&times;</span>
    </div>`;

  if (respuestas.length > 0) {
    respuestas.forEach(r => {
      html += `
        <div class="respuesta-item">
          <h3>Respuesta del creativo</h3>
          <p><strong>Fecha Opción 1:</strong> ${r.fecha_opcion_1 || 'No especificada'}</p>
          <p><strong>Fecha Opción 2:</strong> ${r.fecha_opcion_2 || 'No especificada'}</p>
          <p><strong>Fecha Opción 3:</strong> ${r.fecha_opcion_3 || 'No especificada'}</p>
          <p><strong>Modo de Contacto:</strong> ${r.modo_contacto}</p>
          ${r.modo_contacto === 'presencial' ? `<p><strong>Dirección:</strong> ${r.detalle_contacto}</p>` : ''}
          ${r.modo_contacto === 'videollamada' ? `<p><strong>Link:</strong> <a href="${r.link_videollamada}" target="_blank">${r.link_videollamada}</a></p>` : ''}
          ${r.modo_contacto === 'agente' ? `<p><strong>Tipo Apoyo:</strong> ${r.tipo_apoyo}</p>` : ''}
          <p><strong>Creado:</strong> ${r.creado_en}</p>
        </div>`;
    });
  } else {
    html += '<p>No hay respuestas registradas para este contacto.</p>';
  }

  // Botonera de notas
  html += `
    <div class="notas-actions" style="margin-top:12px; display:flex; gap:8px;">
      <button class="mc-btn-nota" onclick="window.verNotas(${id_contacto})">Ver notas</button>
      <button class="mc-btn-nota mc-btn-nota--sec" onclick="window.mcAddNota(${id_contacto})">Agregar nota</button>
    </div>
  `;

  modalDetallesContent.innerHTML = html;
  modalDetalles.style.display = 'flex';
}

window.cerrarModalDetalles = function () { modalDetalles.style.display = 'none'; };

// Notas: ver, crear/editar, eliminar (con JSON en backend)
window.verNotas = async function(id_contacto) {
  try {
    const r = await fetch(`${urlNotasGet}?id_contacto=${id_contacto}`);
    const d = await r.json();
    const notas = (d.exito && Array.isArray(d.notas)) ? d.notas : [];

    const lista = notas.map(n => `
      <div class="nota-item" style="border:1px solid #eee; border-radius:8px; padding:10px; margin-bottom:8px;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong>${n.titulo || '(Sin título)'}</strong>
          <div style="display:flex; gap:6px;">
            <button onclick="editarNota('${n.id}', ${id_contacto})">Editar</button>
            <button onclick="eliminarNota('${n.id}', ${id_contacto})">Eliminar</button>
          </div>
        </div>
        <div style="font-size:13px; opacity:.8;">${new Date(n.fecha).toLocaleString()}</div>
        <div style="margin-top:6px; white-space:pre-wrap;">${n.contenido || ''}</div>
      </div>
    `).join('') || '<div>No hay notas aún.</div>';

    modalDetallesContent.innerHTML = `
      <div class="modal-header">
        <h2>Notas del contacto</h2>
        <span class="close" onclick="cerrarModalDetalles()">&times;</span>
      </div>
      <div style="margin-top:10px;">${lista}</div>
      <div style="margin-top:12px; display:flex; gap:8px;">
        <button class="mc-btn-nota" onclick="mcAddNota(${id_contacto})">Agregar nota</button>
        <button class="mc-btn-nota mc-btn-nota--sec" onclick="verDetallesContacto(${id_contacto})">Volver a detalles</button>
      </div>
    `;
    modalDetalles.style.display = 'flex';
  } catch (e) {
    alert('Error al cargar notas');
  }
}

// Formulario popup bonito para crear/editar notas
function abrirNotaModal(id_contacto, nota) {
  let overlay = document.getElementById('nota-modal');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'nota-modal';
    overlay.className = 'nota-modal-overlay';
    document.body.appendChild(overlay);
  }
  const isEdit = !!(nota && nota.id);
  overlay.innerHTML = `
    <div class="nota-modal">
      <div class="nota-header">
        <h3>${isEdit ? 'Editar nota' : 'Nueva nota'}</h3>
        <span class="close" onclick="cerrarNotaModal()">&times;</span>
      </div>
      <form id="nota-form" class="nota-form">
        <input type="hidden" id="nota-id" value="${nota?.id || ''}">
        <div class="form-row">
          <label for="nota-titulo">Título</label>
          <input type="text" id="nota-titulo" required value="${nota?.titulo ? nota.titulo.replace(/"/g,'&quot;') : ''}">
        </div>
        <div class="form-row">
          <label for="nota-contenido">Contenido</label>
          <textarea id="nota-contenido" rows="5" required>${nota?.contenido || ''}</textarea>
        </div>
        <div class="form-actions">
          <button type="submit" class="mc-btn-nota">Guardar</button>
          <button type="button" class="mc-btn-nota mc-btn-nota--sec" onclick="cerrarNotaModal()">Cancelar</button>
        </div>
      </form>
    </div>
  `;
  overlay.style.display = 'flex';

  const form = document.getElementById('nota-form');
  form.onsubmit = function(e) {
    e.preventDefault();
    const fd = new FormData();
    fd.append('id_contacto', id_contacto);
    const id = document.getElementById('nota-id').value;
    const titulo = document.getElementById('nota-titulo').value.trim();
    const contenido = document.getElementById('nota-contenido').value.trim();
    if (id) fd.append('id', id);
    fd.append('titulo', titulo);
    fd.append('contenido', contenido);
    fetch(urlNotasSave, { method: 'POST', body: fd })
      .then(()=> { cerrarNotaModal(); verNotas(id_contacto); })
      .catch(()=> alert('Error al guardar nota'));
  };
}


window.eliminarNota = function(id, id_contacto) {
  if (!confirm('¿Eliminar esta nota?')) return;
  const fd = new FormData();
  fd.append('id_contacto', id_contacto);
  fd.append('id', id);
  fetch(urlNotasDelete, { method: 'POST', body: fd })
    .then(()=> verNotas(id_contacto))
    .catch(()=> alert('Error al eliminar nota'));
}

window.reenviarCorreo = async function(id_tarjeta) {
  if (!confirm('¿Deseas reenviar el correo al creativo de esta tarjeta?')) return;
  try {
    const fd = new FormData();
    fd.append('id_tarjeta', id_tarjeta);
    const r = await fetch(`${API}controller/reenviar_correo_creativo.php`, {
      method: 'POST',
      body: fd
    });
    const d = await r.json();
    if (d.exito) {
      alert('Correo reenviado correctamente ✅');
    } else {
      alert('Error: ' + (d.mensaje || 'No se pudo reenviar el correo ❌'));
    }
  } catch (err) {
    alert('Error de conexión con el servidor');
  }
}
