document.addEventListener('DOMContentLoaded', () => {
  const API = window.API_URL_PHP;

  const tabNoticias = document.getElementById('tab-noticias');
  const contNoticias = document.getElementById('noticias-container');

  if (!tabNoticias || !contNoticias) return;

  const tarjetasContainer = document.getElementById('tarjetas-container');
  const tablaContainer = document.getElementById('tabla-container');
  const adminTablaContainer = document.getElementById('admin-tabla-container');
  const estadoPerfilesContainer = document.getElementById('estado-perfiles-container');

  tabNoticias.addEventListener('click', () => {
    tarjetasContainer.style.display = 'none';
    tablaContainer.style.display = 'none';
    adminTablaContainer.style.display = 'none';
    estadoPerfilesContainer.style.display = 'none';
    contNoticias.style.display = 'block';
    contNoticias.innerHTML = '';
    if (window.setActiveTab) window.setActiveTab(tabNoticias);
    renderPanel();
  });

  function renderPanel() {
    contNoticias.innerHTML = `
      <div class="noticias-admin">
        <h2>Gestión de Noticias</h2>
        <div class="noticias-grid">
          <div class="card formulario">
            <form id="form-noticia" enctype="multipart/form-data">
              <input type="hidden" id="n-id" />
              <div class="form-row">
                <label>Título</label>
                <input type="text" id="n-titulo" required />
              </div>
              <div class="form-row">
                <label>Texto</label>
                <textarea id="n-texto" rows="4" placeholder="Usa saltos de línea para separar párrafos" required maxlength="1000"></textarea>
                <div id="contador-palabras-panel" style="font-size: 12px; color: #666; margin-top: 5px;">
                  Palabras: <span id="palabras-count-panel">0</span>/140
                </div>
              </div>
              <div class="form-row">
                <label>Link</label>
                <input type="url" id="n-link" placeholder="https://..." required />
              </div>
              <div class="form-row">
                <label>Imagen</label>
                <input type="file" id="n-imagen" accept="image/*" />
              </div>
              <div class="form-row chk">
                <label><input type="checkbox" id="n-activo" checked> Activa</label>
              </div>
              <div class="form-actions">
                <button type="submit" class="btn-primary" id="btn-guardar">Guardar</button>
                <button type="button" class="btn-secondary" id="btn-cancelar" style="display:none;">Cancelar edición</button>
              </div>
              <!-- Mensaje de advertencia debajo del botón -->
              <div id="warning-message-panel" class="warning-message-panel"></div>
            </form>
          </div>
          <div class="card listado">
            <div class="table-responsive">
              <table class="tabla bonita">
                <thead>
                  <tr>
                    <th>Imagen</th>
                    <th>Título</th>
                    <th>Fecha</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody id="tbody-noticias">
                  <tr><td colspan="5">Cargando...</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <!-- Modal de alerta personalizada -->
      <div id="alert-overlay-panel" class="alert-overlay-panel"></div>
      <div id="custom-alert-panel" class="custom-alert-panel">
        <div style="display: flex; align-items: center; margin-bottom: 1rem;">
          <div style="width: 24px; height: 24px; margin-right: 10px; border-radius: 50%; background: #ff6b35; display: flex; align-items: center; justify-content: center; font-weight: bold; color: white; font-size: 14px;">!</div>
          <div style="font-weight: bold; color: #333; font-size: 1.1rem;">Límite de palabras excedido</div>
        </div>
        <div id="alert-message-panel" style="color: #666; line-height: 1.5; margin-bottom: 1.5rem;"></div>
        <div style="display: flex; gap: 10px; justify-content: flex-end;">
          <button id="alert-ok-panel" class="btn-primary">Entendido</button>
        </div>
      </div>
    `;

    inyectarEstilos();
    wiring();
    cargarNoticias();

    // Inicializar contador después de que se cargue el DOM
    setTimeout(() => {
      const $texto = document.getElementById('n-texto');
      const $contadorPalabras = document.getElementById('palabras-count-panel');
      if ($texto && $contadorPalabras) {
        const palabras = $texto.value.trim() ? $texto.value.trim().split(/\s+/).length : 0;
        $contadorPalabras.textContent = palabras;
      }
    }, 100);
  }

  function inyectarEstilos() {
    if (document.getElementById('noticias-admin-css')) return;

    // Inyectar CSS de alertas si no existe
    if (!document.querySelector('link[href*="alertas.css"]')) {
      const alertasCSS = document.createElement('link');
      alertasCSS.rel = 'stylesheet';
      alertasCSS.href = '../css/alertas.css';
      document.head.appendChild(alertasCSS);
    }

    const style = document.createElement('style');
    style.id = 'noticias-admin-css';
    style.textContent = `
      .noticias-admin { padding: 12px; }
      .noticias-grid { display: grid; grid-template-columns: 1fr 2fr; gap: 16px; }
      .card { background: #fff7f0; border: 2px solid #ff9800; border-radius: 12px; padding: 16px; box-shadow: 0 2px 8px rgba(255,152,0,0.10); }
      .form-row { display: grid; gap: 6px; margin-bottom: 10px; }
      .form-row input[type="text"], .form-row input[type="url"], .form-row textarea { border: 1px solid #ffe0b2; border-radius: 8px; padding: 8px; }
      .form-actions { display:flex; gap:10px; }
      .btn-primary { background:#ff9800; color:#fff; border:none; padding:8px 16px; border-radius:8px; cursor:pointer; font-weight:600; }
      .btn-secondary { background:#ff7043; color:#fff; border:none; padding:8px 16px; border-radius:8px; cursor:pointer; font-weight:600; }
      .tabla { width:100%; border-collapse: collapse; }
      .tabla th { background:#ff9800; color:#fff; text-align:left; padding:8px; }
      .tabla td { border-bottom:1px solid #ffe0b2; padding:8px; }
      .tabla img { width:80px; height:56px; object-fit:cover; border-radius:6px; border:1px solid #ffe0b2; }
      .table-responsive { overflow:auto; }
      @media (max-width: 900px) { .noticias-grid { grid-template-columns: 1fr; } }
    `;
    document.head.appendChild(style);
  }

  function wiring() {
    const $form = document.getElementById('form-noticia');
    const $id = document.getElementById('n-id');
    const $titulo = document.getElementById('n-titulo');
    const $texto = document.getElementById('n-texto');
    const $link = document.getElementById('n-link');
    const $imagen = document.getElementById('n-imagen');
    const $activo = document.getElementById('n-activo');
    const $cancelar = document.getElementById('btn-cancelar');
    const $tbody = document.getElementById('tbody-noticias');
    const $contadorPalabras = document.getElementById('palabras-count-panel');
    const $warningMessage = document.getElementById('warning-message-panel');
    const $customAlert = document.getElementById('custom-alert-panel');
    const $alertOverlay = document.getElementById('alert-overlay-panel');
    const $alertMessage = document.getElementById('alert-message-panel');
    const $alertOk = document.getElementById('alert-ok-panel');

    // Función para contar palabras
    function contarPalabras(texto) {
      if (!texto.trim()) return 0;
      return texto.trim().split(/\s+/).length;
    }

    // Función para mostrar alerta personalizada
    function mostrarAlerta(mensaje) {
      $alertMessage.textContent = mensaje;
      $alertOverlay.classList.add('show');
      $customAlert.classList.add('show');
    }

    // Función para ocultar alerta personalizada
    function ocultarAlerta() {
      $alertOverlay.classList.remove('show');
      $customAlert.classList.remove('show');
    }

    // Función para mostrar mensaje de advertencia debajo del botón
    function mostrarAdvertencia(mensaje, esError = false) {
      $warningMessage.textContent = mensaje;
      $warningMessage.className = `warning-message-panel show ${esError ? 'error' : ''}`;

      // Auto-ocultar después de 5 segundos
      setTimeout(() => {
        $warningMessage.classList.remove('show');
      }, 5000);
    }

    // Función para actualizar contador de palabras
    function actualizarContador() {
      const palabras = contarPalabras($texto.value);
      $contadorPalabras.textContent = palabras;

      // Limpiar mensaje de advertencia si está dentro del límite
      if (palabras <= 140) {
        $warningMessage.classList.remove('show');
      }

      // Cambiar color según límite
      const contador = document.getElementById('contador-palabras-panel');
      if (palabras > 140) {
        contador.style.color = '#ff0000';
        $contadorPalabras.style.fontWeight = 'bold';
        mostrarAdvertencia(`Excede el límite: ${palabras}/140 palabras. Reduce ${palabras - 140} palabras.`, true);
      } else if (palabras > 120) {
        contador.style.color = '#ff8800';
        $contadorPalabras.style.fontWeight = 'bold';
        mostrarAdvertencia(`Cerca del límite: ${palabras}/140 palabras. Quedan ${140 - palabras} palabras.`);
      } else {
        contador.style.color = '#666';
        $contadorPalabras.style.fontWeight = 'normal';
      }
    }

    // Función para validar antes de enviar
    function validarFormulario() {
      const palabras = contarPalabras($texto.value);
      if (palabras > 140) {
        const exceso = palabras - 140;
        mostrarAlerta(`El texto excede el límite de 140 palabras. Actualmente tiene ${palabras} palabras. Por favor, reduce ${exceso} palabra${exceso > 1 ? 's' : ''} antes de guardar.`);
        return false;
      }
      return true;
    }

    // Event listeners para alertas
    $alertOk.addEventListener('click', ocultarAlerta);
    $alertOverlay.addEventListener('click', ocultarAlerta);

    // Event listeners para el textarea
    $texto.addEventListener('input', actualizarContador);
    $texto.addEventListener('paste', () => setTimeout(actualizarContador, 10));

    $form.addEventListener('submit', async (e) => {
      e.preventDefault();

      // Validar antes de enviar
      if (!validarFormulario()) {
        return;
      }

      const btn = document.getElementById('btn-guardar');
      if (btn) { btn.disabled = true; btn.textContent = 'Guardando...'; }
      const fd = new FormData();
      if ($id.value) fd.append('id', $id.value);
      fd.append('titulo', $titulo.value.trim());
      fd.append('texto', $texto.value.trim());
      fd.append('link', $link.value.trim());
      fd.append('activo', $activo.checked ? '1' : '0');
      if ($imagen.files[0]) fd.append('imagen', $imagen.files[0]);
      const url = $id.value ? `${API}controller/editar_noticia.php` : `${API}controller/crear_noticia.php`;
      await fetch(url, { method: 'POST', body: fd });
      if (btn) { btn.disabled = false; btn.textContent = 'Guardar'; }
      $form.reset();
      $id.value = '';
      $cancelar.style.display = 'none';
      actualizarContador();
      cargarNoticias();
    });

    $cancelar.addEventListener('click', () => { $form.reset(); $id.value=''; $cancelar.style.display='none'; });

    $tbody.addEventListener('click', async (e) => {
      const btn = e.target.closest('button[data-accion]');
      if (!btn) return;
      const id = btn.getAttribute('data-id');
      const accion = btn.getAttribute('data-accion');
      if (accion === 'eliminar') {
        if (!confirm('¿Eliminar esta noticia?')) return;
        const fd = new FormData(); fd.append('id', id);
        await fetch(`${API}controller/eliminar_noticia.php`, { method:'POST', body: fd });
        cargarNoticias();
      }
      if (accion === 'editar') {
        const d = await (await fetch(`${API}controller/get_noticias.php`)).json();
        const lista = Array.isArray(d.noticias) ? d.noticias : [];
        const n = lista.find(x => String(x.id) === String(id));
        if (!n) return;
        $id.value = n.id;
        $titulo.value = n.titulo;
        $texto.value = n.texto;
        $link.value = n.link;
        $activo.checked = (n.activo != 0);
        document.getElementById('btn-cancelar').style.display = 'inline-block';
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  async function cargarNoticias() {
    const $tbody = document.getElementById('tbody-noticias');
    $tbody.innerHTML = '<tr><td colspan="5">Cargando...</td></tr>';
    try {
      const r = await fetch(`${API}controller/get_noticias.php`);
      const d = await r.json();
      if (!d.exito || !Array.isArray(d.noticias)) throw new Error('Error');
      if (d.noticias.length === 0) { $tbody.innerHTML = '<tr><td colspan="5">Sin noticias</td></tr>'; return; }
      $tbody.innerHTML = d.noticias.map(n => filaHTML(n)).join('');
    } catch (e) {
      $tbody.innerHTML = '<tr><td colspan="5">Error de conexión</td></tr>';
    }
  }

  function filaHTML(n) {
    const estado = (n.activo === 0) ? 'Inactiva' : 'Activa';
    const img = n.imagen_path ? `<img src="../${n.imagen_path}" alt="${n.titulo}">` : '';
    return `
      <tr>
        <td>${img}</td>
        <td>${n.titulo}</td>
        <td>${new Date(n.fecha).toLocaleString()}</td>
        <td>${estado}</td>
        <td>
          <button class="btn-primary" data-accion="editar" data-id="${n.id}">Editar</button>
          <button class="btn-secondary" data-accion="eliminar" data-id="${n.id}">Eliminar</button>
        </td>
      </tr>
    `;
  }
});

