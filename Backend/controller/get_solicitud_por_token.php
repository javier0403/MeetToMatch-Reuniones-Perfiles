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

$token = $_GET['token'] ?? null;

if (!$token) {
    echo json_encode(['exito' => false, 'mensaje' => 'Token no proporcionado']);
    exit();
}

try {
    // Determinar si existe la columna id_creativo_solicitante
    $dbName = $conn->query('SELECT DATABASE()')->fetchColumn();
    $stmt_col = $conn->prepare("SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'solicitudes_proyecto' AND COLUMN_NAME = 'id_creativo_solicitante'");
    $stmt_col->execute([$dbName]);
    $tieneColumnaCreativo = $stmt_col->fetchColumn() > 0;

    // Verificar token y obtener solicitud
    $selectColumn = $tieneColumnaCreativo ? 's.id_creativo_solicitante,' : '';
    $sql = "
        SELECT
            t.id_token,
            t.usado_en,
            t.expira_en,
            s.id_solicitud,
            s.id_proyecto,
            $selectColumn
            s.nombre,
            s.apellido,
            s.correo,
            s.descripcion,
            s.fecha_solicitud,
            s.estado,
            p.titulo_proyecto,
            p.descripcion as descripcion_proyecto
        FROM unirse_token t
        JOIN solicitudes_proyecto s ON t.id_solicitud = s.id_solicitud
        JOIN proyectos p ON s.id_proyecto = p.id_proyectos
        WHERE t.token = ? AND t.tipo = 'respuesta_dueno'
    ";
    $stmt = $conn->prepare($sql);
    
    $stmt->execute([$token]);
    $resultado = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$resultado) {
        echo json_encode(['exito' => false, 'mensaje' => 'Token inválido']);
        exit();
    }
    
    // Verificar si el token ya fue usado
    if ($resultado['usado_en']) {
        echo json_encode(['exito' => false, 'mensaje' => 'Este enlace ya fue utilizado']);
        exit();
    }
    
    // Verificar si el token ha expirado
    if (strtotime($resultado['expira_en']) < time()) {
        echo json_encode(['exito' => false, 'mensaje' => 'Este enlace ha expirado']);
        exit();
    }
    
    // Verificar si la solicitud ya fue procesada
    if ($resultado['estado'] !== 'pendiente') {
        echo json_encode(['exito' => false, 'mensaje' => 'Esta solicitud ya fue procesada']);
        exit();
    }

    // Obtener información del perfil creativo si existe
    $perfil_solicitante = null;
    if ($tieneColumnaCreativo && !empty($resultado['id_creativo_solicitante'])) {
        $stmt_perfil = $conn->prepare("
            SELECT
                id_pcreativa,
                nombre,
                apellido,
                titulo_profesional,
                descripcion,
                foto_perfil
            FROM perfil_creativo
            WHERE id_pcreativa = ?
        ");
        $stmt_perfil->execute([$resultado['id_creativo_solicitante']]);
        $perfil_solicitante = $stmt_perfil->fetch(PDO::FETCH_ASSOC);
        
        if ($perfil_solicitante && !empty($perfil_solicitante['foto_perfil'])) {
            $perfil_solicitante['foto_perfil'] = base64_encode($perfil_solicitante['foto_perfil']);
        }
    }

    echo json_encode([
        'exito' => true,
        'solicitud' => $resultado,
        'perfil_solicitante' => $perfil_solicitante
    ]);

} catch (PDOException $e) {
    error_log("Error en get_solicitud_por_token.php: " . $e->getMessage());
    echo json_encode(['exito' => false, 'mensaje' => 'Error interno del servidor']);
}
?>
