<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once __DIR__ . '/../models/conexion.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['exito' => false, 'mensaje' => 'Método no permitido']);
    exit();
}

$data = json_decode(file_get_contents("php://input"), true);

if (empty($data['correo'])) {
    echo json_encode(['exito' => false, 'mensaje' => 'Correo requerido']);
    exit();
}

$correo = trim($data['correo']);


if (!filter_var($correo, FILTER_VALIDATE_EMAIL)) {
    echo json_encode(['exito' => false, 'mensaje' => 'Formato de correo inválido']);
    exit();
}

try {
    
    $stmt = $conn->prepare("SELECT id_pcreativa, nombre, apellido FROM perfil_creativo WHERE correo = ?");
    $stmt->execute([$correo]);
    $perfil = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($perfil) {
        echo json_encode([
            'exito' => true,
            'existe' => true,
            'mensaje' => 'Correo encontrado en la base de datos',
            'perfil' => [
                'id' => $perfil['id_pcreativa'],
                'nombre' => $perfil['nombre'],
                'apellido' => $perfil['apellido']
            ]
        ]);
    } else {
        echo json_encode([
            'exito' => true,
            'existe' => false,
            'mensaje' => 'Correo no encontrado en la base de datos'
        ]);
    }
    
} catch (PDOException $e) {
    error_log("Error en validar_correo_perfil.php: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['exito' => false, 'mensaje' => 'Error interno del servidor']);
}
?>
