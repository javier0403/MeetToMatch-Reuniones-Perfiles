function mostrarTabla(contactos, admin = false) {
// Fuerza repintado por valor inicial al cargar el módulo por si el DOM estaba listo

  const container = admin ? document.getElementById('admin-tabla-container') : document.getElementById('tabla-container');
  let html = `
    <table class="contactos-table">
      <thead><tr>
        <th>ID</th><th>Nombre</th><th>Teléfono</th><th>Email</th><th>Descripción</th>
        <th>Fecha inicio</th><th>Fecha término</th><th>Creativo</th><th>Estado</th>
      </tr></thead><tbody>`;

  contactos.forEach(c => {
    html += `<tr>
      <td>${c.id}</td>
      <td>${c.nombre}</td>
      <td>${c.telefono || '-'}</td>
      <td>${c.email || '-'}</td>
      <td>${c.descripcion || '-'}</td>
      <td>${c.fechainicio || '-'}</td>
      <td>${c.fechatermino || '-'}</td>
      <td>${(c.nombre_creativo || '-') + (c.apellido_creativo ? ' ' + c.apellido_creativo : '')}</td>
      <td>
        <select class="estado-select" data-id="${c.id}">
          ${[
            'Sin Estado', 'Contacto Inicial', 'Match Inicial',
            'Match Confirmado', 'Match Rechazado', 'Match Inactivo', 'Match Finalizado'
          ].map(e => `<option value="${e}" data-estado="${e}" ${c.estado === e ? 'selected' : ''}>${e}</option>`).join('')}
        </select>
      </td>
    </tr>`;
  });

  html += '</tbody></table>';
  container.innerHTML = html;

  // Función para aplicar colores según el estado (clase + estilo inline para que se vea siempre)
  function aplicarColorEstado(select) {
    // Quitar clases previas
    select.classList.remove('inicial', 'minicial', 'confirmado', 'rechazado', 'inactivo', 'finalizado');

    // Reset base
    select.style.background = '#e0f7e9';
    select.style.color = '#1b5e20';
    select.setAttribute('data-estado', '');

    const valor = select.value;
    if (valor === 'Sin Estado' || valor === '' || valor == null) {
      // Neutral
      select.style.background = '#eeeeee';
      select.style.color = '#424242';
      select.setAttribute('data-estado', 'Sin Estado');
    } else if (valor === 'Contacto Inicial') {
      select.classList.add('inicial');
      select.style.background = 'yellow';
      select.style.color = '#000';
      select.setAttribute('data-estado', 'Contacto Inicial');
    } else if (valor === 'Match Inicial') {
      select.classList.add('minicial');
      select.style.background = '#ff7300';
      select.style.color = '#fff';
      select.setAttribute('data-estado', 'Match Inicial');
    } else if (valor === 'Match Confirmado') {
      select.classList.add('confirmado');
      select.style.background = '#00ff08';
      select.style.color = '#000';
      select.setAttribute('data-estado', 'Match Confirmado');
    } else if (valor === 'Match Rechazado') {
      select.classList.add('rechazado');
      select.style.background = '#ff1100';
      select.style.color = '#fff';
      select.setAttribute('data-estado', 'Match Rechazado');
    } else if (valor === 'Match Inactivo') {
      select.classList.add('inactivo');
      select.style.background = '#000000';
      select.style.color = '#fff';
      select.setAttribute('data-estado', 'Match Inactivo');
    } else if (valor === 'Match Finalizado') {
      select.classList.add('finalizado');
      select.style.background = '#083ba8';
      select.style.color = '#fff';
      select.setAttribute('data-estado', 'Match Finalizado');
    }
  }

  document.querySelectorAll('.estado-select').forEach(select => {
    select.setAttribute('data-prev', select.value);
    // Color inicial al cargar
    aplicarColorEstado(select);

    // Reaplicar color cuando el select recibe foco (al abrir el desplegable)
    select.addEventListener('focus', function(){ aplicarColorEstado(this); });
    select.addEventListener('click', function(){ aplicarColorEstado(this); });

    select.addEventListener('change', function () {
      const id = this.getAttribute('data-id');
      const estado = this.value;
      const prev = this.getAttribute('data-prev');

      modalConfirm.style.display = 'flex';

      btnConfirm.onclick = () => {
        fetch(urlUpdateEstadoContacto, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, estado })
        })
          .then(res => res.json())
          .then(resp => {
            if (!resp.exito) {
              alert('Error al guardar el estado');
              this.value = prev;
            } else {
              this.setAttribute('data-prev', estado);
            
              aplicarColorEstado(this);
            }
            modalConfirm.style.display = 'none';
          })
          .catch(() => {
            alert('Error de red');
            this.value = prev;
            modalConfirm.style.display = 'none';
          });
      };

      btnCancel.onclick = () => {
        this.value = prev;
        modalConfirm.style.display = 'none';
      };
    });
  });
}
