# ADR-0006 · Envío de avisos: lo aprendido de Meditorio

**Estado:** aceptada (2026-12-29). Complementa el [ADR-0003](0003-avisos-push-cifrados.md); no lo reemplaza.

**Contexto.** Meditorio (https://github.com/OssprO/meditorio) ya envía avisos Web Push desde el mismo VPS, con NestJS, `web-push` 4 y Postgres. Está probado en un Android real con la app cerrada: el servidor tardó 156 ms y el teléfono bloqueado, 26 s. Es una sola medición, y **no se probó en iPhone**.

## Se reutiliza

- Puertos `PushSender` y `PushSubscriptionRepository`, con `web-push` como adaptador.
- Un job en el segundo 0 de cada minuto. Toma los avisos vencidos con `FOR UPDATE SKIP LOCKED`, para que dos procesos no envíen el mismo.
- Urgencia `high`, para atravesar el ahorro de energía de Android.
- Alta de la suscripción por `endpoint`, repetida en cada arranque. Si la llave VAPID cambió, el cliente se vuelve a suscribir sin pedir permiso otra vez.
- 404 y 410 borran la suscripción. En los logs nunca aparece el `endpoint`, solo el dominio del servicio.
- Llaves VAPID mal formadas detienen la API al arrancar; `deploy.sh` regresa a la versión anterior.
- Botones «Probar aviso» y «Probar en 2 minutos».
- La app ofrece la versión nueva y nunca se recarga sola.

## Cambia en Ciclina

| Meditorio | Ciclina | Motivo |
| --- | --- | --- |
| El servidor redacta el aviso y conoce su contenido | El servidor reenvía un texto que no puede leer | Invariante 1 |
| Guarda el agente de usuario para nombrar el dispositivo | El dispositivo propone un nombre («Chrome en Android»), ella lo edita y se guarda cifrado con `DEK` | Invariante 2 |
| Service worker de Angular | Service worker propio (`injectManifest`) | Hay que descifrar antes de mostrar; el código del cliente no se puede copiar |
| Sin reintento: cada toma tiene 3 recordatorios | Reintento con espera creciente, hasta 12 horas | Aquí cada aviso sale una sola vez |
| Conserva el historial de envíos | El aviso **se borra** cuando el servicio push lo acepta o cuando caduca | Un historial de horas revela el ritmo del ciclo |
| Registra cada envío con su identificador | Registra solo totales por minuto y el retraso máximo | Lo mismo |
| Acepta cualquier `endpoint` HTTPS | Solo dominios de servicios push conocidos (Google, Mozilla, Apple, Microsoft), sin seguir redirecciones | Evita que alguien use la API para llamar a direcciones internas (SSRF) |
| 403 borra la suscripción | 403 la desactiva hasta que la app se abra | Una llave mal puesta en el servidor no debe borrar todo |
| nginx guarda IP y agente | Nada de eso se guarda, tampoco en `error_log` | Invariante 2 |

## Reglas de envío

1. **Tomar:** en una sola sentencia se bloquean los vencidos, se suma un intento y se fija el siguiente. Si el proceso muere a medio envío, se reintenta.
2. **Enviar:** `TTL` = lo que falte para cumplir 12 horas desde la hora prevista. `topic` = identificador aleatorio del aviso, sin su tipo, porque el servicio push lo ve.
3. **Aceptado:** se borra. **429, 5xx o sin red:** se reintenta. **Más de 12 horas:** se descarta.
4. **Tras una caída:** si un dispositivo acumuló varios con más de 15 minutos de retraso, sale solo el más reciente. Dos avisos puntuales a la misma hora sí salen los dos.
5. **Duplicados:** son posibles tras un fallo; `topic` y `tag` hacen que se vea uno solo.
6. **Al recibirlo:** si el service worker no puede descifrar, muestra «Tienes una novedad». Nunca se queda callado, porque el navegador puede retirar el permiso.
7. **Cambio de cuenta en el mismo dispositivo:** la suscripción pasa a la cuenta nueva y se borran los avisos y la llave de la anterior.
8. **Cerrar sesión o borrar la cuenta:** cancela también la suscripción del navegador.

**Llaves.** Ciclina tiene su propio par VAPID; no comparte el de Meditorio. `VAPID_SUBJECT` es `https://ciclina.osspro.site`, para no depender de un buzón. Se generan una vez: cambiarlas deja a cada dispositivo sin avisos hasta que abra la app.

**Consecuencias.**
- La parte del servidor es conocida. El riesgo está en el service worker con descifrado y en iPhone: ambos se prueban en teléfonos reales y en el dominio real antes de cerrar la fase 5.
- Los datos de `reminder` no entran en los respaldos: guardarían 30 días de horas ya enviadas. A cambio, tras una restauración no hay avisos hasta que cada dispositivo abre la app y vuelve a subir su agenda.

**Pregunta abierta (fase 5, no bloquea antes).** La llave de cada dispositivo no sale de él, así que uno no puede rehacer la agenda de otro. Si anota su periodo en el teléfono, la tableta seguiría recibiendo avisos viejos hasta abrirse. Propuesta: al cambiar los datos, el servidor borra las agendas de los demás dispositivos, que la vuelven a subir al abrirse; la app lo explica.
