<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit(); }

require_once __DIR__ . '/../models/conexion.php';

$ROOT_DIR = dirname(__DIR__, 2);
$IMG_DIR = $ROOT_DIR . DIRECTORY_SEPARATOR . 'Assets' . DIRECTORY_SEPARATOR . 'noticias';
if (!is_dir($IMG_DIR)) { @mkdir($IMG_DIR, 0777, true); }

try {
  if (!isset($_POST['id'])) { http_response_code(400); echo json_encode(['exito'=>false]); exit(); }
  $id = (int)$_POST['id'];

  $campos = [];
  $vals = [];
  if (isset($_POST['titulo'])) { $campos[] = 'titulo = ?'; $vals[] = trim($_POST['titulo']); }
  if (isset($_POST['texto'])) { $campos[] = 'texto = ?'; $vals[] = trim($_POST['texto']); }
  if (isset($_POST['link'])) { $campos[] = 'link = ?'; $vals[] = trim($_POST['link']); }
  if (isset($_POST['activo'])) { $campos[] = 'activo = ?'; $vals[] = (int)$_POST['activo']; }

  if (!empty($_FILES['imagen']['name'])) {
    $tmp = $_FILES['imagen']['tmp_name'];
    $name = basename($_FILES['imagen']['name']);
    $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
    $permitidas = ['jpg','jpeg','png','webp'];
    if (!in_array($ext, $permitidas)) { throw new Exception('Formato de imagen no permitido'); }
    $slug = preg_replace('/[^a-z0-9]+/i','-', strtolower(substr($_POST['titulo'] ?? 'noticia',0,60)));
    $fname = time() . '_' . $slug . '.' . $ext;
    $dest = $IMG_DIR . DIRECTORY_SEPARATOR . $fname;
    if (!move_uploaded_file($tmp, $dest)) { throw new Exception('No se pudo guardar la imagen'); }
    $campos[] = 'imagen_path = ?';
    $vals[] = 'Assets/noticias/' . $fname;
  }

  if ($campos) { $campos[] = 'updated_at = NOW()'; }
  $vals[] = $id;

  $sql = 'UPDATE noticias SET ' . implode(', ', $campos) . ' WHERE id = ?';
  $stmt = $conn->prepare($sql);
  $stmt->execute($vals);
  echo json_encode(['exito'=>true]);
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['exito'=>false]);
}

