<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit(); }

require_once __DIR__ . '/../models/conexion.php';

$id_contacto = isset($_POST['id_contacto']) ? (int)$_POST['id_contacto'] : 0;
if ($id_contacto <= 0) { echo json_encode(['exito'=>false,'error'=>'id_contacto inválido']); exit(); }
$titulo = trim($_POST['titulo'] ?? '');
$contenido = trim($_POST['contenido'] ?? '');
$id = $_POST['id'] ?? '';

try {
  if ($id) {
    $stmt = $conn->prepare("UPDATE notas_contacto SET titulo=?, contenido=?, fecha=NOW() WHERE id=? AND id_contacto=?");
    $stmt->execute([$titulo, $contenido, $id, $id_contacto]);
  } else {
    $stmt = $conn->prepare("INSERT INTO notas_contacto (id_contacto, titulo, contenido, fecha) VALUES (?, ?, ?, NOW())");
    $stmt->execute([$id_contacto, $titulo, $contenido]);
    $id = $conn->lastInsertId();
  }
  echo json_encode(['exito'=>true, 'id'=>$id]);
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['exito'=>false]);
}

