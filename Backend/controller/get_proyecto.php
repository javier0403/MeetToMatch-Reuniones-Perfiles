<?php
header("Access-Control-Allow-Origin: *");
header('Content-Type: application/json');
require_once __DIR__ . '/../models/conexion.php';


if (isset($_GET['id'])) {
    $id_proyecto = $_GET['id'];

    // Obtener información del proyecto con datos del creativo y categoría
    $stmt = $conn->prepare("
        SELECT
            p.id_proyectos,
            p.titulo_proyecto,
            p.descripcion,
            p.que_hacemos,
            p.por_que_lo_hacemos,
            p.como_lo_hacemos,
            p.spotify_url,
            p.id_pcreativa,
            pc.nombre as creativo_nombre,
            pc.apellido as creativo_apellido,
            pc.foto_perfil,
            c.nombre_categoria
        FROM
            proyectos p
        LEFT JOIN perfil_creativo pc ON p.id_pcreativa = pc.id_pcreativa
        LEFT JOIN categorias c ON pc.id_categoria = c.id_categoria
        WHERE p.id_proyectos = ?
    ");
    $stmt->execute([$id_proyecto]);
    $proyecto = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$proyecto) {
        echo json_encode(['exito' => false, 'mensaje' => 'Proyecto no encontrado']);
        exit;
    }

    // Obtener todas las imágenes del proyecto
    $stmt_imagenes = $conn->prepare("
        SELECT
            id_imagen,
            TO_BASE64(imagen) AS imagen_base64
        FROM
            proyecto_imagenes
        WHERE id_proyecto = ?
        ORDER BY id_imagen
    ");
    $stmt_imagenes->execute([$id_proyecto]);
    $imagenes = $stmt_imagenes->fetchAll(PDO::FETCH_ASSOC);

    $proyecto['imagenes'] = $imagenes;

    // Obtener hitos del proyecto
    $stmt_hitos = $conn->prepare("
        SELECT
            id_hito,
            nombre_hito,
            fecha_hito,
            descripcion_hito,
            orden
        FROM
            hitos_proyectos
        WHERE id_proyecto = ?
        ORDER BY fecha_hito ASC, orden ASC
    ");
    $stmt_hitos->execute([$id_proyecto]);
    $hitos = $stmt_hitos->fetchAll(PDO::FETCH_ASSOC);

    
    $stmt_colabs = $conn->prepare("\n        SELECT\n            pc.id_pcreativa,\n            pc.nombre,\n            pc.apellido,\n            pc.foto_perfil,\n            c.nombre_categoria\n        FROM solicitudes_proyecto s\n        JOIN perfil_creativo pc ON s.id_creativo_solicitante = pc.id_pcreativa\n        LEFT JOIN categorias c ON pc.id_categoria = c.id_categoria\n        WHERE s.id_proyecto = ? AND s.estado = 'aceptada'\n        ORDER BY s.id_solicitud DESC\n    ");
    $stmt_colabs->execute([$id_proyecto]);
    $colabs = $stmt_colabs->fetchAll(PDO::FETCH_ASSOC);

    // Convertir foto_perfil a base64 para cada colaborador
    foreach ($colabs as &$col) {
        if (!empty($col['foto_perfil'])) {
            $col['foto_perfil_base64'] = 'data:image/jpeg;base64,' . base64_encode($col['foto_perfil']);
        } else {
            $col['foto_perfil_base64'] = null;
        }
        unset($col['foto_perfil']);
    }
    unset($col);

    $proyecto['colaboradores'] = $colabs;


    $proyecto['hitos'] = $hitos;

    
    if ($proyecto['foto_perfil']) {
        $proyecto['foto_perfil_base64'] = 'data:image/jpeg;base64,' . base64_encode($proyecto['foto_perfil']);
    } else {
        $proyecto['foto_perfil_base64'] = null;
    }

    unset($proyecto['foto_perfil']);

    echo json_encode(['exito' => true, 'proyecto' => $proyecto]);
} else {
    
    $stmt = $conn->prepare("
        SELECT
            p.id_proyectos,
            p.titulo_proyecto,
            p.descripcion,
            (
                SELECT TO_BASE64(imagen)
                FROM proyecto_imagenes
                WHERE id_proyecto = p.id_proyectos
                LIMIT 1
            ) AS imagen_base64
        FROM
            proyectos p
        ORDER BY p.id_proyectos DESC
    ");
    $stmt->execute();
    $proyectos = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode(['exito' => true, 'proyectos' => $proyectos]);
}
