<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/mail.php';

$method = $_SERVER['REQUEST_METHOD'];

function disponibilidadPermitida($valor)
{
    $valor = trim((string)$valor);
    $permitidas = ['Ahora', 'En 15 minutos', 'En 30 minutos', 'Despues de la charla'];

    if ($valor === '') {
        return 'Ahora';
    }

    if (!in_array($valor, $permitidas, true)) {
        responder(['exito' => false, 'mensaje' => 'Disponibilidad sugerida invalida'], 400);
    }

    return $valor;
}

function selectSolicitudes($conn, $campo, $usuarioId)
{
    $sql = "
        SELECT
            s.*,
            sol.nombre AS solicitante_nombre,
            sol.apellido AS solicitante_apellido,
            sol.empresa AS solicitante_empresa,
            sol.cargo AS solicitante_cargo,
            sol.intereses AS solicitante_intereses,
            sol.busca AS solicitante_busca,
            sol.descripcion AS solicitante_descripcion,
            rec.nombre AS receptor_nombre,
            rec.apellido AS receptor_apellido,
            rec.empresa AS receptor_empresa,
            rec.cargo AS receptor_cargo
        FROM solicitudes_reunion s
        JOIN usuarios sol ON sol.id = s.solicitante_id
        JOIN usuarios rec ON rec.id = s.receptor_id
        WHERE s.$campo = ?
        ORDER BY s.created_at DESC
    ";
    $stmt = $conn->prepare($sql);
    $stmt->execute([$usuarioId]);
    return $stmt->fetchAll();
}

try {
    if ($method === 'GET') {
        if (isset($_GET['id'])) {
            $stmt = $conn->prepare('SELECT * FROM solicitudes_reunion WHERE id = ?');
            $stmt->execute([$_GET['id']]);
            $solicitud = $stmt->fetch();
            if (!$solicitud) {
                responder(['exito' => false, 'mensaje' => 'Solicitud no encontrada'], 404);
            }
            responder(['exito' => true, 'solicitud' => $solicitud]);
        }

        if (isset($_GET['recibidas'])) {
            responder(['exito' => true, 'solicitudes' => selectSolicitudes($conn, 'receptor_id', $_GET['recibidas'])]);
        }

        if (isset($_GET['enviadas'])) {
            responder(['exito' => true, 'solicitudes' => selectSolicitudes($conn, 'solicitante_id', $_GET['enviadas'])]);
        }

        $stmt = $conn->query('SELECT * FROM solicitudes_reunion ORDER BY created_at DESC');
        responder(['exito' => true, 'solicitudes' => $stmt->fetchAll()]);
    }

    if ($method === 'POST') {
        $data = leerJson();
        if (!requerido($data, 'solicitante_id') || !requerido($data, 'receptor_id')) {
            responder(['exito' => false, 'mensaje' => 'Falta solicitante o receptor'], 400);
        }

        if ((int)$data['solicitante_id'] === (int)$data['receptor_id']) {
            responder(['exito' => false, 'mensaje' => 'No puedes solicitar una reunion contigo mismo'], 400);
        }

        $disponibilidad = disponibilidadPermitida($data['disponibilidad_sugerida'] ?? '');

        $stmtCheck = $conn->prepare("
            SELECT id FROM solicitudes_reunion
            WHERE solicitante_id = ? AND receptor_id = ? AND estado = 'Pendiente'
            LIMIT 1
        ");
        $stmtCheck->execute([(int)$data['solicitante_id'], (int)$data['receptor_id']]);
        if ($stmtCheck->fetch()) {
            responder(['exito' => false, 'mensaje' => 'Ya existe una solicitud pendiente con esta persona'], 409);
        }

        $stmt = $conn->prepare("
            INSERT INTO solicitudes_reunion (solicitante_id, receptor_id, mensaje, disponibilidad_sugerida, estado)
            VALUES (?, ?, ?, ?, 'Pendiente')
        ");
        $stmt->execute([
            (int)$data['solicitante_id'],
            (int)$data['receptor_id'],
            trim($data['mensaje'] ?? ''),
            $disponibilidad
        ]);

        $solicitudId = (int)$conn->lastInsertId();
        $correo = enviarCorreoSolicitudReunion($conn, $solicitudId);

        responder([
            'exito' => true,
            'mensaje' => $correo['enviado'] ? 'Solicitud enviada y correo notificado' : 'Solicitud enviada',
            'id' => $solicitudId,
            'correo' => $correo
        ]);
    }

    if ($method === 'PUT' || $method === 'PATCH') {
        $data = leerJson();
        if (!requerido($data, 'id') || !requerido($data, 'estado')) {
            responder(['exito' => false, 'mensaje' => 'Falta id o estado'], 400);
        }

        $estado = $data['estado'];
        if (!in_array($estado, ['Pendiente', 'Aceptada', 'Rechazada'], true)) {
            responder(['exito' => false, 'mensaje' => 'Estado invalido'], 400);
        }

        $stmt = $conn->prepare('UPDATE solicitudes_reunion SET estado = ? WHERE id = ?');
        $stmt->execute([$estado, (int)$data['id']]);
        responder(['exito' => true, 'mensaje' => 'Estado actualizado']);
    }

    if ($method === 'DELETE') {
        $data = leerJson();
        $id = $_GET['id'] ?? ($data['id'] ?? null);
        if (!$id) {
            responder(['exito' => false, 'mensaje' => 'Falta id de solicitud'], 400);
        }

        $stmt = $conn->prepare('DELETE FROM solicitudes_reunion WHERE id = ?');
        $stmt->execute([$id]);
        responder(['exito' => true, 'mensaje' => 'Solicitud eliminada']);
    }

    responder(['exito' => false, 'mensaje' => 'Metodo no soportado'], 405);
} catch (Exception $e) {
    responder(['exito' => false, 'mensaje' => $e->getMessage()], 500);
}
