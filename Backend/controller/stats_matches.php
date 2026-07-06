<?php
header('Content-Type: application/json');
require_once __DIR__ . '/../models/conexion.php';

try {

    $stmt = $conn->query("
        SELECT COUNT(*) AS total
        FROM contactos
        WHERE estado IS NOT NULL
        AND estado != ''
        AND estado != 'Sin Estado'
        AND estado != 'Match Rechazado'
        AND estado != 'Match Inactivo'
    ");
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    $total = (int)($row['total'] ?? 0);

    echo json_encode(['exito' => true, 'matches' => $total]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['exito' => false, 'error' => 'Error al contar matches']);
}

