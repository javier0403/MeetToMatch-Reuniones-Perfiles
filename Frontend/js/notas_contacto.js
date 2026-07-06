(function() {
  function el(id){ return document.getElementById(id); }

  // Abre el popup centrado con formulario (crear/editar)
  function abrirNotaModal(id_contacto, nota) {
    const overlay = el('nota-modal');
    if (!overlay) return alert('No se encontró el contenedor del modal de notas');

    const isEdit = !!(nota && nota.id);
    overlay.innerHTML = `
      <div class="nota-modal" role="dialog" aria-modal="true">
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
            <button type="submit" class="btn-nota">Guardar</button>
            <button type="button" class="btn-nota secundario" onclick="cerrarNotaModal()">Cancelar</button>
          </div>
        </form>
      </div>
    `;

    overlay.style.display = 'flex';

    
    overlay.onclick = (e) => { if (e.target === overlay) cerrarNotaModal(); };

    // Submit
    const form = el('nota-form');
    form.onsubmit = function(e){
      e.preventDefault();
      const fd = new FormData();
      fd.append('id_contacto', id_contacto);
      const id = el('nota-id').value;
      const titulo = el('nota-titulo').value.trim();
      const contenido = el('nota-contenido').value.trim();
      if (id) fd.append('id', id);
      fd.append('titulo', titulo);
      fd.append('contenido', contenido);
      fetch(window.urlNotasSave, { method: 'POST', body: fd })
        .then(()=> { cerrarNotaModal(); window.verNotas(id_contacto); })
        .catch(()=> alert('Error al guardar nota'));
    };
  }


  window.cerrarNotaModal = function(){ const ov = el('nota-modal'); if (ov) { ov.style.display='none'; ov.innerHTML=''; } };

  window.verNotas = async function(id_contacto){
    try {
      const r = await fetch(`${window.urlNotasGet}?id_contacto=${id_contacto}`);
      const d = await r.json();
      const notas = (d.exito && Array.isArray(d.notas)) ? d.notas : [];
      const lista = notas.map(n => `
        <div class="nota-item" style="border:1px solid #eee; border-radius:8px; padding:10px; margin-bottom:8px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <strong>${n.titulo || '(Sin título)'}</strong>
            <div style="display:flex; gap:6px;">
              <button class="mc-btn-nota" onclick="mcEditNota('${n.id}', ${id_contacto})">Editar</button>
              <button class="mc-btn-nota mc-btn-nota--sec" onclick="eliminarNota('${n.id}', ${id_contacto})">Eliminar</button>
            </div>
          </div>
          <div style="font-size:13px; opacity:.8;">${new Date(n.fecha).toLocaleString()}</div>
          <div style="margin-top:6px; white-space:pre-wrap;">${n.contenido || ''}</div>
        </div>
      `).join('') || '<div>No hay notas aún.</div>';

      const cont = window.modalDetallesContent;
      if (!cont) return;
      cont.innerHTML = `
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
      window.modalDetalles.style.display = 'flex';
    } catch (e) {
      alert('Error al cargar notas');
    }
  };

  window.agregarNota = function(id_contacto){ abrirNotaModal(id_contacto, null); };

  window.editarNota = async function(id, id_contacto){
    try {
      const r = await fetch(`${window.urlNotasGet}?id_contacto=${id_contacto}`);
      const d = await r.json();
      const nota = (d.notas || []).find(n => n.id === id);
      abrirNotaModal(id_contacto, nota || { id });
    } catch(e) { alert('Error al cargar la nota'); }
  };

  window.eliminarNota = function(id, id_contacto){
    if (!confirm('¿Eliminar esta nota?')) return;
    const fd = new FormData();
    fd.append('id_contacto', id_contacto);
    fd.append('id', id);
    fetch(window.urlNotasDelete, { method: 'POST', body: fd })
      .then(()=> window.verNotas(id_contacto))
      .catch(()=> alert('Error al eliminar nota'));
  };
})();

