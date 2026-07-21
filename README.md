# Meet to Match POC

Prueba de concepto simple para el evento.

El objetivo es demostrar este flujo:

1. Un asistente se registra desde un formulario.
2. Su perfil aparece en la lista de participantes.
3. Busca y abre el perfil de un expositor o participante.
4. Elige un bloque horario disponible y solicita una reunion privada con mensaje.
5. El receptor revisa la solicitud y su horario.
6. Acepta o rechaza; el sistema impide reuniones superpuestas.
7. El solicitante revisa el estado y el horario de la reunion.

El organizador tambien puede importar el listado historico exportado por Luma. La importacion usa el correo para crear o actualizar perfiles sin duplicarlos, omite registros no aprobados por defecto y permite corregir el rol despues de cargar el archivo.

Cada registro manual exige seleccionar una categoria: `Organizador`, `Expositor` o `Asistente`. Para conservarla en las exportaciones de Luma, se deben crear esos tres tipos de entrada con los mismos nombres. El importador tambien reconoce columnas llamadas `Tipo de participante` o `Categoria`.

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
- `horarios.html`: creacion y visualizacion de bloques de la agenda.
- `importar.html`: carga CSV de Luma y correccion de roles.
- `api/`: endpoints PHP y conexion a MySQL.
- `css/`: estilos del POC.
- `js/`: logica del frontend.
- `database.sql`: tablas y datos demo.
- `datos/luma_participantes_demo.csv`: CSV ficticio para probar la importacion.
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

Para probar la carga de participantes, abrir:

```text
http://localhost/MeetToMatch-Reuniones-Perfiles/importar.html
```

El CSV real de Luma contiene datos personales y no debe agregarse al repositorio. Para una demostracion segura se puede usar `datos/luma_participantes_demo.csv`.

Opcionalmente, se puede importar desde consola usando el PHP de XAMPP:

```powershell
C:\xampp\php\php.exe scripts\importar_luma_cli.php "C:\ruta\exportacion-luma.csv"
```

## Alcance

Este POC no incluye login real, chat, sincronizacion con calendarios externos, videollamadas, IA ni integracion directa con la API de Luma. La carga desde Luma se realiza manualmente mediante CSV.
