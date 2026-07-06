<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header('Content-Type: application/json');

// Evitar que avisos/advertencias rompan el JSON
error_reporting(E_ALL);
ini_set('display_errors', 0);



use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

// Conexión y carga de .env (conexion.php ya gestiona vendor/autoload y Dotenv)
require_once __DIR__ . '/../models/conexion.php';

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit(); }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); echo json_encode(['exito'=>false,'mensaje'=>'Método no permitido']); exit(); }

$data = json_decode(file_get_contents('php://input'), true);
$required = ['id_proyecto','nombre_completo','correo','rol','desea_contacto'];
foreach ($required as $c) { if (!isset($data[$c]) || $data[$c] === '') { echo json_encode(['exito'=>false,'mensaje'=>"Falta el campo requerido: $c"]); exit(); } }

$id_proyecto = (int)$data['id_proyecto'];
$nombre_completo = trim($data['nombre_completo']);
$correo = trim($data['correo']);
$referencia = isset($data['referencia']) ? trim($data['referencia']) : null;
$rol = trim($data['rol']);
$desea_contacto = (int)$data['desea_contacto'] === 1 ? 1 : 0;

try {
    // Validaciones básicas
    if (!filter_var($correo, FILTER_VALIDATE_EMAIL)) { echo json_encode(['exito'=>false,'mensaje'=>'Correo inválido']); exit(); }
    if (!in_array($rol, ['creativo','agente_creativo','explorador'])) { echo json_encode(['exito'=>false,'mensaje'=>'Rol inválido']); exit(); }
    // Verificar proyecto
    $stmtP = $conn->prepare("SELECT id_proyectos, titulo_proyecto, id_pcreativa, descripcion FROM proyectos WHERE id_proyectos = ?");
    $stmtP->execute([$id_proyecto]);
    $proyecto = $stmtP->fetch(PDO::FETCH_ASSOC);
    if (!$proyecto) { echo json_encode(['exito'=>false,'mensaje'=>'Proyecto no encontrado']); exit(); }

    // 1) Guardar en solicitudes_sin_perfil
    $stmtIns = $conn->prepare("INSERT INTO solicitudes_sin_perfil (id_proyecto, nombre_completo, correo, referencia, rol, desea_contacto) VALUES (?, ?, ?, ?, ?, ?)");
    $stmtIns->execute([$id_proyecto, $nombre_completo, $correo, $referencia, $rol, $desea_contacto]);

    // 2) Crear una solicitud_proyecto mínima para que el dueño pueda ACEPTAR/RECHAZAR vía token
    $nombrePartes = preg_split('/\s+/', $nombre_completo, -1, PREG_SPLIT_NO_EMPTY);
    $nombre = $nombrePartes[0] ?? $nombre_completo;
    $apellido = count($nombrePartes) > 1 ? trim(implode(' ', array_slice($nombrePartes, 1))) : '';

    // Verificar esquema (compatibilidad con columnas opcionales)
    $dbName = $conn->query('SELECT DATABASE()')->fetchColumn();
    $stmtCol = $conn->prepare("SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'solicitudes_proyecto' AND COLUMN_NAME = 'id_creativo_solicitante'");
    $stmtCol->execute([$dbName]);
    $tieneColumnaCreativo = $stmtCol->fetchColumn() > 0;

    $descripcion = 'Interés sin perfil (' . $rol . '). ' . ($referencia ? ('Referencia: ' . $referencia) : '');

    if ($tieneColumnaCreativo) {
        // Insertar NULL explícitamente en id_creativo_solicitante
        $stmtSol = $conn->prepare("INSERT INTO solicitudes_proyecto (id_proyecto, id_creativo_solicitante, nombre, apellido, correo, descripcion) VALUES (?, NULL, ?, ?, ?, ?)");
        $stmtSol->execute([$id_proyecto, $nombre, $apellido, $correo, $descripcion]);
    } else {
        $stmtSol = $conn->prepare("INSERT INTO solicitudes_proyecto (id_proyecto, nombre, apellido, correo, descripcion) VALUES (?, ?, ?, ?, ?)");
        $stmtSol->execute([$id_proyecto, $nombre, $apellido, $correo, $descripcion]);
    }

    $id_solicitud = $conn->lastInsertId();

    // 3) Generar token para respuesta del dueño
    $token = bin2hex(random_bytes(32));
    $expira_en = date('Y-m-d H:i:s', strtotime('+7 days'));
    $stmtTok = $conn->prepare("INSERT INTO unirse_token (id_solicitud, token, tipo, expira_en) VALUES (?, ?, 'respuesta_dueno', ?)");
    $stmtTok->execute([$id_solicitud, $token, $expira_en]);

    // 4) Enviar correo al dueño con botón "Responder Solicitud"
    $stmtDueno = $conn->prepare("SELECT nombre, apellido, correo FROM perfil_creativo WHERE id_pcreativa = ?");
    $stmtDueno->execute([$proyecto['id_pcreativa']]);
    $dueno = $stmtDueno->fetch(PDO::FETCH_ASSOC);
    if ($dueno) { enviarCorreoDuenoSinPerfil($dueno, $proyecto, compact('nombre_completo','correo','referencia','rol','desea_contacto'), $token); }

    echo json_encode(['exito'=>true]);
} catch (Exception $e) {
    error_log('solicitar_union_sin_perfil.php error: ' . $e->getMessage());
    $isLocal = isset($_ENV['ENVIRONMENT']) && in_array($_ENV['ENVIRONMENT'], ['local','localhost'], true);
    http_response_code(500);
    echo json_encode(['exito'=>false,'mensaje'=>$isLocal ? $e->getMessage() : 'Error interno del servidor']);
}

function enviarCorreoDuenoSinPerfil($dueno, $proyecto, $datos, $token) {
    try {
        $mail = new PHPMailer(true);
        $mail->isSMTP();
        $mail->CharSet = 'UTF-8';
        $mail->Host = $_ENV['MAIL_HOST'];
        $mail->SMTPAuth = true;
        $mail->Username = $_ENV['MAIL_USERNAME'];
        $mail->Password = $_ENV['MAIL_PASSWORD'];
        $mail->SMTPSecure = 'ssl';
        $mail->Port = $_ENV['MAIL_PORT'];
        $mail->setFrom($_ENV['MAIL_FROM'], $_ENV['MAIL_FROM_NAME']);
        $mail->addAddress($dueno['correo'], $dueno['nombre'] . ' ' . $dueno['apellido']);

        $rolLegible = [ 'creativo' => 'Creativo', 'agente_creativo' => 'Agente creativo', 'explorador' => 'Explorador de creativos' ][$datos['rol']] ?? $datos['rol'];
        $contactoTxt = ((int)$datos['desea_contacto'] === 1) ? 'Sí' : 'No';

        $base_url = ($_ENV['ENVIRONMENT'] === 'localhost') ? $_ENV['DEV_BASE_URL'] : $_ENV['BASE_URL'];
        $enlace_respuesta = "$base_url/Frontend/views/responder_solicitud.html?token=$token";

        $mail->isHTML(true);
        $mail->Subject = 'Interés sin perfil – ' . $proyecto['titulo_proyecto'];
        $mail->Body = "
        <html>
        <head>
            <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #1a1a1a; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: #ff6600; color: white; padding: 16px; text-align: center; }
                .content { padding: 16px; background: #fff3e0; }
                .info { background: #fff; padding: 12px 16px; border-left: 4px solid #ff6600; }
                .button { display:inline-block; padding:12px 20px; background:#ff6600; color:#fff; text-decoration:none; border-radius:5px; }
            </style>
        </head>
        <body>
            <div class='container'>
                <div class='header'>
                    <h2>Interés en tu proyecto (sin perfil)</h2>
                </div>
                <div class='content'>
                    <p>Proyecto: <strong>{$proyecto['titulo_proyecto']}</strong></p>
                    <div class='info'>
                        <p><strong>Nombre:</strong> {$datos['nombre_completo']}</p>
                        <p><strong>Correo:</strong> {$datos['correo']}</p>
                        <p><strong>Cómo conoció el proyecto:</strong> " . (!empty($datos['referencia']) ? nl2br(htmlspecialchars($datos['referencia'])) : '—') . "</p>
                        <p><strong>Rol declarado:</strong> {$rolLegible}</p>
                        <p><strong>Desea ser contactado:</strong> {$contactoTxt}</p>
                    </div>
                    <p style='margin-top:16px;'>Para responder a esta solicitud, haz clic en el siguiente botón:</p>
                    <div style='text-align:center; margin: 12px 0;'>
                        <a href='$enlace_respuesta' class='button'>Responder Solicitud</a>
                    </div>
                </div>
            </div>
        </body>
        </html>
        ";

        $mail->send();
    } catch (\Throwable $e) {
        error_log('Error enviando correo sin perfil: ' . $e->getMessage());
    }
}

