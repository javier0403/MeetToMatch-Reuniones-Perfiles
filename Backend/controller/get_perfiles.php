<?php
header('Content-Type: application/json');
require_once __DIR__ . '/../models/conexion.php';

try {
    $stmt = $conn->prepare("SELECT id_pcreativa, nombre, apellido, titulo_profesional, telefono, correo, estado_perfil FROM perfil_creativo");
    $stmt->execute();
    $perfiles = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode($perfiles);
} catch (PDOException $e) {
    echo json_encode([]);
}
