<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit(); }

require_once __DIR__ . '/../models/conexion.php';

$id_contacto = isset($_POST['id_contacto']) ? (int)$_POST['id_contacto'] : 0;
$id = $_POST['id'] ?? '';
if ($id_contacto <= 0 || $id === '') { echo json_encode(['exito'=>false,'error'=>'parámetros inválidos']); exit(); }

try {
  $stmt = $conn->prepare("DELETE FROM notas_contacto WHERE id=? AND id_contacto=?");
  $stmt->execute([$id, $id_contacto]);
  echo json_encode(['exito'=>true]);
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['exito'=>false]);
}

