<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header('Content-Type: application/json');

// Capturar errores PHP y convertirlos a JSON
error_reporting(E_ALL);
ini_set('display_errors', 0);

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

try {
    require_once __DIR__ . '/../models/conexion.php';
} catch (Exception $e) {
    echo json_encode(['exito' => false, 'mensaje' => 'Error de conexión a la base de datos: ' . $e->getMessage()]);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['exito' => false, 'mensaje' => 'Método no permitido']);
    exit();
}

$data = json_decode(file_get_contents("php://input"), true);

// Validar datos requeridos
$required = ['id_proyecto', 'nombre', 'apellido', 'correo', 'descripcion'];
foreach ($required as $campo) {
    if (empty($data[$campo])) {
        echo json_encode(['exito' => false, 'mensaje' => "Falta el campo requerido: $campo"]);
        exit();
    }
}

try {
    // Verificar que el proyecto existe
    $stmt_proyecto = $conn->prepare("SELECT id_proyectos, titulo_proyecto, id_pcreativa FROM proyectos WHERE id_proyectos = ?");
    $stmt_proyecto->execute([$data['id_proyecto']]);
    $proyecto = $stmt_proyecto->fetch(PDO::FETCH_ASSOC);
    
    if (!$proyecto) {
        echo json_encode(['exito' => false, 'mensaje' => 'Proyecto no encontrado']);
        exit();
    }
    
    // Verificar si ya existe una solicitud pendiente del mismo correo para este proyecto
    $stmt_check = $conn->prepare("
        SELECT COUNT(*) FROM solicitudes_proyecto 
        WHERE id_proyecto = ? AND correo = ? AND estado = 'pendiente'
    ");
    $stmt_check->execute([$data['id_proyecto'], $data['correo']]);
    
    if ($stmt_check->fetchColumn() > 0) {
        echo json_encode(['exito' => false, 'mensaje' => 'Ya tienes una solicitud pendiente para este proyecto']);
        exit();
    }
    
    // Buscar si el correo corresponde a un creativo registrado
    $stmt_creativo = $conn->prepare("SELECT id_pcreativa FROM perfil_creativo WHERE correo = ?");
    $stmt_creativo->execute([$data['correo']]);
    $creativo = $stmt_creativo->fetch(PDO::FETCH_ASSOC);
    
    $id_creativo_solicitante = $creativo ? $creativo['id_pcreativa'] : null;

    // Verificar si existe la columna id_creativo_solicitante
    $dbName = $conn->query('SELECT DATABASE()')->fetchColumn();
    $stmt_col = $conn->prepare("SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'solicitudes_proyecto' AND COLUMN_NAME = 'id_creativo_solicitante'");
    $stmt_col->execute([$dbName]);
    $tieneColumnaCreativo = $stmt_col->fetchColumn() > 0;

    // Insertar solicitud con o sin la columna según exista
    if ($tieneColumnaCreativo) {
        $stmt_solicitud = $conn->prepare("
            INSERT INTO solicitudes_proyecto
            (id_proyecto, id_creativo_solicitante, nombre, apellido, correo, descripcion)
            VALUES (?, ?, ?, ?, ?, ?)
        ");
        $stmt_solicitud->execute([
            $data['id_proyecto'],
            $id_creativo_solicitante,
            $data['nombre'],
            $data['apellido'],
            $data['correo'],
            $data['descripcion']
        ]);
    } else {
        $stmt_solicitud = $conn->prepare("
            INSERT INTO solicitudes_proyecto
            (id_proyecto, nombre, apellido, correo, descripcion)
            VALUES (?, ?, ?, ?, ?)
        ");
        $stmt_solicitud->execute([
            $data['id_proyecto'],
            $data['nombre'],
            $data['apellido'],
            $data['correo'],
            $data['descripcion']
        ]);
    }

    $id_solicitud = $conn->lastInsertId();
    
    // Generar token para respuesta del dueño
    $token = bin2hex(random_bytes(32));
    $expira_en = date('Y-m-d H:i:s', strtotime('+7 days'));
    
    $stmt_token = $conn->prepare("
        INSERT INTO unirse_token (id_solicitud, token, tipo, expira_en) 
        VALUES (?, ?, 'respuesta_dueno', ?)
    ");
    $stmt_token->execute([$id_solicitud, $token, $expira_en]);
    
    // Obtener datos del dueño del proyecto
    $stmt_dueno = $conn->prepare("
        SELECT nombre, apellido, correo 
        FROM perfil_creativo 
        WHERE id_pcreativa = ?
    ");
    $stmt_dueno->execute([$proyecto['id_pcreativa']]);
    $dueno = $stmt_dueno->fetch(PDO::FETCH_ASSOC);
    
    if ($dueno) {
        // Enviar correo al dueño del proyecto
        enviarCorreoDueno($dueno, $proyecto, $data, $token, $id_creativo_solicitante);
    }
    
    echo json_encode([
        'exito' => true,
        'mensaje' => 'Solicitud enviada exitosamente',
        'id_solicitud' => $id_solicitud
    ]);
    
} catch (PDOException $e) {
    error_log("Error en solicitar_union_proyecto.php: " . $e->getMessage());
    $mensaje = (isset($_ENV['ENVIRONMENT']) && $_ENV['ENVIRONMENT'] === 'localhost')
        ? ('DB error: ' . $e->getMessage())
        : 'Error interno del servidor';
    echo json_encode(['exito' => false, 'mensaje' => $mensaje]);
} catch (Exception $e) {
    error_log("Error en solicitar_union_proyecto.php: " . $e->getMessage());
    $mensaje = (isset($_ENV['ENVIRONMENT']) && $_ENV['ENVIRONMENT'] === 'localhost')
        ? $e->getMessage()
        : 'Error interno del servidor';
    echo json_encode(['exito' => false, 'mensaje' => $mensaje]);
}

function enviarCorreoDueno($dueno, $proyecto, $solicitante, $token, $id_creativo_solicitante = null) {
    try {
        $mail = new PHPMailer(true);

        // Configuración SMTP
        $mail->isSMTP();
        $mail->CharSet = 'UTF-8';
        $mail->Host = $_ENV['MAIL_HOST'];
        $mail->SMTPAuth = true;
        $mail->Username = $_ENV['MAIL_USERNAME'];
        $mail->Password = $_ENV['MAIL_PASSWORD'];
        $mail->SMTPSecure = 'ssl';
        $mail->Port = $_ENV['MAIL_PORT'];

        // Remitente y destinatario
        $mail->setFrom($_ENV['MAIL_FROM'], $_ENV['MAIL_FROM_NAME']);
        $mail->addAddress($dueno['correo'], $dueno['nombre'] . ' ' . $dueno['apellido']);

        // Determinar dominio
        $base_url = ($_ENV['ENVIRONMENT'] === 'localhost') ? $_ENV['DEV_BASE_URL'] : $_ENV['BASE_URL'];
        $enlace_respuesta = "$base_url/Frontend/views/responder_solicitud.html?token=$token";

        // Crear enlace al perfil si el solicitante tiene perfil registrado
        $enlace_perfil = $id_creativo_solicitante ? "$base_url/Frontend/views/perfil_creativo.html?id=$id_creativo_solicitante" : null;

        // Contenido del correo
        $mail->isHTML(true);
        $mail->Subject = "Nueva solicitud para unirse a tu proyecto: " . $proyecto['titulo_proyecto'];
        $mail->Body = "
        <html>
        <head>
            <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #1a1a1a; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: #ff6600; color: white; padding: 20px; text-align: center; }
                .content { padding: 20px; background: #fff3e0; }
                .button { display: inline-block; padding: 12px 24px; background: #ff6600; color: white; text-decoration: none; border-radius: 5px; margin: 10px 0; }
                .info-box { background: white; padding: 15px; border-left: 4px solid #ff6600; margin: 15px 0; }
            </style>
        </head>
        <body>
            <div class='container'>
                <div class='header'>
                    <h2>Nueva Solicitud de Proyecto</h2>
                </div>
                <div class='content'>
                    <p>Hola <strong>{$dueno['nombre']} {$dueno['apellido']}</strong>,</p>

                    <p>Has recibido una nueva solicitud para unirse a tu proyecto <strong>\"{$proyecto['titulo_proyecto']}\"</strong>.</p>

                    <div class='info-box'>
                        <h3>Datos del Solicitante:</h3>
                        <p><strong>Nombre:</strong> {$solicitante['nombre']} {$solicitante['apellido']}</p>
                        <p><strong>Correo:</strong> {$solicitante['correo']}</p>
                        <p><strong>Motivación:</strong></p>
                        <p>{$solicitante['descripcion']}</p>
                    </div>";

        // Agregar botón de ver perfil si el solicitante tiene perfil registrado
        if ($enlace_perfil) {
            $mail->Body .= "
                    <div style='text-align: center; margin: 20px 0;'>
                        <a href='$enlace_perfil' class='button' style='background: #1a1a1a; margin-right: 10px;'>👤 Ver Perfil del Solicitante</a>
                    </div>";
        }

        $mail->Body .= "
                    <p>Para responder a esta solicitud, haz clic en el siguiente enlace:</p>

                    <a href='$enlace_respuesta' class='button'>Responder Solicitud</a>

                    <p><small>Este enlace expira en 7 días. Si no puedes hacer clic, copia y pega esta URL en tu navegador:<br>
                    $enlace_respuesta</small></p>

                    <p>Saludos,<br>Equipo Match Creativo</p>
                </div>
            </div>
        </body>
        </html>
        ";

        $mail->send();
        error_log("Correo enviado exitosamente a: " . $dueno['correo']);

    } catch (Exception $e) {
        error_log("Error enviando correo: " . $e->getMessage());
        // No lanzar excepción para no interrumpir el proceso principal
    }
}
?>
