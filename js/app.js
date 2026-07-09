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
            <button class="btn btn-sm btn-outline-info" type="button" onclick="mostrarMiQR()" id="btn-mi-qr" style="display: none;">Mi QR</button>
            <button class="btn btn-sm btn-outline-warning" type="button" onclick="abrirEscanerQR()">Escanear</button>
            <span class="navbar-text small">Usuario: <strong id="usuario-actual-label">...</strong></span>
            <button class="btn btn-sm btn-outline-light" type="button" onclick="limpiarSesionDemo()">Cambiar</button>
          </div>
        </div>
      </div>
    </nav>
  `;
}

<<<<<<< HEAD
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
=======
function inyectarModalesQR() {
  const container = document.getElementById('qr-modals-container');
  if (!container) return;

  container.innerHTML = `
    <!-- Modal para mostrar Mi QR -->
    <div class="modal fade" id="miQrModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered modal-sm">
        <div class="modal-content">
          <div class="modal-header border-0 pb-0">
            <h5 class="modal-title w-100 text-center">Mi código QR</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body text-center pb-4">
            <p class="small text-muted mb-3">Muestra este código para que otros vean tu perfil.</p>
            <div id="mi-qr-code" class="d-flex justify-content-center bg-white p-3 rounded shadow-sm d-inline-block"></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal para Escanear QR -->
    <div class="modal fade" id="escanearQrModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header border-0">
            <h5 class="modal-title">Escanear código QR</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body p-0">
            <div id="qr-reader" style="width:100%"></div>
          </div>
          <div class="modal-footer border-0 justify-content-center">
            <p class="small text-muted mb-0">Apunta la cámara al código QR de otro participante.</p>
          </div>
        </div>
      </div>
    </div>
  `;
}

let qrcodeObj = null;
let html5QrcodeScanner = null;

function mostrarMiQR() {
  const id = getUsuarioId();
  if (!id) {
    alert("Debes estar registrado para tener un QR.");
    return;
  }

  // Build the URL to my profile
  const urlBase = window.location.href.split('/').slice(0, -1).join('/');
  const profileUrl = `${urlBase}/participantes.html?ver_perfil=${id}`;

  const qrContainer = document.getElementById('mi-qr-code');
  qrContainer.innerHTML = ''; // clear previous

  qrcodeObj = new QRCode(qrContainer, {
    text: profileUrl,
    width: 200,
    height: 200,
    colorDark: "#000000",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.H
  });

  const modal = new bootstrap.Modal(document.getElementById('miQrModal'));
  modal.show();
}

function abrirEscanerQR() {
  const modalEl = document.getElementById('escanearQrModal');
  const modal = new bootstrap.Modal(modalEl);
  
  modalEl.addEventListener('hidden.bs.modal', function () {
    if (html5QrcodeScanner) {
      html5QrcodeScanner.clear().catch(e => console.error("Failed to clear scanner", e));
      html5QrcodeScanner = null;
    }
  }, { once: true });

  modal.show();

  // Initialize after modal is shown to ensure width is calculated
  setTimeout(() => {
    html5QrcodeScanner = new Html5QrcodeScanner(
      "qr-reader", { fps: 10, qrbox: {width: 250, height: 250} }, false);
    
    html5QrcodeScanner.render((decodedText, decodedResult) => {
      // on success
      html5QrcodeScanner.clear();
      modal.hide();
      window.location.href = decodedText;
    }, (error) => {
      // ignore errors while scanning
    });
  }, 200);
}

document.addEventListener('DOMContentLoaded', () => {
  const nav = document.getElementById('app-navbar');
  if (nav) nav.innerHTML = navbar();
  inyectarModalesQR();
  cargarUsuarioActual().then(u => {
    if (u) {
      const btnQR = document.getElementById('btn-mi-qr');
      if (btnQR) btnQR.style.display = 'inline-block';
    }
  });
>>>>>>> Feature/fcofre/2026/07/08/funcionalidad-qr
});
