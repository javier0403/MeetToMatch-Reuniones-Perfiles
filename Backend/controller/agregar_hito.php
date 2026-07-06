<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header('Content-Type: application/json');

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

$input = file_get_contents('php://input');
$data = json_decode($input, true);

if (!$data) {
    echo json_encode(['exito' => false, 'mensaje' => 'Datos JSON inválidos']);
    exit();
}


$campos_requeridos = ['id_proyecto', 'nombre_hito', 'fecha_hito'];
foreach ($campos_requeridos as $campo) {
    if (!isset($data[$campo]) || empty(trim($data[$campo]))) {
        echo json_encode(['exito' => false, 'mensaje' => "El campo $campo es requerido"]);
        exit();
    }
}

try {
   
    $stmt_check = $conn->prepare("SELECT id_proyectos FROM proyectos WHERE id_proyectos = ?");
    $stmt_check->execute([$data['id_proyecto']]);
    
    if (!$stmt_check->fetch()) {
        echo json_encode(['exito' => false, 'mensaje' => 'El proyecto especificado no existe']);
        exit();
    }

    
    $orden = isset($data['orden']) ? $data['orden'] : null;
    if (!$orden) {
        $stmt_orden = $conn->prepare("SELECT COALESCE(MAX(orden), 0) + 1 as siguiente_orden FROM hitos_proyectos WHERE id_proyecto = ?");
        $stmt_orden->execute([$data['id_proyecto']]);
        $resultado_orden = $stmt_orden->fetch(PDO::FETCH_ASSOC);
        $orden = $resultado_orden['siguiente_orden'];
    }

    
    $stmt = $conn->prepare("
        INSERT INTO hitos_proyectos (id_proyecto, nombre_hito, fecha_hito, descripcion_hito, orden) 
        VALUES (?, ?, ?, ?, ?)
    ");
    
    $stmt->execute([
        $data['id_proyecto'],
        trim($data['nombre_hito']),
        $data['fecha_hito'],
        isset($data['descripcion_hito']) ? trim($data['descripcion_hito']) : null,
        $orden
    ]);

    $id_hito = $conn->lastInsertId();

    echo json_encode([
        'exito' => true,
        'mensaje' => 'Hito agregado exitosamente',
        'id_hito' => $id_hito
    ]);

} catch (PDOException $e) {
    echo json_encode([
        'exito' => false,
        'mensaje' => 'Error al agregar el hito: ' . $e->getMessage()
    ]);
}
?>
