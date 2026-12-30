# Tareas manuales

Lo que haces tú, en orden. Lo demás lo hace Claude en cada PR.

**Dónde se corre cada comando**

- **[PC]** tu computadora, dentro del repositorio.
- **[VPS]** el VPS, con tu usuario administrador (con `sudo`).
- **[deploy]** el VPS, después de `sudo -iu deploy`. Sal con `exit`.

`TU_IP` es la IPv4 del VPS y `TU_USUARIO`, tu usuario administrador. **Nunca pegues un secreto en el chat, en un issue ni en el repositorio.**

| Parte | Cuándo |
| --- | --- |
| A. Decisiones | Antes de la fase 0 |
| B. Preparar el VPS y GitHub | Con el PR de la fase 0 abierto y **antes de fusionarlo**: llegar a `main` despliega |
| C. Primer despliegue y respaldos | Al fusionar la fase 0 |
| D. Correo | Antes de fusionar la fase 3 |
| E. Avisos | Antes de fusionar la fase 5 |
| F. Rutina | Siempre |
| G. Abrir al público | Etapa 2 |

Las variables están explicadas en `infra/env.production.example`. Qué hacer cuando algo falla: [`OPERACION.md`](OPERACION.md).

---

## A. Antes de la fase 0

### A1. Decidido (2026-12-29)

- [x] Los documentos se anonimizan y el repositorio es público.
- [x] Plan de la fase 0 y [ADR-0006](adr/0006-envio-de-avisos.md), aprobados.
- [x] `deploy`, equivalente a root, es común a las tres apps durante el MVP. Se revisa antes de abrir al público.

### A2. Ocultar tu correo en los commits

1. En GitHub: **Settings → Emails**. Activa **Keep my email addresses private** y **Block command line pushes that expose my email**.
2. **[PC]** Este repositorio ya usa la dirección noreply. Si lo clonas en otra computadora, configúrala ahí también:

   ```bash
   git config user.email      # debe terminar en @users.noreply.github.com
   ```

---

## B. Preparar el VPS y GitHub

### B1. DNS en Namecheap

1. **Domain List → Manage** (en `osspro.site`) → **Advanced DNS → Add New Record**.
2. Tipo **A Record**, Host `ciclina`, Value `TU_IP`, TTL **Automatic**. Guarda. No agregues un registro `AAAA`.
3. **[PC]** Espera a que responda; puede tardar unos minutos:

   ```bash
   dig +short ciclina.osspro.site         # TU_IP
   dig +short AAAA ciclina.osspro.site    # vacío
   ```

### B2. Revisar el VPS

**[VPS]**

```bash
free -h                 # columna «available»
df -h /                 # espacio libre
uname -m                # x86_64
docker compose version
sudo ss -ltnp | grep -E ':8067\b' || echo "8067 libre"
```

- Avisa antes de seguir si hay menos de 1 GB de memoria disponible, menos de 5 GB de disco, o si `uname` dice `aarch64`.
- Ya están en uso: 8063 (DepAdmin), 8064 (Meditorio), 8065 y 8066 (CV). Si el 8067 no sale libre, **detente**: elige otro y cámbialo en B5 y B6.

### B3. Carpetas

**[VPS]**

```bash
sudo install -d -o deploy -g deploy -m 750 /opt/ciclina
sudo install -d -o deploy -g deploy -m 700 /var/backups/ciclina
```

### B4. Llave SSH para los despliegues

1. **[PC]** Crea una llave solo para Ciclina, sin contraseña porque la usa GitHub:

   ```bash
   ssh-keygen -t ed25519 -N "" -C "github-actions-ciclina" -f ~/.ssh/ciclina_deploy
   scp ~/.ssh/ciclina_deploy.pub TU_USUARIO@TU_IP:/tmp/
   ```

2. **[VPS]** Autorízala. El doble `>>` conserva las de DepAdmin y Meditorio:

   ```bash
   sudo -iu deploy sh -c 'cat >> ~/.ssh/authorized_keys' < /tmp/ciclina_deploy.pub
   rm /tmp/ciclina_deploy.pub
   ```

3. **[PC]** Pruébala. Debe imprimir `ok`:

   ```bash
   ssh -i ~/.ssh/ciclina_deploy -o IdentitiesOnly=yes deploy@TU_IP 'echo ok'
   ```

### B5. Los secretos del VPS

1. **[deploy]** Se generan ahí mismo, al azar:

   ```bash
   cd /opt/ciclina
   test -e .env && echo "YA EXISTE: no sigas"
   ```

2. **[deploy]** Solo si no salió el aviso:

   ```bash
   umask 077
   cat > .env <<EOF
   CICLINA_IMAGE=ghcr.io/osspro/ciclina
   CICLINA_TAG=latest
   WEB_PORT=8067
   POSTGRES_PASSWORD=$(openssl rand -hex 32)
   CICLINA_MIGRATOR_PASSWORD=$(openssl rand -hex 32)
   CICLINA_APP_PASSWORD=$(openssl rand -hex 32)
   RESTIC_PASSWORD=$(openssl rand -hex 32)
   BACKUP_DIR=/var/backups/ciclina
   EOF
   chmod 600 .env
   ls -l .env          # -rw------- deploy deploy
   ```

3. Copia el contenido (`cat .env`) a tu gestor de contraseñas. **Sin `RESTIC_PASSWORD` ningún respaldo se puede abrir.**

Las tres contraseñas de Postgres solo se aplican al crear la base; cambiarlas después en el archivo no cambia la base.

### B6. nginx y HTTPS, sin guardar IPs

Aquí **no** se usa `certbot --nginx`, como en las otras apps: crea por su cuenta un bloque de redirección que sí registraría IPs.

1. **[VPS]** Crea primero el sitio en HTTP:

   ```bash
   sudo install -d -m 755 /var/www/letsencrypt
   sudo tee /etc/nginx/sites-available/ciclina.osspro.site > /dev/null <<'EOF'
   server {
       listen 80;
       listen [::]:80;
       server_name ciclina.osspro.site;
       access_log off;
       error_log /dev/null crit;

       location /.well-known/acme-challenge/ { root /var/www/letsencrypt; }
       location / { return 301 https://$host$request_uri; }
   }
   EOF
   sudo ln -s /etc/nginx/sites-available/ciclina.osspro.site /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   ```

   Si `nginx -t` falla, no recargues: quita el enlace con `sudo rm /etc/nginx/sites-enabled/ciclina.osspro.site`. Las otras apps siguen funcionando.

2. **[VPS]** Saca el certificado y comprueba la renovación:

   ```bash
   sudo certbot certonly --webroot -w /var/www/letsencrypt -d ciclina.osspro.site \
     --deploy-hook "systemctl reload nginx"
   sudo certbot renew --dry-run --cert-name ciclina.osspro.site
   ls /etc/letsencrypt/options-ssl-nginx.conf /etc/letsencrypt/ssl-dhparams.pem
   ```

   Los dos archivos de la última línea deben existir (los creó certbot con las otras apps). Si faltan, avisa.

3. **[VPS]** Agrega el bloque HTTPS:

   ```bash
   sudo tee -a /etc/nginx/sites-available/ciclina.osspro.site > /dev/null <<'EOF'

   server {
       listen 443 ssl;
       listen [::]:443 ssl;
       server_name ciclina.osspro.site;
       access_log off;
       error_log /dev/null crit;

       ssl_certificate /etc/letsencrypt/live/ciclina.osspro.site/fullchain.pem;
       ssl_certificate_key /etc/letsencrypt/live/ciclina.osspro.site/privkey.pem;
       include /etc/letsencrypt/options-ssl-nginx.conf;
       ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

       location / {
           proxy_pass http://127.0.0.1:8067;
           proxy_http_version 1.1;
           proxy_set_header Host $host;
           proxy_set_header X-Forwarded-For $remote_addr;
           proxy_set_header X-Forwarded-Proto $scheme;
           client_max_body_size 1m;
           proxy_read_timeout 60s;
       }
   }
   EOF
   sudo nginx -t && sudo systemctl reload nginx
   ```

4. **[PC]** Un **502** es lo correcto: la app aún no corre.

   ```bash
   curl -sI http://ciclina.osspro.site/marca-http-123  | head -1    # 301
   curl -sI https://ciclina.osspro.site/marca-https-123 | head -1   # 502
   ```

5. **[VPS]** Comprueba que esas visitas no quedaron registradas:

   ```bash
   sudo grep -rlE 'marca-https?-123' /var/log/nginx/ || echo "sin registro: correcto"
   ```

6. **[PC]** Comprueba que las otras dos apps siguen bien:

   ```bash
   curl -s https://depadmin.osspro.site/api/health; echo
   curl -s https://meditorio.osspro.site/api/health; echo
   ```

### B7. GitHub

1. **Settings → Environments → New environment**: `production`. En **Deployment branches and tags** elige **Selected branches and tags** y agrega solo `main`.
2. **[PC]** Guarda los secretos en ese entorno, para que ninguna otra rama pueda leerlos:

   ```bash
   R="--env production -R OssprO/ciclina"
   IP=$(dig +short ciclina.osspro.site)
   echo "$IP"                  # la IPv4 de tu VPS; si sale vacío, no sigas
   ssh-keyscan -t ed25519 "$IP" 2>/dev/null | grep -v '^#' > /tmp/ciclina_host
   cat /tmp/ciclina_host       # una línea con «ssh-ed25519»; si sale vacío, no sigas
   gh secret set DEPLOY_HOST $R --body "$IP"
   gh secret set DEPLOY_USER $R --body deploy
   gh secret set DEPLOY_SSH_KEY $R < ~/.ssh/ciclina_deploy
   gh secret set DEPLOY_KNOWN_HOSTS $R < /tmp/ciclina_host
   gh variable set APP_URL $R --body https://ciclina.osspro.site
   gh secret list $R           # deben salir cuatro
   ```

   Si tu SSH no usa el puerto 22, agrega `-p PUERTO` a `ssh-keyscan` y crea la variable `DEPLOY_PORT`.

3. Compara la huella; las dos líneas deben coincidir:

   ```bash
   ssh-keygen -lf /tmp/ciclina_host                                # [PC]
   sudo ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub           # [VPS]
   ```

4. **Settings → Rules → Rulesets → New branch ruleset**: nombre `main`, **Enforcement: Active**, destino **Default branch**. Activa **Restrict deletions**, **Block force pushes**, **Require a pull request before merging** (0 aprobaciones) y **Require status checks to pass**, con `checks`, `integration`, `audit` y `rehearsal`.
5. **Settings → Advanced Security**: activa **Dependabot alerts**, **Dependabot security updates**, **Secret scanning** con **Push protection** y **Private vulnerability reporting**.

---

## C. Primer despliegue y respaldos

### C1. Desplegar

1. Revisa y fusiona el PR de la fase 0. En **Actions** corre **Deploy**, que incluye la CI.
2. Es probable que el primer **Deploy** falle con `denied`: las imágenes nacen privadas. En tu perfil de GitHub, **Packages → ciclina-api → Package settings → Change visibility → Public**. Repite con `ciclina-web` y pulsa **Re-run failed jobs**. No contienen secretos.
3. **[PC]** Comprueba:

   ```bash
   curl -s https://ciclina.osspro.site/api/health; echo         # "ok" y la versión
   curl -s https://ciclina.osspro.site/api/health/ready; echo   # la base responde
   ```

4. **[PC]** GitHub ya tiene la llave privada y funciona. Bórrala: `rm ~/.ssh/ciclina_deploy`. Conserva el `.pub`.

Si algo falla, **[deploy]**: `cd /opt/ciclina && docker compose ps` y `docker compose logs --tail 50 migrate api web`.

### C2. Backblaze B2

Usa tu cuenta actual, con **bucket y llave propios**: Meditorio comparte los de DepAdmin, pero aquí conviene que una llave robada no abra los demás respaldos.

1. **Buckets → Create a Bucket**: nombre `ciclina-respaldos-` y letras al azar, **Private**, Object Lock apagado.
2. En ese bucket, **Lifecycle Settings → Keep only the last version of the file**. Es obligatorio: sin esto, lo borrado no desaparece en 30 días.
3. Anota el **Endpoint**.
4. **Application Keys → Add a New Application Key**: `ciclina-restic`, solo ese bucket, **Read and Write**. Guarda `keyID` y `applicationKey` en tu gestor; el segundo se ve una sola vez.

### C3. healthchecks.io y UptimeRobot

1. En healthchecks.io crea **otro proyecto**, `Ciclina`, para que no se mezcle con la revisión `backup` de DepAdmin. En **Settings** genera su **Ping key**.
2. En UptimeRobot, **New monitor → HTTP(s)**: `https://ciclina.osspro.site/api/health/ready`, cada 5 minutos.

### C4. Conectar y probar los respaldos

1. **[deploy]** Abre el archivo con `nano /opt/ciclina/.env` y agrega al final, con tus valores:

   ```
   RESTIC_REMOTE_REPOSITORY=s3:TU_ENDPOINT/TU_BUCKET/ciclina
   B2_KEY_ID=
   B2_APPLICATION_KEY=
   HEALTHCHECKS_PING_URL=https://hc-ping.com/TU_PING_KEY
   ```

2. **[deploy]** Prueba todo el ciclo:

   ```bash
   cd /opt/ciclina
   ./backup.sh init        # crea los dos repositorios
   ./backup.sh             # un respaldo completo
   ./backup.sh list        # una copia en el VPS y otra en B2
   ./restore-test.sh       # debe terminar en OK
   ```

3. **[deploy]** `crontab -e` y agrega, sin tocar las líneas de DepAdmin (3:30) ni Meditorio (3:45):

   ```
   0 4 * * * /opt/ciclina/backup.sh >> /var/backups/ciclina/backup.log 2>&1
   ```

4. En healthchecks.io, pon `backup` en periodo de 1 día y `restore-test` en 90 días.
5. Copia las líneas nuevas del `.env` a tu gestor.
6. Al día siguiente, **[deploy]** `tail /var/backups/ciclina/backup.log`.

**Nunca corras estos scripts como root ni con `sudo`:** dejan archivos que `deploy` no puede leer, y se detienen los respaldos y los despliegues. Ya pasó en DepAdmin.

---

## D. Correo (fase 3)

1. En Resend, revisa si tu plan admite otro dominio. Si no, avisa: se decide antes de seguir.
2. **Domains → Add Domain**: `ciclina.osspro.site`. Copia a Namecheap (**Advanced DNS**) los registros que muestre, tal cual, sin tocar los de DepAdmin. Pulsa **Verify**.
3. Apaga el seguimiento de aperturas y clics de ese dominio.
4. **API Keys → Create**: `ciclina-vps`, permiso **Sending access**, solo ese dominio.
5. **Reparte la cuota.** Las apps comparten el límite diario de la cuenta, y DepAdmin tiene reservados 90 correos. Por ejemplo, agrega o cambia `EMAIL_DAILY_LIMIT=60` en `/opt/depadmin/.env` y corre ahí `docker compose up -d api`; Ciclina usaría 30.
6. **[deploy]** Agrega al `.env` de Ciclina `JWT_SECRET` (con `openssl rand -hex 32`) y las variables de correo que indique el PR. Copia todo a tu gestor.
7. Después de desplegar: crea las invitaciones con el comando que traiga el PR, registra una cuenta de prueba, recupera su contraseña con el código y bórrala.

---

## E. Avisos (fase 5)

### E1. Llaves VAPID

Son propias de Ciclina; **no copies las de Meditorio**. Se generan una sola vez: si cambian, nadie recibe avisos hasta volver a abrir la app.

1. **[PC]** En la rama de la fase 5: `pnpm install && pnpm vapid:generate`. Imprime el par.
2. **[deploy]** Agrégalo al `.env`, **antes** de fusionar:

   ```
   VAPID_PUBLIC_KEY=
   VAPID_PRIVATE_KEY=
   VAPID_SUBJECT=https://ciclina.osspro.site
   ```

3. Comprueba que tienen valor, sin mostrar la privada:

   ```bash
   sed -n -E 's/^(VAPID_[A-Z_]+)=(.*)$/\1 \2/p' /opt/ciclina/.env | awk '{print $1, length($2)}'
   ```

   Pública 87, privada 43, subject 27. Con un par inválido la API no arranca y el despliegue se revierte.

4. Guarda el par en tu gestor y limpia la terminal.

### E2. Probar en teléfonos reales

En cada teléfono, con una **cuenta de prueba sin datos reales**.

**Android (Chrome)**

1. Abre el sitio → menú ⋮ → **Instalar app**. Ábrela desde su ícono.
2. **Ajustes → Avisos → Activar → Permitir**.
3. **Probar aviso**: llega enseguida y dice «Tienes una novedad».
4. **Probar en 2 minutos**: cierra la app también desde Recientes y bloquea el teléfono.
5. Si tarda mucho: **Ajustes del teléfono → Apps → Chrome → Batería → Sin restricciones**. En Meditorio tardó 26 s con el teléfono bloqueado.

**iPhone (iOS 16.4 o posterior).** Meditorio nunca se probó aquí; es la prueba más importante.

1. Abre el sitio en Safari → **Compartir → Agregar a inicio**. Ábrela desde el ícono; en una pestaña de Safari no hay avisos.
2. Repite los pasos 2 a 4 de Android.

Si no tienes un iPhone, pide uno prestado o deja escrito que ese caso no está probado.

| Fecha | Teléfono y sistema | Prevista | Llegó | ¿App cerrada y bloqueado? |
| --- | --- | --- | --- | --- |
| | | | | |

Comprueba también:

- [ ] Modo avión, pasa la hora, vuelve la red: llega **un** aviso.
- [ ] Al cerrar sesión, ya no llegan avisos.
- [ ] Al apagar un tipo de aviso, ese no llega.

---

## F. Rutina

| Cuándo | Qué |
| --- | --- |
| Llega un correo de healthchecks.io o UptimeRobot | **[deploy]** `docker compose ps`, los logs y `backup.log` |
| Cada mes | Revisa los PR de Dependabot; fusiona si CI pasa |
| Cada 3 meses | **[deploy]** `./restore-test.sh` |
| Un despliegue salió mal | **[deploy]** `./deploy.sh VERSION_ANTERIOR`, con un número de **Releases** |
| Cada fase | Revisa el PR, pruébala en tu teléfono y apruébala antes de la siguiente |

---

## G. Antes de abrir al público (Etapa 2)

- [ ] Decidir si `deploy` se separa por app o Ciclina pasa a otro VPS.
- [ ] Una ginecóloga revisa las reglas y los textos médicos.
- [ ] Una persona abogada revisa el aviso de privacidad y los términos.
- [ ] Búsqueda del nombre «Ciclina» en el IMPI.
- [ ] Prueba de carga y de seguridad sin hallazgos altos abiertos.
