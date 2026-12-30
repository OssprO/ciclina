# Ciclina — Etapa 1: MVP

**Base:** [`SPEC.md`](SPEC.md). Una fase = un PR. Antes de implementar, Claude explica el porqué del diseño; después entrega con pruebas y espera tu aprobación.

## Orden

El calendario llega al teléfono en la fase 2, **antes** que las cuentas. Así se opina pronto sobre lo más importante.

| Fase | Entregable | Cómo se prueba | Cubre |
| --- | --- | --- | --- |
| 0 · Fundamentos | Monorepo, lint con límites hexagonales, CI, Docker Compose, despliegue y respaldo | `curl https://ciclina.osspro.site/api/health` responde con la versión; un respaldo se restaura | RNF-09 |
| 1 · Motor | `packages/cycle` con TDD | Los casos A–F de la spec pasan; cobertura ≥ 95% | §5 |
| 2 · Calendario local | PWA instalable, cuestionario, calendario, inicio y fin de periodo, todo en el dispositivo | Se instala, se anota un periodo y abre en modo avión | RF-10–14, 20–23, 31 |
| 3 · Cuentas y cifrado | Registro por invitación, sesiones, código de recuperación, correo, sincronización, migración de lo local, eliminar cuenta, consentimiento | Dos dispositivos ven lo mismo; en la base solo hay texto cifrado | RF-01–05, §7 |
| 4 · Registro diario | Ánimo, estrés, notas, extras, doble check, señales de consulta | Los escenarios de RF-30–41 como pruebas en navegador | RF-15, 24, 30–41, §4.7 |
| 5 · Avisos | Web Push, agenda por fase, texto discreto, dispositivos, compartir resumen | Llega un aviso con la app cerrada y el teléfono bloqueado, en Android y en iPhone | RF-50–58 |
| 6 · Cierre del MVP | Exportar, auditoría de accesibilidad y seguridad, monitoreo, guías | Lista de aceptación de abajo | RF-06, RNF-01–08 |

## Detalle que no debe faltar

Lo que haces tú en cada fase, paso a paso: [`TAREAS-MANUALES.md`](TAREAS-MANUALES.md).

**Fase 0**
- El VPS ya aloja DepAdmin (puerto 8063, respaldo 3:30), Meditorio (8064, respaldo 3:45) y el CV (8065 y 8066). Ciclina usa el **8067** y respalda a las **4:00**, con su propio proyecto de Compose, carpetas, llave SSH y contraseña de `restic`. Antes de instalar se revisan memoria y disco: será el tercer Postgres.
- `backup.sh local`, que corre antes de cada despliegue, crea el repositorio local si falta. Sin eso, reintentar el primer despliegue fallaría. Se prueba en el ensayo local.
- Mismo mecanismo que DepAdmin: nginx del VPS → `127.0.0.1:${WEB_PORT}` → contenedor web → api → Postgres 18 propio. Usuario `deploy`, imágenes en GHCR, versiones por Conventional Commits, `deploy.sh` con respaldo previo y reversión.
- **Sin IPs en disco:** `access_log off` y `error_log /dev/null crit` en **todos** los bloques del virtual host del VPS (también la redirección a HTTPS) y en el nginx del contenedor. Los de DepAdmin y Meditorio sí guardan IPs: no se copian tal cual; el logger de la API no registra IP, agente, cuerpos ni cabeceras.
- Respaldos con `restic`, cifrados, en el VPS y en B2, con `--keep-within 30d` en ambos (también las copias previas a un despliegue), para que lo borrado desaparezca en 30 días. «30 copias» no es lo mismo: si fallan respaldos, abarcan más días. B2 es opcional.
- Dos roles de Postgres: uno migra, otro usa la app sin permisos de esquema.

**Fase 2**
- El repositorio local es un puerto (`CycleRepository`) con adaptador IndexedDB; en la fase 3 se le suma la sincronización sin tocar los casos de uso.
- Tokens de color y gata desde `docs/diseno/`.
- Service worker propio (`injectManifest`), pensado para recibir los avisos en la fase 5. Él, `index.html` y el manifiesto se sirven con `no-cache`; la CSP lleva `worker-src 'self'`.
- Hay versión nueva: se ofrece «Actualizar»; nunca se recarga sola.

**Fase 3**
- Escribir primero las pruebas del módulo de cifrado (ida y vuelta, IV único, datos asociados alterados, código equivocado).
- `REGISTRATION=invite` por defecto. Las invitaciones se crean con un comando en el servidor.

**Fase 5**
- El cliente cifra el texto de cada aviso con una llave propia del dispositivo; el *service worker* la lee de IndexedDB, descifra y muestra. El servidor solo sabe la hora.
- Un job cada minuto envía lo vencido y avisa a healthchecks.io.
- La parte del servidor parte de la de Meditorio, con los cambios del [ADR-0006](adr/0006-envio-de-avisos.md): reintentos, borrado al enviar, lista de dominios push y nada de agentes de usuario.
- Pruebas obligatorias: dos envíos simultáneos no duplican; un 503 se reintenta; un `endpoint` ajeno se rechaza; el cambio de cuenta no hereda avisos; sin llave se muestra el texto genérico; ni la base ni los logs guardan a qué hora se envió cada aviso.
- Primero se prueba en teléfonos reales y en el dominio real un aviso cifrado mínimo; después se construye la agenda. Se anota la hora prevista y la de llegada.
- El respaldo excluye los datos de `reminder` (la tabla se restaura vacía).

## Aceptación del MVP

- [ ] Instalada en un teléfono y abre sin conexión.
- [ ] El calendario se entiende sin explicación.
- [ ] Anotar el inicio del periodo toma menos de 10 segundos.
- [ ] Llegan los avisos a la hora elegida y en pantalla bloqueada no dicen de qué son.
- [ ] Recuperó su contraseña por correo con el código y conservó sus registros.
- [ ] Exportó sus datos.
- [ ] Borró una cuenta de prueba y ya no está en la base.

## Lo que se reutiliza de DepAdmin y Meditorio, y lo que es nuevo

| Se reutiliza | Es nuevo (dedicarle cuidado) |
| --- | --- |
| Monorepo, hexagonal, ESLint boundaries | Cifrado en el navegador |
| Sesión JWT + refresh rotativo, Argon2id | Service worker propio, modo sin conexión |
| Envío Web Push de Meditorio (servidor) | Avisos cifrados y su prueba en iPhone |
| Problem Details, contratos Zod | Reintentos y borrado de avisos |
| Despliegue, CI/CD, respaldos, avisos, outbox de correo | Sincronización |
| Aviso de privacidad versionado | Prueba de carga y eliminación de cuenta |
