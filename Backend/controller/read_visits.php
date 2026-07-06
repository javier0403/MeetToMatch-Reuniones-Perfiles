<?php
header('Content-Type: application/json');
$archivo = __DIR__ . '/log_estadistica.json';
$visitas = 0;
$fecha = '';
if (file_exists($archivo)) {
    $contenido = file_get_contents($archivo);
    $datos = json_decode($contenido, true);
    if ($datos !== null && is_array($datos) && count($datos) > 0) {
        $ultimo = $datos[0];
        $visitas = $ultimo['visitas'];
        $fecha = $ultimo['fecha'];
    }
}
echo json_encode([
    "exito" => true,
    "visitas" => $visitas,
    "fecha" => $fecha
]);