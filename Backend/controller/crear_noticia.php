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
  if (!isset($_POST['titulo']) || !isset($_POST['texto']) || !isset($_POST['link'])) {
    http_response_code(400);
    echo json_encode(['exito'=>false]);
    exit();
  }

  $titulo = trim($_POST['titulo']);
  $texto = trim($_POST['texto']);
  $link = trim($_POST['link']);
  $activo = isset($_POST['activo']) ? (int)$_POST['activo'] : 1;

  $imagen_rel = null;
  if (!empty($_FILES['imagen']['name'])) {
    $tmp = $_FILES['imagen']['tmp_name'];
    $name = basename($_FILES['imagen']['name']);
    $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
    $permitidas = ['jpg','jpeg','png','webp'];
    if (!in_array($ext, $permitidas)) { throw new Exception('Formato de imagen no permitido'); }
    $slug = preg_replace('/[^a-z0-9]+/i','-', strtolower(substr($titulo,0,60)));
    $fname = time() . '_' . $slug . '.' . $ext;
    $dest = $IMG_DIR . DIRECTORY_SEPARATOR . $fname;
    if (!move_uploaded_file($tmp, $dest)) { throw new Exception('No se pudo guardar la imagen'); }
    $imagen_rel = 'Assets/noticias/' . $fname;
  }

  $stmt = $conn->prepare("INSERT INTO noticias (titulo, texto, link, imagen_path, activo, fecha) VALUES (?, ?, ?, ?, ?, NOW())");
  $stmt->execute([$titulo, $texto, $link, $imagen_rel, $activo]);
  $id = $conn->lastInsertId();

  echo json_encode(['exito'=>true, 'id'=>$id, 'imagen_path'=>$imagen_rel]);
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['exito'=>false]);
}

