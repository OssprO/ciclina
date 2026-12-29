# Ciclina — Seguridad y privacidad

## Amenazas y respuesta

| Amenaza | Respuesta |
| --- | --- |
| Roban la base de datos o un respaldo | Registros cifrados en el dispositivo; contraseñas con Argon2id; respaldos cifrados |
| El administrador curiosea | No puede descifrar |
| Extraños se registran en el subdominio | Registro por invitación |
| XSS | CSP estricta, sin HTML sin escapar, pocas dependencias, llave no extraíble |
| Fuerza bruta o sondeo de correos | Rate limit, respuestas idénticas, sal falsa en `prelogin` |
| Usan el alta de avisos para que la API llame a direcciones internas (SSRF) | Solo dominios de servicios push conocidos, HTTPS y sin redirecciones |
| Las horas de los avisos revelan el ciclo | Se borran al enviarse, no entran en los respaldos y los logs solo llevan totales |
| Roban la llave VAPID | Solo en el `.env`; para enviar hace falta además el `endpoint`. Se rota y cada dispositivo se vuelve a suscribir al abrir la app |
| Otra app del mismo VPS es vulnerada | Red, base, llaves y contraseñas propias. **Riesgo aceptado para el MVP:** `deploy` equivale a root y es común a las tres apps; se revisa antes de abrir al público |
| Alguien toma su teléfono | Bloqueo del teléfono; texto discreto en avisos; PIN en la Etapa 2 |
| Dependencia comprometida | Lockfile, auditoría en CI, Dependabot, scripts de instalación bloqueados |

**Fuera de alcance, y se dice:** un servidor malicioso que entregue código alterado, y un teléfono con malware. Sin PIN, quien tenga el teléfono desbloqueado ve los datos.

## Reglas que no se rompen

1. Ningún dato de salud sale del dispositivo sin cifrar: ni en la API, ni en registros de error, ni en avisos.
2. No se guardan IPs ni agentes de usuario.
3. Cero recursos de terceros en el navegador (fuentes, analítica, CDN).
4. Ningún secreto en el repositorio ni en las imágenes.
5. Nunca datos reales en pruebas, semillas, capturas o issues.
6. El `endpoint` de una suscripción es secreto: no se registra ni se devuelve por la API.
7. Cada consulta filtra por la usuaria de la sesión; el identificador nunca viene del cuerpo.

## Tu lista, punto por punto

| Punto | Cómo | Fase |
| --- | --- | --- |
| Authentication | JWT de 15 min en memoria + refresh rotativo en cookie `httpOnly` | 3 |
| Authorization | Políticas en los casos de uso; todo por dueña | 3 |
| RBAC | `USER`, `ADMIN` | 3 |
| API security | Guard global, límites de tamaño, mismo origen | 3 |
| Input validation | Zod en cada entrada | 0+ |
| SQL injection | Prisma con parámetros; prohibido concatenar SQL | 0+ |
| XSS | Escapado de React, CSP sin `eval` (solo `wasm-unsafe-eval` para Argon2) | 2 |
| CSRF | Cookie `SameSite=Strict`, comprobación de `Origin`, token `Bearer` | 3 |
| CORS | Cerrado: mismo origen | 0 |
| Rate limiting | Por IP en memoria (no se guarda) y por cuenta | 3 |
| Secret management | `.env` en el VPS (600) y secretos de GitHub | 0 |
| Protected env vars | Validadas con Zod al arrancar; nada secreto en `VITE_*` | 0 |
| Database permissions | Rol de migración y rol de app | 0 |
| Data encryption | E2EE, TLS y respaldos cifrados | 3 |
| Session management | Detección de reuso, lista y cierre de dispositivos | 3 |
| Password hashing | Argon2id en cliente y servidor | 3 |
| Dependency scanning | `pnpm audit`, Dependabot, CodeQL | 0 |
| Webhook security | No hay webhooks. Si llegan: firma HMAC y anti-repetición | — |
| Error handling | Problem Details, sin trazas al cliente | 0 |
| Mobile responsiveness | Móvil primero | 2 |
| Cross-browser | Playwright: Chromium y WebKit móviles | 2 |
| Loading states | Esqueletos en cada vista con espera | 2+ |
| Empty states | Con la gata y una acción | 2+ |
| Form validation | react-hook-form + Zod compartido | 2 |
| Accessibility | axe en CI y revisión manual con lector de pantalla | 2, 6 |
| Code optimization | Rutas perezosas, presupuesto de tamaño en CI | 6 |
| Image optimization | SVG propios; íconos PNG generados | 2 |
| Lazy loading | Por ruta; Argon2 solo al autenticar | 2, 3 |
| Caching | Workbox para el shell; `/api` nunca en caché | 2 |
| Database indexing | `(user_id, seq)` y avisos pendientes | 3, 5 |
| Pagination / calendario infinito | Cursor al sincronizar; meses virtualizados | 2, 3 |
| Unit testing | Vitest; motor ≥ 95% | 1+ |
| Integration testing | Testcontainers con Postgres 18 | 3+ |
| End-to-end testing | Playwright | 2+ |
| Load testing | k6 sobre sincronización y avisos | Etapa 2 |
| Security testing | OWASP ZAP baseline y pruebas de autorización | 6, Etapa 2 |
| Database backups | `restic` en el VPS y B2, 30 días | 0 |
| Error logging | Registro estructurado saneado | 0 |
| Uptime monitoring | UptimeRobot a `/api/health/ready` | 0 |
| Performance monitoring | Tiempos por ruta en el log; Lighthouse CI | 6 |
| Privacy policy | Versionada y aceptada de forma expresa | 3 |
| Terms of service | Versionados | 3 |
| Account deletion | Borrado inmediato en cascada | 3 |
| HTTPS | Let's Encrypt + HSTS | 0 |
| CI/CD | GitHub Actions → GHCR → SSH | 0 |
| Rollback | Imagen anterior + respaldo previo al despliegue | 0 |
| Disaster recovery | Restaurar B2 en un VPS nuevo; RPO 24 h; volver a aplicar borrados desde la lista de cuentas eliminadas | 0, 6 |

La lista de cuentas eliminadas guarda solo identificador y fecha, durante 30 días, y vive fuera de la base.

## Marco legal (México)

Los datos de salud son **sensibles** según la LFPDPPP (DOF 20-03-2025, última reforma 14-11-2025): piden consentimiento expreso y por escrito (vale electrónico) y avisar de inmediato a la titular si una vulneración afecta sus derechos de forma significativa. El cifrado no quita estas obligaciones. Un abogado debe revisar los textos antes de abrir al público. Fuente: https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPDPPP.pdf
