const API_USUARIOS = 'api/usuarios.php';
const API_SOLICITUDES = 'api/solicitudes.php';
const STORAGE_USER_ID = 'poc_usuario_id';

function getUsuarioId() {
  return localStorage.getItem(STORAGE_USER_ID);
}

function setUsuarioId(id) {
  localStorage.setItem(STORAGE_USER_ID, String(id));
}

function limpiarSesionDemo() {
  localStorage.removeItem(STORAGE_USER_ID);
  window.location.href = 'registro.html';
}

function escapar(valor) {
  return String(valor ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function estadoClase(estado) {
  const normal = String(estado || '').toLowerCase();
  if (normal === 'aceptada') return 'status-aceptada';
  if (normal === 'rechazada') return 'status-rechazada';
  return 'status-pendiente';
}

async function apiGet(url) {
  const res = await fetch(url);
  return res.json();
}

async function apiSend(url, method, data) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return res.json();
}

async function cargarUsuarioActual() {
  const id = getUsuarioId();
  const label = document.getElementById('usuario-actual-label');

  if (!id) {
    if (label) label.textContent = 'Sin usuario';
    return null;
  }

  const data = await apiGet(`${API_USUARIOS}?id=${id}`);
  if (!data.exito) {
    localStorage.removeItem(STORAGE_USER_ID);
    if (label) label.textContent = 'Sin usuario';
    return null;
  }

  const usuario = data.usuario;
  if (label) label.textContent = `${usuario.nombre} ${usuario.apellido || ''}`.trim();
  return usuario;
}

function navbar() {
  return `
    <nav class="navbar navbar-expand-lg">
      <div class="container">
        <a class="navbar-brand fw-bold" href="index.html">
          <span class="brand-dot me-2"></span>Meet to Match POC
        </a>
        <button class="navbar-toggler bg-light" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="mainNav">
          <ul class="navbar-nav me-auto mb-2 mb-lg-0">
            <li class="nav-item"><a class="nav-link" href="index.html">Inicio</a></li>
            <li class="nav-item"><a class="nav-link" href="registro.html">Registro</a></li>
            <li class="nav-item"><a class="nav-link" href="participantes.html">Participantes</a></li>
            <li class="nav-item"><a class="nav-link" href="solicitudes.html">Solicitudes</a></li>
          </ul>
          <div class="d-flex align-items-center gap-2">
            <span class="navbar-text small">Usuario: <strong id="usuario-actual-label">...</strong></span>
            <button class="btn btn-sm btn-outline-light" type="button" onclick="limpiarSesionDemo()">Cambiar</button>
          </div>
        </div>
      </div>
    </nav>
  `;
}

function footer() {
  return `
    <footer class="footer">
      <div class="container py-4 d-flex flex-column flex-md-row justify-content-between align-items-center gap-3">
        <div>
          <a class="navbar-brand fw-bold d-inline-flex align-items-center gap-2" href="index.html">
            <span class="brand-dot"></span>Meet to Match POC
          </a>
          <p class="small text-white-50 mb-0 mt-1">Conecta asistentes, expositores y organizaciones durante el evento.</p>
        </div>
        <p class="small text-white-50 mb-0 mt-1">Prueba de concepto, sujeta a futuras modificaciones.</p>
      </div>
    </footer>
  `;
}

document.addEventListener('DOMContentLoaded', () => {
  const nav = document.getElementById('app-navbar');
  if (nav) nav.innerHTML = navbar();

  const footerEl = document.getElementById('app-footer');
  if (footerEl) footerEl.innerHTML = footer();

  cargarUsuarioActual();
});
