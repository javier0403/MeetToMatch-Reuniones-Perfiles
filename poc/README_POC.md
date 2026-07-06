# POC Meet to Match

Mini sistema para validar el flujo del evento:

1. Registro de participante.
2. Listado y busqueda de participantes/expositores.
3. Perfil simple.
4. Solicitud de reunion privada.
5. Panel de solicitudes recibidas/enviadas.
6. Aceptar o rechazar solicitudes.
7. Ver estado actualizado.

## Stack

- PHP puro
- MySQL
- Bootstrap
- XAMPP

## Instalacion rapida

1. Verificar que `.env` apunte a la base de datos MySQL correcta.
2. Abrir en el navegador:

```text
http://localhost/match-creativo/poc/instalar.php
```

3. Abrir el registro:

```text
http://localhost/match-creativo/poc/registro.html
```

## Flujo demo

1. Registrar un asistente.
2. Ir a participantes.
3. Abrir un expositor.
4. Solicitar reunion.
5. Ir a solicitudes.
6. Cambiar el usuario actual al expositor.
7. Aceptar o rechazar.
8. Cambiar al asistente.
9. Revisar estado en enviadas.

## Nota POC

No hay login real. El usuario actual se guarda en `localStorage` para acelerar la demo.
Esto es intencional: el objetivo es validar el flujo, no construir autenticacion.
