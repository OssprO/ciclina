# Operación

Comandos en `/opt/ciclina`, como `deploy` (`sudo -iu deploy`). **Nunca como root:** los scripts se niegan, porque dejarían archivos que detienen los respaldos y los despliegues.

## Día a día

| Para | Haz |
| --- | --- |
| Ver el estado | `docker compose ps` |
| Ver los logs | `docker compose logs --since 1h api` |
| Volver a una versión | `./deploy.sh 0.1.2` (número de **Releases**) |
| Desplegar otra vez | GitHub: **Actions → Deploy → Run workflow** |
| Respaldar ahora | `./backup.sh` |
| Ver los respaldos | `./backup.sh list` |
| Probar la restauración | `./restore-test.sh`, cada 3 meses |
| Actualizar Postgres 18.x | `./backup.sh && docker compose pull db && docker compose up -d --wait` |

Los logs no llevan IPs, rutas completas ni mensajes de error ([ADR-0007](adr/0007-registros-sin-datos-personales.md)): dicen el tipo de error, su código y en qué línea ocurrió. nginx no guarda nada; un 502 se investiga con `docker compose ps`.

## Restaurar

`./restore-test.sh` solo comprueba: usa una base aparte. Para reemplazar la base de verdad:

```bash
./backup.sh list                 # elige la copia
./restore.sh                     # la última de este servidor
./restore.sh ID --remote         # o una de B2
```

Pide confirmación y respalda antes lo que hay. Se pierde todo lo posterior a esa copia, y los avisos vuelven cuando cada dispositivo abre la app.

**Servidor perdido.** Sigue [`TAREAS-MANUALES.md`](TAREAS-MANUALES.md) (parte B) en uno nuevo con el `.env` guardado. Despliega, corre `./backup.sh init` y luego `./restore.sh latest --remote`. Al restaurar pueden volver cuentas borradas en los últimos 30 días; la fase 3 agrega la lista para borrarlas otra vez.

## Si algo falla

| Síntoma | Causa probable |
| --- | --- |
| 502 | Un contenedor no está sano, o `WEB_PORT` no es el del virtual host |
| Deploy: `denied` | Las imágenes de GHCR siguen privadas |
| Deploy: `did not come up healthy` | Regresó a la anterior. Mira el motivo en el servidor: `docker compose logs --tail 50 migrate api web` (no sale en Actions porque es público) |
| `migrate`: `P3009` o `P3018` | Falló una migración; ver abajo |
| `backup: … is not deploy's` | Algo corrió como root. Haz el `chown` que indica |
| `restic` termina con error de llave | `B2_KEY_ID` o `B2_APPLICATION_KEY` incompletas en el `.env` |
| `set RESTIC_PASSWORD` | Falta en el `.env`: aquí no hay respaldos sin cifrar |

## Si falla una migración

La versión anterior sigue funcionando, pero Prisma rechaza cualquier migración nueva hasta aclarar la que falló. Su nombre está en `docker compose logs migrate`.

1. Comprueba que no dejó cambios a medias. Lo normal es que no: Postgres deshace el archivo completo si algo falla, salvo que use `CREATE INDEX CONCURRENTLY` o sus propias transacciones.
2. Márcala como deshecha:

   ```bash
   docker compose run --rm migrate node_modules/.bin/prisma migrate resolve --rolled-back NOMBRE
   ```

3. Corrige la migración en un PR y despliega.

Si quedó a medias, usa `./restore.sh` con la copia que `deploy.sh` hizo justo antes.
