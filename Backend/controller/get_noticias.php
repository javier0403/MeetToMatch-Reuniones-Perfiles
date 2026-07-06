<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit(); }

require_once __DIR__ . '/../models/conexion.php';

$solo_activas = isset($_GET['solo_activas']) && $_GET['solo_activas'] == '1';
$limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 0;

try {
  $sql = "SELECT id, titulo, texto, link, imagen_path, fecha, activo FROM noticias";
  $where = [];
  if ($solo_activas) { $where[] = "(activo = 1 OR activo IS NULL)"; }
  if ($where) { $sql .= " WHERE " . implode(' AND ', $where); }
  $sql .= " ORDER BY fecha DESC";
  if ($limit > 0) { $sql .= " LIMIT " . intval($limit); }
  $stmt = $conn->query($sql);
  $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
  echo json_encode(['exito'=>true, 'noticias'=>$rows]);
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['exito'=>false]);
}

