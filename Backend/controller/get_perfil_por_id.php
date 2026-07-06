<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header('Content-Type: application/json');

require_once __DIR__ . '/../models/conexion.php';

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

$id_perfil = $_GET['id'] ?? null;

if (!$id_perfil) {
    echo json_encode(['exito' => false, 'mensaje' => 'ID de perfil no proporcionado']);
    exit();
}

try {
    // Obtener información completa del perfil creativo
    $stmt = $conn->prepare("
        SELECT 
            pc.id_pcreativa,
            pc.nombre,
            pc.apellido,
            pc.titulo_profesional,
            pc.telefono,
            pc.descripcion,
            pc.experiencia,
            pc.foto_perfil,
            pc.startdate,
            pc.enddate,
            pc.correo,
            c.nombre_categoria
        FROM perfil_creativo pc
        LEFT JOIN categorias c ON pc.id_categoria = c.id_categoria
        WHERE pc.id_pcreativa = ?
    ");
    
    $stmt->execute([$id_perfil]);
    $perfil = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$perfil) {
        echo json_encode(['exito' => false, 'mensaje' => 'Perfil no encontrado']);
        exit();
    }
    
    // Convertir foto_perfil a base64 si existe
    if ($perfil['foto_perfil']) {
        $perfil['foto_perfil'] = base64_encode($perfil['foto_perfil']);
    }
    
    echo json_encode([
        'exito' => true,
        'perfil' => $perfil
    ]);
    
} catch (PDOException $e) {
    error_log("Error en get_perfil_por_id.php: " . $e->getMessage());
    echo json_encode(['exito' => false, 'mensaje' => 'Error interno del servidor']);
}
?>
