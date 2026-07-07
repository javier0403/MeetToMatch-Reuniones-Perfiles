# Meet to Match POC

Prueba de concepto simple para el evento.

El objetivo es demostrar este flujo:

1. Un asistente se registra desde un formulario.
2. Su perfil aparece en la lista de participantes.
3. Busca y abre el perfil de un expositor o participante.
4. Solicita una reunion privada con mensaje.
5. El receptor revisa la solicitud.
6. Acepta o rechaza.
7. El solicitante revisa el estado.

## Stack

- PHP puro
- Bootstrap
- MySQL
- XAMPP

## Estructura

- `index.html`: entrada breve del evento.
- `registro.html`: formulario para crear perfil.
- `participantes.html`: listado, busqueda y perfil de participantes.
- `solicitudes.html`: panel para revisar solicitudes recibidas/enviadas.
- `api/`: endpoints PHP y conexion a MySQL.
- `css/`: estilos del POC.
- `js/`: logica del frontend.
- `database.sql`: tablas y datos demo.
- `instalar.php`: crea la base/tablas y carga datos demo.
- `docs/`: documentacion de apoyo.

## Abrir

Primero ejecutar el instalador:

```text
http://localhost/MeetToMatch-Reuniones-Perfiles/instalar.php
```

Luego abrir:

```text
http://localhost/MeetToMatch-Reuniones-Perfiles/
```

Reemplazar `NOMBRE_CARPETA` por el nombre real de la carpeta dentro de `htdocs`.

## Alcance

Este POC no incluye login real, chat, calendario, videollamadas, IA, empresas ni integraciones. Esta hecho para validar el flujo principal rapidamente.
