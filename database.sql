CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  apellido VARCHAR(100) NULL,
  correo VARCHAR(150) NOT NULL UNIQUE,
  empresa VARCHAR(150) NULL,
  cargo VARCHAR(120) NULL,
  tipo_usuario ENUM('Asistente','Expositor','Organizador') NOT NULL DEFAULT 'Asistente',
  intereses TEXT NULL,
  busca TEXT NULL,
  descripcion TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS solicitudes_reunion (
  id INT AUTO_INCREMENT PRIMARY KEY,
  solicitante_id INT NOT NULL,
  receptor_id INT NOT NULL,
  mensaje TEXT NULL,
  disponibilidad_sugerida VARCHAR(40) NULL,
  estado ENUM('Pendiente','Aceptada','Rechazada') NOT NULL DEFAULT 'Pendiente',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (solicitante_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  FOREIGN KEY (receptor_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

INSERT INTO usuarios (nombre, apellido, correo, empresa, cargo, tipo_usuario, intereses, busca, descripcion)
VALUES
('Camila', 'Rojas', 'camila.expositora@example.com', 'Magallanes Lab', 'Expositora', 'Expositor', 'Innovacion, tecnologia, emprendimiento', 'Conectar con asistentes interesados en proyectos regionales', 'Charlista invitada del evento. Trabaja en iniciativas de innovacion y colaboracion.'),
('Javier', 'Murillo', 'javier.asistente@example.com', 'INACAP', 'Estudiante', 'Asistente', 'Desarrollo web, networking, startups', 'Contactar expositores y validar ideas de proyecto', 'Asistente interesado en tecnologia y oportunidades de colaboracion.'),
('Freddy', 'Vargas', 'freddy.asistente@example.com', 'INACAP', 'Estudiante', 'Asistente', 'UX, plataformas web, eventos', 'Conocer personas para futuros proyectos', 'Participante del evento enfocado en experiencias digitales.')
ON DUPLICATE KEY UPDATE
  empresa = VALUES(empresa),
  cargo = VALUES(cargo),
  tipo_usuario = VALUES(tipo_usuario),
  intereses = VALUES(intereses),
  busca = VALUES(busca),
  descripcion = VALUES(descripcion);

