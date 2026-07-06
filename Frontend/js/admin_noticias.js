document.addEventListener('DOMContentLoaded', () => {
  const API = window.API_URL_PHP;

  const $form = document.getElementById('form-noticia');
  const $id = document.getElementById('n-id');
  const $titulo = document.getElementById('n-titulo');
  const $texto = document.getElementById('n-texto');
  const $link = document.getElementById('n-link');
  const $imagen = document.getElementById('n-imagen');
  const $preview = document.getElementById('n-preview');
  const $activo = document.getElementById('n-activo');
  const $lista = document.getElementById('lista-noticias');
  const $btnCancelar = document.getElementById('btn-cancelar');
  const $contadorPalabras = document.getElementById('palabras-count');
  const $warningMessage = document.getElementById('warning-message');
  const $customAlert = document.getElementById('custom-alert');
  const $alertOverlay = document.getElementById('alert-overlay');
  const $alertMessage = document.getElementById('alert-message');
  const $alertOk = document.getElementById('alert-ok');

  // Mostrar vista previa al seleccionar una nueva imagen
$imagen.addEventListener('change', () => {
  const file = $imagen.files[0];
  if (!file) {
    $preview.style.display = 'none';
    $preview.src = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    $preview.src = reader.result;
    $preview.style.display = 'block';
  };
  reader.readAsDataURL(file);
});


  
  function contarPalabras(texto) {
    if (!texto.trim()) return 0;
    return texto.trim().split(/\s+/).length;
  }


  function mostrarAlerta(mensaje) {
    $alertMessage.textContent = mensaje;
    $alertOverlay.classList.add('show');
    $customAlert.classList.add('show');
  }

  
  function ocultarAlerta() {
    $alertOverlay.classList.remove('show');
    $customAlert.classList.remove('show');
  }

  
  function mostrarAdvertencia(mensaje, esError = false) {
    $warningMessage.textContent = mensaje;
    $warningMessage.className = `warning-message show ${esError ? 'error' : ''}`;

    // Auto-ocultar después de 5 segundos
    setTimeout(() => {
      $warningMessage.classList.remove('show');
    }, 5000);
  }

  
  function actualizarContador() {
    const palabras = contarPalabras($texto.value);
    $contadorPalabras.textContent = palabras;

    
    if (palabras <= 140) {
      $warningMessage.classList.remove('show');
    }

    // Cambiar color según límite
    const contador = document.getElementById('contador-palabras');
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

  
  function validarFormulario() {
    const palabras = contarPalabras($texto.value);
    if (palabras > 140) {
      const exceso = palabras - 140;
      mostrarAlerta(`El texto excede el límite de 140 palabras. Actualmente tiene ${palabras} palabras. Por favor, reduce ${exceso} palabra${exceso > 1 ? 's' : ''} antes de guardar.`);
      return false;
    }
    return true;
  }

  function limpiarForm() {
    $id.value = '';
    $titulo.value = '';
    $texto.value = '';
    $link.value = '';
    $imagen.value = '';
    $activo.checked = true;
    $btnCancelar.style.display = 'none';
    actualizarContador();
  }

  async function cargarNoticias() {
    $lista.innerHTML = '<div>Cargando...</div>';
    try {
      const r = await fetch(`${API}controller/get_noticias.php`);
      const d = await r.json();
      if (!d.exito) throw new Error('Error al listar');
      if (!Array.isArray(d.noticias)) throw new Error('Formato inválido');
      if (d.noticias.length === 0) { $lista.innerHTML = '<div>Sin noticias</div>'; return; }
      $lista.innerHTML = d.noticias.map(n => itemHTML(n)).join('');
    } catch (e) {
      $lista.innerHTML = '<div>Error de conexión</div>';
    }
  }

  function itemHTML(n) {
    const activaTxt = (n.activo === false) ? 'Inactiva' : 'Activa';
    return `
      <div style="border:1px solid #333; border-radius:8px; padding:12px; display:grid; gap:8px;">
        <div style="display:flex; gap:10px; align-items:center;">
          ${n.imagen ? `<img src="../${n.imagen}" alt="${n.titulo}" style="width:90px; height:60px; object-fit:cover; border-radius:6px;">` : ''}
          <div>
            <div style="font-weight:600;">${n.titulo}</div>
            <div style="font-size:12px; opacity:.7;">${new Date(n.fecha).toLocaleString()}</div>
            <div style="font-size:12px;">${activaTxt}</div>
          </div>
        </div>
        <div style="display:flex; gap:8px;">
          <button data-accion="editar" data-id="${n.id}">Editar</button>
          <button data-accion="eliminar" data-id="${n.id}">Eliminar</button>
        </div>
      </div>
    `;
  }

  $lista.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-accion]');
    if (!btn) return;
    const accion = btn.getAttribute('data-accion');
    const id = btn.getAttribute('data-id');

    if (accion === 'eliminar') {
      if (!confirm('¿Eliminar esta noticia?')) return;
      const fd = new FormData();
      fd.append('id', id);
      await fetch(`${API}controller/eliminar_noticia.php`, { method: 'POST', body: fd });
      cargarNoticias();
    } else if (accion === 'editar') {
      // cargar datos al formulario
      const r = await fetch(`${API}controller/get_noticias.php`);
      const d = await r.json();
      const lista = Array.isArray(d.noticias) ? d.noticias : [];
      const n = lista.find(x => String(x.id) === String(id));
      if (!n) return;
      $id.value = n.id;
      $titulo.value = n.titulo;
      $texto.value = n.texto;
      $link.value = n.link;
      $activo.checked = !(n.activo === false);

        //Mostrar imagen existente
      if (n.imagen) {
    // `n.imagen` ya viene como una ruta tipo "uploads/archivo.jpg"
    // Si tu backend devuelve otro campo (por ejemplo n.imagen_path), cámbialo aquí.
      const base = window.API_URL || '';
      const ruta = n.imagen.startsWith('http') ? n.imagen : `${base}${n.imagen}`;
        $preview.src = ruta;
        $preview.style.display = 'block';
      } else {
        $preview.style.display = 'none';
        $preview.src = '';
  }
      $btnCancelar.style.display = 'inline-block';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  $btnCancelar.addEventListener('click', limpiarForm);

  
  $alertOk.addEventListener('click', ocultarAlerta);
  $alertOverlay.addEventListener('click', ocultarAlerta);

  
  $texto.addEventListener('input', actualizarContador);
  $texto.addEventListener('paste', () => setTimeout(actualizarContador, 10));

  $form.addEventListener('submit', async (e) => {
    e.preventDefault();

    
    if (!validarFormulario()) {
      return;
    }

    const fd = new FormData();
    if ($id.value) fd.append('id', $id.value);
    fd.append('titulo', $titulo.value.trim());
    fd.append('texto', $texto.value.trim());
    fd.append('link', $link.value.trim());
    fd.append('activo', $activo.checked ? '1' : '0');
    if ($imagen.files[0]) fd.append('imagen', $imagen.files[0]);

    const url = $id.value ? `${API}controller/editar_noticia.php` : `${API}controller/crear_noticia.php`;
    await fetch(url, { method: 'POST', body: fd });

    limpiarForm();
    cargarNoticias();
  });

  cargarNoticias();

  
  actualizarContador();
});

