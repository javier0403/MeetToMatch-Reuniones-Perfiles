<?php
// responder_contacto.php - Controlador que redirige al HTML
$token = $_GET['token'] ?? null;

// Detectar entorno y configurar URL base
$is_local = (isset($_SERVER['HTTP_HOST']) &&
            ($_SERVER['HTTP_HOST'] === 'localhost' ||
            $_SERVER['HTTP_HOST'] === '127.0.0.1' ||
            strpos($_SERVER['HTTP_HOST'], 'localhost:') === 0));

$base_url = $is_local
    ? 'http://localhost/match-creativo'
    : 'https://test.matchcreativo.cl';

if ($token) {
    header("Location: " . $base_url . "/Frontend/views/responder_contacto.html?token=" . urlencode($token));
    exit;
} else {
    // Si no hay token, redirigir a la página de inicio
    header("Location: " . $base_url . "/index.html");
    exit;
}
?>
