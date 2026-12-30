# Despliegue

```
Navegador ──HTTPS──▶ nginx del servidor ──127.0.0.1:8067──▶ web (nginx: app y cabeceras) ──/api──▶ api ──▶ db (Postgres 18)
```

Solo `web` se publica, y solo en `127.0.0.1`. HTTPS es obligatorio fuera de `localhost`: sin él, el navegador no permite instalar la app, cifrar ni recibir avisos.

## En nuestro VPS

Los pasos de una sola vez están en [`TAREAS-MANUALES.md`](TAREAS-MANUALES.md). Después, cada cambio en `main` se publica solo (`.github/workflows/deploy.yml`):

1. CI completa, incluido el ensayo de operación.
2. Versión calculada desde los commits ([ADR-0010](adr/0010-versiones-y-ramas.md)) e imágenes en GHCR.
3. Copia por SSH de `docker-compose.yml` y los scripts, y `deploy.sh`: respalda, migra, reemplaza y, si la versión nueva no queda sana, regresa a la anterior.
4. Publicación en **Releases**.

## Autoalojar

Necesitas Docker con Compose 2 o posterior, `openssl` y un proxy con HTTPS.

1. Copia a una carpeta el contenido de `infra/`: `docker-compose.yml`, `env.production.example`, `postgres/` y los `*.sh`.
2. Ahí mismo:

   ```bash
   ./init-env.sh                  # escribe .env con contraseñas al azar
   docker compose up -d --wait
   curl http://127.0.0.1:8067/api/health
   ```

3. Apunta tu proxy a `127.0.0.1:8067`. Que envíe `X-Forwarded-For` y `X-Forwarded-Proto` y **no guarde IPs**; hay un ejemplo de nginx en `infra/nginx/`.
4. Guarda una copia del `.env` fuera del servidor.

**Respaldos (opcional).** Crea la carpeta de `BACKUP_DIR`, a nombre de quien correrá los scripts, y programa `./backup.sh` cada noche. La copia externa y los avisos se activan al llenar sus variables.

**Actualizar.** `./deploy.sh VERSION`, que respalda antes; requiere la carpeta de respaldos.

Las variables están explicadas en [`infra/env.production.example`](../infra/env.production.example).
