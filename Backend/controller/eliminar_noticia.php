<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit(); }

require_once __DIR__ . '/../models/conexion.php';

$ROOT_DIR = dirname(__DIR__, 2);
$IMG_DIR = $ROOT_DIR . DIRECTORY_SEPARATOR . 'Assets' . DIRECTORY_SEPARATOR . 'noticias' . DIRECTORY_SEPARATOR;

try {
  if (!isset($_POST['id'])) { http_response_code(400); echo json_encode(['exito'=>false]); exit(); }
  $id = (int)$_POST['id'];

  
  $sel = $conn->prepare('SELECT imagen_path FROM noticias WHERE id = ?');
  $sel->execute([$id]);
  $row = $sel->fetch(PDO::FETCH_ASSOC);
  $imgRel = $row['imagen_path'] ?? null;

  
  $stmt = $conn->prepare('DELETE FROM noticias WHERE id = ?');
  $stmt->execute([$id]);

  
  if ($imgRel) {
    $pathNorm = str_replace(['/', '\\'], DIRECTORY_SEPARATOR, $imgRel);
    
    if (strpos($pathNorm, 'Assets' . DIRECTORY_SEPARATOR . 'noticias' . DIRECTORY_SEPARATOR) !== false) {
      $abs = $ROOT_DIR . DIRECTORY_SEPARATOR . $pathNorm;
      if (is_file($abs)) { @unlink($abs); }
    }
  }

  echo json_encode(['exito'=>true]);
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['exito'=>false]);
}

