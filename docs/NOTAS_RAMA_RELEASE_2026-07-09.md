# Notas de rama - Release/jmurillo/2026-07-09

Esta nota guarda la informacion necesaria para entender y mantener el flujo actual del POC Meet to Match.

## Objetivo funcional

El POC permite que una persona registrada pueda:

1. Ver participantes y expositores.
2. Abrir un perfil sin salir de la pagina.
3. Solicitar una reunion privada.
4. Indicar una disponibilidad simple para el contexto del evento.
5. Enviar correo al receptor de la solicitud.
6. El receptor entra a su panel, ve el perfil/resumen del solicitante y acepta o rechaza.
7. El solicitante puede revisar el estado de su solicitud.

El enfoque es de evento en vivo, no agenda formal. Por eso no se usa Google Calendar obligatorio ni fechas futuras complejas.

## Rama y commits relevantes

Rama actual esperada:

```text
Release/jmurillo/2026-07-09
```

Ramas previas importantes:

```text
feature/Jmurillo/2026-09-07/correos-solicitudes-reunion
feature/jmurillo/2026-09-07/disponibilidad-sugerida-reunion
```

Commits relevantes:

```text
fe81bfe Agrega correos para solicitudes de reunion
cca7493 Agrega disponibilidad sugerida a solicitudes
```

## Archivos principales

### Backend

```text
api/db.php
api/usuarios.php
api/solicitudes.php
api/mail.php
```

Responsabilidades:

- `api/db.php`: carga `.env`, conecta a MySQL y asegura columnas necesarias.
- `api/usuarios.php`: CRUD simple de usuarios/perfiles.
- `api/solicitudes.php`: CRUD de solicitudes, valida datos y llama al envio de correo.
- `api/mail.php`: envio SMTP con PHPMailer y generacion del enlace al panel de solicitudes.

### Frontend

```text
index.html
registro.html
participantes.html
solicitudes.html
js/app.js
js/registro.js
js/participantes.js
js/solicitudes.js
css/app.css
```

Responsabilidades:

- `participantes.html` + `js/participantes.js`: listado, modal de perfil y formulario de solicitud.
- `solicitudes.html` + `js/solicitudes.js`: panel de solicitudes recibidas/enviadas y acciones aceptar/rechazar.
- `js/app.js`: helpers comunes, usuario demo en `localStorage`, navbar, funciones API.
- `css/app.css`: estilos MeetToMatch, navbar, footer, botones, tabs, tarjetas y estados.

## Base de datos

Base usada en local:

```text
meet_to_match_poc
```

Tabla principal de usuarios:

```sql
usuarios
```

Campos esperados:

```text
id
nombre
apellido
correo
empresa
cargo
tipo_usuario
intereses
busca
descripcion
created_at
```

Tabla de solicitudes:

```sql
solicitudes_reunion
```

Campos esperados:

```text
id
solicitante_id
receptor_id
mensaje
disponibilidad_sugerida
estado
created_at
updated_at
```

Estados validos:

```text
Pendiente
Aceptada
Rechazada
```

Disponibilidades validas:

```text
Ahora
En 15 minutos
En 30 minutos
Despues de la charla
```

Nota: si ven columnas antiguas como `fecha_reunion` o `duracion_minutos`, fueron de una prueba descartada de calendario. El flujo actual no depende de ellas.

## Configuracion .env necesaria

El archivo `.env` real no debe subirse a Git. Debe existir en la raiz del proyecto.

Ejemplo funcional local:

```env
ENVIRONMENT=local

; Credenciales de desarrollo local
DEV_DB_HOST=localhost
DEV_DB_PORT=3306
DEV_DB_USER=root
DEV_DB_PASSWORD=
DEV_DB_NAME=meet_to_match_poc

; URLs para enlaces enviados por correo
BASE_URL=https://test.matchcreativo.cl
DEV_BASE_URL=http://localhost/MeetToMatch-Reuniones-Perfiles

; Correo SMTP del POC
MAIL_ENABLED=true
MAIL_HOST=mail.matchcreativo.cl
MAIL_PORT=587
MAIL_USERNAME=developers@matchcreativo.cl
MAIL_PASSWORD=REEMPLAZAR_CON_PASSWORD_REAL
MAIL_FROM=developers@matchcreativo.cl
MAIL_FROM_NAME="Meet to Match POC"
```

Importante:

- `DEV_BASE_URL` debe apuntar al nombre exacto de la carpeta en `htdocs`.
- `MAIL_ENABLED=true` activa el envio real de correos.
- Si `MAIL_ENABLED=false`, la solicitud se guarda igual, pero no se envia correo.

## Composer / PHPMailer

El envio SMTP depende de PHPMailer.

Archivos versionados:

```text
composer.json
composer.lock
```

Carpeta no versionada:

```text
vendor/
```

Si falta `vendor`, ejecutar en la raiz del proyecto:

```bash
composer install
```

## Flujo de solicitud

1. Usuario actual se toma desde `localStorage` con clave:

```text
poc_usuario_id
```

2. En `participantes.html`, el usuario abre un perfil.
3. Al presionar `Solicitar reunion`, se abre un modal.
4. El modal envia:

```json
{
  "solicitante_id": 3,
  "receptor_id": 12,
  "mensaje": "...",
  "disponibilidad_sugerida": "En 15 minutos"
}
```

5. `api/solicitudes.php` valida:

- solicitante y receptor obligatorios.
- solicitante distinto del receptor.
- no duplicar solicitud pendiente con la misma persona.
- disponibilidad dentro de las opciones permitidas.

6. Se inserta la solicitud con estado `Pendiente`.
7. Se llama a `enviarCorreoSolicitudReunion()` en `api/mail.php`.
8. El receptor recibe correo con boton hacia:

```text
http://localhost/MeetToMatch-Reuniones-Perfiles/solicitudes.html?usuario=ID_RECEPTOR
```

9. `js/solicitudes.js` lee `?usuario=...`, selecciona ese usuario demo y carga sus solicitudes recibidas.
10. El receptor acepta o rechaza.

## Correo

El correo incluye:

- Nombre del solicitante.
- Empresa.
- Cargo.
- Disponibilidad sugerida.
- Mensaje.
- Boton `Ver solicitud`.

No se envia invitacion de Google Calendar. Esto fue descartado porque el POC se usa durante el evento y no como agenda formal.

## Pruebas manuales recomendadas

### Ver API de usuarios

```text
http://localhost/MeetToMatch-Reuniones-Perfiles/api/usuarios.php
```

Debe responder JSON con `exito: true`.

### Ver API de solicitudes

```text
http://localhost/MeetToMatch-Reuniones-Perfiles/api/solicitudes.php
```

Debe responder JSON con solicitudes.

### Probar solicitud valida

Desde la UI:

1. Entrar como usuario demo.
2. Ir a participantes.
3. Abrir perfil de otra persona.
4. Elegir disponibilidad.
5. Enviar solicitud.
6. Revisar correo del receptor.
7. Abrir el boton del correo.
8. Aceptar o rechazar.

### Validar disponibilidad invalida por API

Una disponibilidad como `Ayer` debe devolver error 400:

```json
{
  "exito": false,
  "mensaje": "Disponibilidad sugerida invalida"
}
```

## Conflicto CSS resuelto

Archivo afectado:

```text
css/app.css
```

Conflicto original:

- Rama local tenia navbar con `--poc-primary`.
- Rama remota agregaba footer oscuro y links blancos.

Resolucion aplicada:

- Navbar queda con `--poc-primary`.
- Footer queda con `--poc-dark`.
- Texto/link de navbar y footer queda blanco.
- Hover del footer usa `--poc-primary`.

Bloque esperado:

```css
.navbar {
  background: var(--poc-primary);
}

.footer {
  background: var(--poc-dark);
  border-top: 1px solid rgba(255, 255, 255, 0.12);
}

.navbar .navbar-brand,
.navbar .nav-link,
.navbar .navbar-text,
.footer .nav-link,
.footer .navbar-brand {
  color: #fff !important;
}

.footer .nav-link:hover {
  color: var(--poc-primary) !important;
}
```

No deben quedar markers:

```text
CONFLICT_START
CONFLICT_SEPARATOR
CONFLICT_END
```

## Cosas fuera del alcance del POC

No implementar por ahora:

- Chat.
- Videollamadas.
- Agenda completa.
- Google Calendar obligatorio.
- Matchmaking automatico.
- IA.
- Roles complejos.
- Recuperacion de password.
- Notificaciones avanzadas.
- Integraciones externas.

## Nota de criterio

Este POC debe privilegiar claridad y demostracion del flujo. Si el flujo funciona de punta a punta en el evento, cumple el objetivo.

