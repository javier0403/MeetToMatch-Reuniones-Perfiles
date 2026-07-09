<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

$requestMethod = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($requestMethod === 'OPTIONS') {
    http_response_code(200);
    exit;
}

function responder($data, $status = 200)
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function leerJson()
{
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : $_POST;
}

function requerido($data, $campo)
{
    return isset($data[$campo]) && trim((string)$data[$campo]) !== '';
}

function asegurarColumnasSolicitudes(PDO $conn, $nameDb)
{
    $stmt = $conn->prepare("
        SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'solicitudes_reunion' AND COLUMN_NAME = 'disponibilidad_sugerida'
    ");
    $stmt->execute([$nameDb]);

    if ((int)$stmt->fetchColumn() === 0) {
        $conn->exec("ALTER TABLE solicitudes_reunion ADD disponibilidad_sugerida VARCHAR(40) NULL AFTER mensaje");
    }
}

$envPath = __DIR__ . '/../.env';

if (!file_exists($envPath)) {
    responder(['exito' => false, 'mensaje' => 'No se encontro .env'], 500);
}

$env = parse_ini_file($envPath, false, INI_SCANNER_RAW);
$environment = $env['ENVIRONMENT'] ?? 'local';
$prefix = $environment === 'production' ? 'PROD' : 'DEV';

$host = $env[$prefix . '_DB_HOST'] ?? '127.0.0.1';
$port = $env[$prefix . '_DB_PORT'] ?? '3306';
$user = $env[$prefix . '_DB_USER'] ?? 'root';
$password = $env[$prefix . '_DB_PASSWORD'] ?? '';
$nameDb = $env[$prefix . '_DB_NAME'] ?? '';

try {
    $serverDsn = "mysql:host=$host;port=$port;charset=utf8mb4";
    $serverConn = new PDO($serverDsn, $user, $password, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    $serverConn->exec("CREATE DATABASE IF NOT EXISTS `$nameDb` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");

    $dsn = "mysql:host=$host;port=$port;dbname=$nameDb;charset=utf8mb4";
    $conn = new PDO($dsn, $user, $password, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    $conn->exec('SET NAMES utf8mb4');
    asegurarColumnasSolicitudes($conn, $nameDb);
} catch (Exception $e) {
    responder(['exito' => false, 'mensaje' => 'Error de conexion MySQL: ' . $e->getMessage()], 500);
}
