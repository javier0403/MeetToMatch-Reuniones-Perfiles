<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit(); }

require_once __DIR__ . '/../models/conexion.php';

$id_contacto = isset($_GET['id_contacto']) ? (int)$_GET['id_contacto'] : 0;
if ($id_contacto <= 0) { echo json_encode(['exito'=>false,'error'=>'id_contacto inválido']); exit(); }

try {
  $stmt = $conn->prepare("SELECT id, id_contacto, titulo, contenido, fecha FROM notas_contacto WHERE id_contacto = ? ORDER BY fecha DESC");
  $stmt->execute([$id_contacto]);
  $notas = $stmt->fetchAll(PDO::FETCH_ASSOC);
  echo json_encode(['exito'=>true, 'notas'=>$notas]);
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['exito'=>false]);
}

