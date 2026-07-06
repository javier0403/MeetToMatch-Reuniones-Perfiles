<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header('Content-Type: application/json');

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

require_once __DIR__ . '/../models/conexion.php';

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
$required = ['token', 'decision', 'respuesta'];
foreach ($required as $campo) {
    if (empty($data[$campo])) {
        echo json_encode(['exito' => false, 'mensaje' => "Falta el campo requerido: $campo"]);
        exit();
    }
}

// Validar decisión
if (!in_array($data['decision'], ['aceptada', 'rechazada'])) {
    echo json_encode(['exito' => false, 'mensaje' => 'Decisión inválida']);
    exit();
}

try {
    // Verificar token y obtener información de la solicitud
    $stmt = $conn->prepare("
        SELECT
            t.id_token,
            t.usado_en,
            t.expira_en,
            s.id_solicitud,
            s.id_proyecto,
            s.nombre,
            s.apellido,
            s.correo,
            s.estado,
            s.descripcion,
            p.titulo_proyecto,
            pc.nombre as dueno_nombre,
            pc.apellido as dueno_apellido
        FROM unirse_token t
        JOIN solicitudes_proyecto s ON t.id_solicitud = s.id_solicitud
        JOIN proyectos p ON s.id_proyecto = p.id_proyectos
        JOIN perfil_creativo pc ON p.id_pcreativa = pc.id_pcreativa
        WHERE t.token = ? AND t.tipo = 'respuesta_dueno'
    ");
    
    $stmt->execute([$data['token']]);
    $info = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$info) {
        echo json_encode(['exito' => false, 'mensaje' => 'Token inválido']);
        exit();
    }
    
    // Verificar validez del token
    if ($info['usado_en']) {
        echo json_encode(['exito' => false, 'mensaje' => 'Este enlace ya fue utilizado']);
        exit();
    }
    
    if (strtotime($info['expira_en']) < time()) {
        echo json_encode(['exito' => false, 'mensaje' => 'Este enlace ha expirado']);
        exit();
    }
    
    if ($info['estado'] !== 'pendiente') {
        echo json_encode(['exito' => false, 'mensaje' => 'Esta solicitud ya fue procesada']);
        exit();
    }
    
    // Iniciar transacción
    $conn->beginTransaction();
    
    try {
        // Actualizar solicitud
        $stmt_update = $conn->prepare("
            UPDATE solicitudes_proyecto 
            SET estado = ?, respuesta_dueno = ?, fecha_respuesta = NOW()
            WHERE id_solicitud = ?
        ");
        $stmt_update->execute([$data['decision'], $data['respuesta'], $info['id_solicitud']]);
        
        // Marcar token como usado
        $stmt_token = $conn->prepare("
            UPDATE unirse_token 
            SET usado_en = NOW() 
            WHERE id_token = ?
        ");
        $stmt_token->execute([$info['id_token']]);
        
        // Confirmar transacción
        $conn->commit();
        
        // Enviar correo al solicitante
        enviarCorreoSolicitante($info, $data['decision'], $data['respuesta']);
        
        echo json_encode([
            'exito' => true,
            'mensaje' => 'Respuesta procesada exitosamente'
        ]);
        
    } catch (Exception $e) {
        $conn->rollback();
        throw $e;
    }
    
} catch (PDOException $e) {
    error_log("Error en procesar_respuesta_solicitud.php: " . $e->getMessage());
    echo json_encode(['exito' => false, 'mensaje' => 'Error interno del servidor']);
} catch (Exception $e) {
    error_log("Error en procesar_respuesta_solicitud.php: " . $e->getMessage());
    echo json_encode(['exito' => false, 'mensaje' => $e->getMessage()]);
}

function enviarCorreoSolicitante($info, $decision, $respuesta) {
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
        $mail->addAddress($info['correo'], $info['nombre'] . ' ' . $info['apellido']);

        $estado_texto = $decision === 'aceptada' ? 'ACEPTADA' : 'RECHAZADA';
        $color_estado = $decision === 'aceptada' ? '#ff6600' : '#1a1a1a';
        $icono = $decision === 'aceptada' ? '✅' : '❌';

        // Contenido del correo
        $mail->isHTML(true);
        $mail->Subject = "Respuesta a tu solicitud: " . $info['titulo_proyecto'];
        $mail->Body = "
        <html>
        <head>
            <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #1a1a1a; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: $color_estado; color: white; padding: 20px; text-align: center; }
                .content { padding: 20px; background: #fff3e0; }
                .estado-badge {
                    display: inline-block;
                    padding: 8px 16px;
                    background: $color_estado;
                    color: white;
                    border-radius: 20px;
                    font-weight: bold;
                    margin: 10px 0;
                }
                .respuesta-box {
                    background: white;
                    padding: 20px;
                    border-left: 4px solid $color_estado;
                    margin: 20px 0;
                    border-radius: 5px;
                }
                .info-box { background: white; padding: 15px; border-radius: 5px; margin: 15px 0; }
            </style>
        </head>
        <body>
            <div class='container'>
                <div class='header'>
                    <h2>$icono Respuesta a tu Solicitud</h2>
                </div>
                <div class='content'>
                    <p>Hola <strong>{$info['nombre']} {$info['apellido']}</strong>,</p>

                    <p>Hemos recibido una respuesta a tu solicitud para unirte al proyecto <strong>\"{$info['titulo_proyecto']}\"</strong>.</p>

                    <div class='info-box'>
                        <p><strong>Estado de tu solicitud:</strong></p>
                        <span class='estado-badge'>$estado_texto</span>
                    </div>

                    <div class='respuesta-box'>
                        <h3>Mensaje del dueño del proyecto:</h3>
                        <p><strong>{$info['dueno_nombre']} {$info['dueno_apellido']}</strong> escribió:</p>
                        <p style='font-style: italic; margin-top: 15px;'>\"$respuesta\"</p>
                    </div>

                    <p>Gracias por tu interés en Match Creativo.</p>

                    " . ((isset($_ENV['GOOGLE_FORM_INSCRIPCION_URL']) && $_ENV['GOOGLE_FORM_INSCRIPCION_URL'] && $decision === 'aceptada' && (
                        empty($info['descripcion']) || stripos($info['descripcion'], 'Interés sin perfil') !== false
                    )) ? "
                    <div class='info-box'>
                        <p><strong>Para completar tu registro</strong> y facilitar el contacto, por favor completa este breve formulario:</p>
                        <div style='text-align:center; margin-top:10px;'>
                            <a href='" . $_ENV['GOOGLE_FORM_INSCRIPCION_URL'] . "' class='button' style='background:#ff6600;'>Completar Formulario</a>
                        </div>
                    </div>
                    " : "") . "

                    <p>Saludos,<br>Equipo Match Creativo</p>
                </div>
            </div>
        </body>
        </html>
        ";

        $mail->send();
        error_log("Correo de respuesta enviado exitosamente a: " . $info['correo']);

    } catch (Exception $e) {
        error_log("Error enviando correo de respuesta: " . $e->getMessage());
    }
}
?>
