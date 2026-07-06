<?php
// Backend/controller/reenviar_correo_creativo.php

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

// Cargar dependencias y entorno
require 'vendor/autoload.php';
$dotenv = Dotenv\Dotenv::createImmutable(__DIR__ . '/../');
$dotenv->load();
include '../models/conexion.php';

header('Content-Type: application/json');

// Validar ID
if (!isset($_POST['id_tarjeta'])) {
    echo json_encode(['exito' => false, 'mensaje' => 'ID de tarjeta no recibido']);
    exit;
}

$id_tarjeta = intval($_POST['id_tarjeta']);

// 🔍 Obtener datos del creativo y del contacto asociado
$query = "
    SELECT 
    pc.nombre AS nombre_creativo,
    pc.email AS correo_creativo,
    t.nombre AS nombre_contacto,
    t.email AS correo_contacto,
    t.telefono AS telefono_contacto,
    t.descripcion AS descripcion_contacto,
    t.fechainicio,
    t.fechatermino
    FROM perfiles_creativos pc
    JOIN tarjetas t ON t.id_perfil_creativo = pc.id
    WHERE t.id = ?
";
$stmt = $conexion->prepare($query);
$stmt->bind_param("i", $id_tarjeta);
$stmt->execute();
$result = $stmt->get_result();

if ($row = $result->fetch_assoc()) {
    $nombre_creativo = $row['nombre_creativo'];
    $correo_creativo = $row['correo_creativo'];
    $nombre_contacto = $row['nombre_contacto'] ?? '(sin nombre)';
    $correo_contacto = $row['correo_contacto'] ?? '(sin correo)';
    $telefono_contacto = $row['telefono_contacto'] ?? '(sin teléfono)';
    $descripcion = $row['descripcion_contacto'] ?? '(sin descripción)';
    $fecha_inicio = $row['fechainicio'] ?? '(no especificada)';
    $fecha_termino = $row['fechatermino'] ?? '(no especificada)';

    // ✉️ Enviar correo con PHPMailer
    $mail = new PHPMailer(true);

    try {
        // Configuración SMTP
        $mail->isSMTP();
        $mail->Host       = $_ENV['MAIL_HOST'];
        $mail->SMTPAuth   = true;
        $mail->Username   = $_ENV['MAIL_USERNAME'];
        $mail->Password   = $_ENV['MAIL_PASSWORD'];
        $mail->SMTPSecure = 'tls';
        $mail->Port       = $_ENV['MAIL_PORT'];

        // Remitente y destinatario
        $mail->setFrom($_ENV['MAIL_FROM'], $_ENV['MAIL_FROM_NAME']);
        $mail->addAddress($correo_creativo);

        // Contenido HTML con diseño Match Creativo + datos del contacto
        $mail->isHTML(true);
        $mail->Subject = "Reenvío de contacto desde Match Creativo";

        $mail->Body = "
    <!DOCTYPE html>
    <html lang='es'>
    <head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <style>
        body {
        font-family: 'Segoe UI', Arial, sans-serif;
        background-color: #f4f4f4;
        margin: 0;
        padding: 0;
        color: #333;
        }
        .container {
        max-width: 650px;
        background: #fff;
        margin: 40px auto;
        border-radius: 12px;
        overflow: hidden;
        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }
        .header {
        background: linear-gradient(90deg, #FF4E50, #F9D423);
        padding: 20px;
        text-align: center;
        }
        .header img {
        max-width: 160px;
        }
        .content {
        padding: 30px;
        }
        .info-box {
        background: #fafafa;
        border-radius: 8px;
        padding: 15px 20px;
        margin-top: 15px;
        border-left: 5px solid #FF4E50;
        }
        .info-line {
        margin-bottom: 10px;
        font-size: 14px;
        }
        .label {
        font-weight: bold;
        color: #444;
        }
        .footer {
        background: #fafafa;
        text-align: center;
        padding: 15px;
        font-size: 12px;
        color: #777;
        }
        .button {
        display: inline-block;
        background: #FF4E50;
        color: #fff !important;
        text-decoration: none;
        padding: 10px 20px;
        border-radius: 6px;
        font-weight: bold;
        margin-top: 20px;
        }
    </style>
    </head>
    <body>
    <div class='container'>
        <div class='header'>
        <img src='https://matchcreativo.cl/assets/logo-match-creativo.png' alt='Match Creativo'>
        </div>
        <div class='content'>
        <h2>¡Hola $nombre_creativo 👋!</h2>
        <p>Este es un <b>reenvío del contacto original</b> recibido desde <b>Match Creativo</b>.</p>
        <p>A continuación te dejamos los detalles del cliente que intentó comunicarse contigo:</p>

        <div class='info-box'>
            <div class='info-line'><span class='label'>📛 Nombre:</span> $nombre_contacto</div>
            <div class='info-line'><span class='label'>✉️ Correo:</span> $correo_contacto</div>
            <div class='info-line'><span class='label'>📞 Teléfono:</span> $telefono_contacto</div>
            <div class='info-line'><span class='label'>📝 Descripción:</span> $descripcion</div>
            <div class='info-line'><span class='label'>📅 Desde:</span> $fecha_inicio</div>
            <div class='info-line'><span class='label'>📅 Hasta:</span> $fecha_termino</div>
        </div>

        <p>Por favor, revisa tu bandeja de entrada o comunícate con el cliente si aún no lo has hecho.</p>
        <a href='https://matchcreativo.cl' class='button'>Ir a Match Creativo</a>
    </div>

    <div class='footer'>
        © " . date('Y') . " Match Creativo — Todos los derechos reservados.
        </div>
    </div>
</body>
</html>
        ";

        // Enviar correo
        $mail->send();
        echo json_encode(['exito' => true, 'mensaje' => 'Correo reenviado correctamente ✅']);
    } catch (Exception $e) {
        echo json_encode(['exito' => false, 'mensaje' => 'Error al enviar correo: ' . $mail->ErrorInfo]);
    }
} else {
    echo json_encode(['exito' => false, 'mensaje' => 'No se encontró el creativo asociado a esta tarjeta']);
}
