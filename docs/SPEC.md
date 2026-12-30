# Ciclina — Especificación

**Versión:** 0.2 · **Fecha:** 2026-12-29 · **Nombre de trabajo:** Ciclina

Fuente de verdad del producto. Si el código y este documento no coinciden, se corrige uno de los dos en el mismo PR. Los cambios de decisión se registran en `docs/adr/`.

Documentos hermanos: [`PLAN.md`](PLAN.md) (horizontes), [`PLAN-ETAPA-1.md`](PLAN-ETAPA-1.md) (fases del MVP), [`DISENO.md`](DISENO.md), [`SEGURIDAD.md`](SEGURIDAD.md), [`TAREAS-MANUALES.md`](TAREAS-MANUALES.md) (lo que se hace a mano).

---

## 1. Qué es

Una PWA para llevar el ciclo menstrual: calendario con las fases estimadas, registro rápido del día y avisos en cada cambio de fase. Libre (AGPL-3.0), gratuita y autoalojable. El servidor **no puede leer los datos de salud**.

No es un método anticonceptivo ni da diagnósticos.

### 1.1 Para quién

El MVP se prueba con un grupo pequeño, por invitación. Después se abre al público.

La **persona de referencia** es ficticia y resume lo que debe resolver el MVP:

- Lo primero que quiere ver es el calendario.
- Usa la app pocos minutos, por la noche y no todos los días, sobre todo durante el periodo.
- Anota principalmente inicio y fin del periodo, estado de ánimo, estrés y alguna nota. Es poco probable que mida temperatura.
- Quiere un aviso en cada cambio de fase y poder configurarlos.
- Puede querer solo llevar su ciclo o buscar embarazo. En ese caso, si llega un sangrado, espera que la app diga cuándo conviene comprobar.
- Puede haber dejado hace poco los anticonceptivos hormonales.
- Prefiere un estilo bonito japonés (kawaii), maduro y amigable, nunca infantil. La interfaz dice «periodo», no «regla».

### 1.2 Principios

1. **Sencilla primero.** Anotar lo más común toma dos toques.
2. **Honesta.** Lo estimado se ve como estimado, con su rango. Nada de ciclos de 28 días por decreto.
3. **Privada por diseño.** Sin analítica de terceros, sin recursos de terceros, sin guardar IPs.
4. **Sin culpa.** Un día sin anotar no es un error. No hay rachas ni felicitaciones.

---

## 2. Alcance

| Entra en el MVP (Etapa 1) | Después (Etapa 2 y 3) |
| --- | --- |
| Cuenta con nombre, correo y contraseña; recuperación | Passkeys, bloqueo con PIN |
| Cuestionario inicial | Importar CSV |
| Calendario con fases y predicción | Estadísticas 6 meses / 1 año / 5 años |
| Registro diario | Reporte PDF para médico |
| Doble check ante un sangrado | Sección educativa pública |
| Avisos push configurables | Vista de pareja |
| PWA instalable que funciona sin conexión | Modo tutora (varios perfiles) |
| Exportar datos y eliminar cuenta | Embarazo, posparto, perimenopausia |
| Aviso de privacidad y consentimiento | Donación voluntaria de datos para investigación |
| Registro solo por invitación | Registro abierto, otros idiomas |

---

## 3. Usuarias y roles

| Rol | Puede | No puede |
| --- | --- | --- |
| `USER` | Todo sobre su cuenta y sus registros | Ver a otras usuarias |
| `ADMIN` | Crear invitaciones, desactivar o borrar cuentas | Leer registros (están cifrados) |

- Edad mínima para tener cuenta: 18 años (se comprueba con el año de nacimiento en el dispositivo).
- Cada cuenta tiene **perfiles de ciclo**. En el MVP hay exactamente uno. El modelo admite varios para el modo tutora, sin migrar datos.

---

## 4. Requisitos funcionales

Formato: cada requisito tiene un identificador y criterios que se convierten en pruebas.

### 4.1 Cuenta

**RF-01 Registro por invitación.** Nombre (sin apellido), correo, contraseña de 10 caracteres o más y aceptación del aviso de privacidad.
- Dado `REGISTRATION=invite`, cuando no hay un código de invitación válido, entonces se rechaza.
- Al registrarse se muestra **una sola vez** un código de recuperación. Para continuar hay que escribir sus últimos 4 caracteres.
- La contraseña nunca sale del dispositivo (ver §7).
- Se envía un enlace para confirmar el correo. Sin confirmarlo, la app funciona, pero avisa que no habrá recuperación.

**RF-02 Inicio de sesión y sesiones.** Sesión de varias semanas, lista de dispositivos y cierre remoto.

**RF-03 Recuperación.** Por correo, con un enlace de un solo uso de 30 minutos.
- La respuesta es la misma exista o no el correo.
- Con el código de recuperación se conservan los registros.
- Sin el código, se puede recuperar la cuenta **borrando** los registros, con una confirmación explícita que lo dice.

**RF-04 Nuevo código de recuperación.** Desde Ajustes, pidiendo la contraseña. El anterior deja de servir.

**RF-05 Eliminar cuenta.** Pide la contraseña, borra de inmediato todo en el servidor y en el dispositivo. Los respaldos caducan en 30 días.

**RF-06 Exportar.** Descarga JSON y CSV generados en el dispositivo, ya descifrados.

### 4.2 Cuestionario inicial

**RF-10** Obligatorio: año de nacimiento, objetivo (llevar el ciclo o buscar embarazo) y primer día del último periodo.
**RF-11** Opcional, siempre con «No sé»: fecha de nacimiento completa, duración del sangrado y del ciclo, regularidad, periodos anteriores, anticonceptivos, parto o pérdida reciente, diagnósticos, desde cuándo buscan embarazo.
**RF-12** Si dejó anticonceptivos hormonales hace 6 meses o menos, se pregunta la fecha y el perfil queda **en ajuste** (§5.4).
**RF-13** Con anticonceptivos hormonales vigentes no se muestra ventana fértil ni ovulación.
**RF-14** El objetivo (llevar el ciclo o buscar embarazo) se cambia en Ajustes.
**RF-15** «Pausar predicciones» (embarazo, pérdida u otro motivo) no pide explicaciones ni celebra nada. Al reanudar pide el inicio del último periodo.

### 4.3 Calendario

**RF-20** Es la pantalla de inicio: hoy (día del ciclo y fase), mes, leyenda y «Lo que sigue».
**RF-21** Semana de lunes a domingo. Se navega sin límite; las predicciones llegan a 6 ciclos.
**RF-22** Lo registrado se pinta sólido; el periodo estimado, con borde punteado. Cada fase se distingue también por texto o ícono, no solo por color.
**RF-23** Tocar un día muestra su fase y lo anotado, y permite editarlo (pasado o hoy).
**RF-24** Los días marcados con estrés llevan un punto de color (3 niveles, también de distinto tamaño).

### 4.4 Registro diario

**RF-30** Desde el inicio, «Anotar hoy» abre el día. Todo es opcional.
**RF-31** «Hoy empezó» y «Hoy terminó» crean o cierran un periodo. Si no se marca el fin, se estima y se ve punteado.
**RF-32** Flujo (manchado, ligero, medio, abundante), ánimo (bien, tranquila, sensible, irritable, triste), estrés (poco, bastante, mucho) y nota de hasta 500 caracteres.
**RF-33** Bajo «Más opciones»: relaciones, prueba de ovulación, dolor, moco cervical, temperatura, medicamentos.
**RF-34** Manchado nunca abre un periodo por sí solo.

### 4.5 Doble check

**RF-40** En modo «buscando embarazo», al anotar un sangrado que abriría un periodo se muestra esta pantalla si el flujo es manchado **o** empieza más de 2 días antes de la fecha central prevista.
- Dice que puede ser el periodo u otra causa, incluido el inicio de un embarazo. No diagnostica.
- Propone hacer una prueba a partir de la fecha central prevista (o ya, si pasó) y ofrece recordarlo.
- Siempre muestra cuándo ir a urgencias: sangrado abundante, dolor de vientre o pélvico, o mareo.
- Opciones: «Sí, es mi periodo», «Solo fue manchado», «Decidir después» (queda una tarjeta en el inicio).

**RF-41** En modo «buscando embarazo», desde el día siguiente a la fecha central sin periodo aparece una nota discreta: ya puede hacerse una prueba.

### 4.6 Avisos

**RF-50** Están apagados hasta que la usuaria los activa; al activarlos quedan encendidos todos los de fase:

| Clave | Cuándo |
| --- | --- |
| `period_soon` | 2 días antes de la fecha central |
| `period_end` | Día siguiente al último del periodo (empieza la fase folicular) |
| `fertile_start` | Primer día de la ventana fértil |
| `ovulation` | Día de ovulación estimada |
| `luteal_start` | Día siguiente a la ovulación |
| `late` | Primer día de atraso (§5.5) |
| `test_reminder` | Fecha elegida en el doble check |
| `lh_test` | Buscando embarazo: recordar la prueba de ovulación durante la ventana fértil. Apagado aunque se activen los demás |

**RF-51** Cada uno se puede apagar. Hora configurable (por defecto, 9:00 p.m.).
**RF-52** «Texto discreto» encendido por defecto: el aviso dice «Tienes una novedad».
**RF-53** En iPhone se explica cómo instalar la app antes de pedir el permiso. El permiso se pide tras un toque.
**RF-54** Al cambiar los datos se recalcula y reemplaza la agenda de avisos.
**RF-55** En Ajustes hay «Probar aviso» y «Probar en 2 minutos» (para comprobarlo con la app cerrada). Usan el mismo camino que los avisos reales.
**RF-56** Lista de dispositivos con avisos: nombre editable, propuesto por el dispositivo y cifrado; se pueden apagar desde otro.
**RF-57** Un aviso que no pudo salir se reintenta hasta 12 horas; después se descarta. Tras una caída llega solo el más reciente, nunca una ráfaga.
**RF-58** Si el dispositivo no puede descifrar el aviso, muestra «Tienes una novedad».

Reglas de envío: [ADR-0006](adr/0006-envio-de-avisos.md).

### 4.7 Señales para consultar

Mensajes informativos, sin alarmar, que se pueden descartar:

- Ciclos de menos de 24 o más de 38 días en 2 de los últimos 3.
- Sangrado de más de 8 días.
- Buscando embarazo 12 meses o más (6 si tiene 35 años o más).

---

## 5. Motor del ciclo

Paquete `packages/cycle`: TypeScript puro, sin dependencias, sin `Date` (usa `LocalDate`), sin reloj propio (recibe `today`). Es el dominio más importante y se escribe primero con pruebas.

### 5.1 Definiciones

- **Periodo:** `{ start, end?, kind: 'natural' | 'withdrawal' }`.
- **Ciclo:** del inicio de un periodo natural al día anterior del siguiente.
- **Ciclo elegible:** entre 15 y 90 días, sin sangrado por deprivación ni pausa en medio. Si mide más de 60, se pregunta si faltó anotar un periodo.

### 5.2 Duraciones

- `L` (ciclo): promedio ponderado de los últimos `n ≤ 6` elegibles, con pesos `n..1` (el más reciente pesa más), redondeado con `Math.round`. Sin elegibles: lo del cuestionario; si no sabe, **29**.
- Duración del periodo: promedio de los últimos 6 con fin; si no, lo del cuestionario; si no, **5**.
- Fase lútea `T`: **13** días. Con 2 o más ciclos con ovulación detectada por prueba, el promedio propio (entre 7 y 17).

### 5.3 Predicción

- `siguiente = último inicio + L`
- `ovulación = siguiente − T`
- **Ventana fértil:** de `ovulación − 5` a `ovulación` (6 días).
- Una prueba de ovulación positiva en la fecha `p` manda sobre lo anterior en ese ciclo: `ovulación = p + 1`, `siguiente = ovulación + T`.
- Los ciclos futuros se encadenan hasta 6.

### 5.4 Incertidumbre

- `base = n ≥ 3 ? max(2, round(desviación estándar muestral)) : 4`
- Perfil en ajuste (menos de 3 ciclos naturales desde que dejó anticonceptivos): `base = max(base, 5)`
- Rango del k-ésimo periodo futuro: `central ± (base + k − 1)`
- Si `base > 7` (ciclo muy irregular): no se muestra día de ovulación ni ventana fértil, solo el rango del periodo, y se sugieren pruebas de ovulación.

### 5.5 Fases de un día

Prioridad: periodo registrado > periodo estimado > ovulación > fértil > lútea > folicular.

- Folicular: después del periodo y antes de la ventana fértil.
- Lútea: después de la ovulación y antes del periodo previsto; sus últimos 4 días se etiquetan «premenstrual» (sin color aparte).
- **Atraso:** desde `central + base + 1` sin periodo nuevo. No se proyectan más fases hasta anotar un periodo.
- Ciclos pasados: se recalculan con el inicio real del siguiente.
- Modo pausa (embarazo o pérdida): sin predicciones ni avisos.

### 5.6 Casos de prueba obligatorios

`T = 13` en todos.

| Caso | Entrada | Esperado |
| --- | --- | --- |
| A | Un periodo: 2027-01-01. Nada más | `L=29`, `base=4`, siguiente 01-30 (rango 01-26 a 02-03), ovulación 01-17, fértil 01-12 a 01-17, atraso desde 02-04 |
| A2 | Igual, en ajuste | `base=5`, rango 01-25 a 02-04, atraso desde 02-05 |
| B | Inicios 01-01, 01-30, 02-27, 03-29 (de 2027) | longitudes 29, 28, 30; `L=29`; `base=2`; siguiente 04-27 (04-25 a 04-29); ovulación 04-14; fértil 04-09 a 04-14 |
| C | Un periodo 01-01 y prueba positiva 01-15 | ovulación 01-16; fértil 01-11 a 01-16; siguiente 01-29 |
| D | Caso A con `today` = 02-05 | atraso, 6 días respecto a la fecha central |
| E | Inicios 01-01, 01-25, 03-11, 04-11 | longitudes 24, 45, 31; `L=35`; `base=11`; siguiente 05-16; sin ovulación ni ventana fértil |
| F | Anticonceptivo dejado 2026-12-20, sangrado 12-23 (`withdrawal`), periodo 2027-01-22 | el tramo 12-23 a 01-22 no cuenta para `L` |

Además, propiedades: los rangos nunca se invierten, ningún día tiene dos fases y el resultado no depende de la zona horaria.

---

## 6. Datos

### 6.1 Registros cifrados (lo que ve la usuaria)

| Tipo | Contenido |
| --- | --- |
| `profile` | año o fecha de nacimiento, objetivo, duraciones habituales, anticonceptivos, diagnósticos, pausa |
| `period` | `start`, `end?`, `kind`, `confirmed` |
| `day` | `date`, `flow?`, `mood?`, `stress?`, `lh?`, `sex?`, `pain?`, `mucus?`, `bbt?`, `meds?`, `note?` |
| `settings` | avisos, hora, texto discreto |

Cada uno lleva `schemaVersion` y se valida con Zod al descifrar.

El identificador de un `day` es `HMAC(llave derivada, "day:" + fecha)`: dos dispositivos que crean el mismo día lo fusionan, y el identificador no revela la fecha.

### 6.2 Tablas del servidor

`user`, `refresh_token`, `one_time_token`, `invitation`, `record`, `push_subscription`, `reminder`, `email_outbox`, `legal_acceptance`.

- `record(user_id, id, seq, version, iv, ciphertext, deleted, updated_at)`, llave `(user_id, id)`, índice `(user_id, seq)`.
- `push_subscription(id, user_id, endpoint, p256dh, auth, label, disabled_at)`: `endpoint` único; `label` va cifrado.
- `reminder(id, subscription_id, fire_at, next_attempt_at, attempts, payload)`, índice sobre `next_attempt_at`. Se borra al enviarse o caducar y no entra en los respaldos: no queda historial de horas.
- No hay columnas de IP ni de agente de usuario.

### 6.3 Sincronización

- Local primero: la interfaz lee y escribe en IndexedDB; la red va detrás.
- Bajada por cursor: `GET /api/records?since=<seq>&limit=500`. Esa es la paginación; el calendario infinito se virtualiza en el cliente.
- Subida por lotes con `version` esperada. En conflicto gana la edición más reciente y el cliente lo resuelve tras descifrar.

---

## 7. Cifrado

Decisión: [ADR-0001](adr/0001-cifrado-extremo-a-extremo.md).

1. Al registrarse, el dispositivo genera una llave de datos `DEK` (AES-GCM de 256 bits) y un código de recuperación de 100 bits o más.
2. De la contraseña, con Argon2id y una sal aleatoria, salen por HKDF dos valores independientes: `authKey` (se envía) y `KEK` (nunca sale).
3. El servidor guarda `Argon2id(authKey)`, la sal, los parámetros y `DEK` envuelta dos veces: con `KEK` y con una llave derivada del código.
4. Cada registro se cifra con `DEK`, un IV nuevo y datos asociados `(id, perfil, schemaVersion)`. Se rellena a bloques para no revelar el largo de las notas.
5. En el dispositivo, `DEK` se guarda como `CryptoKey` no extraíble.

**Lo que el servidor sí sabe:** correo, nombre, cuántos registros hay, cuándo se sincronizan y a qué horas salen los avisos. Las horas de los avisos permiten inferir el ritmo del ciclo; el aviso de privacidad lo dice.

**Límite de cifrar en la web:** protege ante una base de datos robada o un administrador curioso, no ante un servidor malicioso que entregue código alterado.

---

## 8. API

Todo bajo `/api`, mismo origen, sin CORS. Errores en formato RFC 9457. Contratos Zod en `packages/shared`.

| Método y ruta | Uso |
| --- | --- |
| `POST /auth/register`, `/auth/prelogin`, `/auth/login`, `/auth/refresh`, `/auth/logout` | Cuenta. `prelogin` responde una sal falsa estable para correos inexistentes |
| `POST /auth/password/forgot`, `/password/reset/start`, `/password/reset` | Recuperación |
| `GET /me` · `PUT /me/password` · `PUT /me/recovery-code` · `DELETE /me` | Cuenta propia |
| `GET /me/sessions` · `DELETE /me/sessions/:id` | Dispositivos |
| `GET /records` · `PUT /records` | Sincronización |
| `GET /push/vapid-public-key` | Llave pública para suscribirse |
| `GET /push/subscriptions` · `POST /push/subscriptions` · `PATCH /push/subscriptions/:id` · `DELETE /push/subscriptions/:id` | Dispositivos con avisos. Nunca devuelve el `endpoint` |
| `PUT /push/subscriptions/:id/reminders` · `POST /push/subscriptions/:id/test` | Agenda y prueba; el texto llega cifrado |
| `GET /health` · `GET /health/ready` | Operación |

Límites: cuerpo de 1 MB; registro cifrado de 8 KB; 500 registros por lote; rate limit estricto en `/auth/*`.

---

## 9. Requisitos no funcionales

- **RNF-01** Móvil primero (360 px en adelante), tableta y escritorio.
- **RNF-02** Chrome Android, Safari iOS 16.4+, Firefox y Chrome/Edge de escritorio.
- **RNF-03** WCAG 2.2 AA; objetivos táctiles de 44 px; respeta «reducir movimiento».
- **RNF-04** Lighthouse móvil: rendimiento ≥ 90, accesibilidad ≥ 95. JavaScript inicial ≤ 200 KB comprimido.
- **RNF-05** Pantallas con estado de carga, vacío y error.
- **RNF-06** Abre y muestra el calendario sin conexión.
- **RNF-07** Aguanta 1,000 usuarias en el VPS (prueba de carga antes de abrir).
- **RNF-08** Fuentes, íconos e imágenes propios o autoalojados.
- **RNF-09** `docker compose up` basta para autoalojar; correo y respaldo externo son opcionales.
- **RNF-10** Español de México primero, con los textos fuera de los componentes para traducirlos después.
- **RNF-11** Sin costos nuevos fuera del VPS y el dominio.

---

## 10. Preguntas abiertas

Si nadie dice otra cosa, vale la respuesta por defecto.

| Pregunta | Por defecto |
| --- | --- |
| ¿Aceptan que sin contraseña **y** sin código los registros se pierden? | Sí (opción B) |
| ¿Qué teléfono es la referencia? | Android con Chrome; el iPhone se prueba en la fase 5 |
| Puerto en el VPS | 8067 (8063 es de DepAdmin, 8064 de Meditorio, y 8065 y 8066 del CV) |
| ¿Cabe `ciclina.osspro.site` en la cuenta de Resend? | Por confirmar en la cuenta. La cuota diaria se comparte: DepAdmin ya reserva 90 de 100 correos, así que hay que repartirla antes de la fase 3 |
| ¿Cómo se comparte lo esencial con otra persona en el MVP? | Botón «Compartir resumen» (texto); la vista de pareja va en la Etapa 2 |
| ¿Repositorio público desde el inicio? | Sí, sin datos reales |
| ¿Fecha objetivo? | Ninguna; se avanza por fases |
| ¿Quién revisa el contenido médico? | Una ginecóloga, antes de abrir al público |

---

## 11. Fuentes médicas

- Bull et al. 2019, 612,613 ciclos: ciclo medio 29.3 días, fase lútea media 12.4, solo 13% de 28 días (estudio financiado por Natural Cycles). https://pmc.ncbi.nlm.nih.gov/articles/PMC6710244/
- NHS, fertilidad en el ciclo: ovulación 10 a 16 días antes del siguiente periodo. https://www.nhs.uk/conditions/periods/fertility-in-the-menstrual-cycle/
- MSD, pruebas de LH y ventana de 6 días. https://www.msdmanuals.com/home/women-s-health-issues/infertility/overview-of-infertility
- MSD, parámetros FIGO (24 a 38 días; hasta 8 de sangrado). https://www.msdmanuals.com/professional/multimedia/table/normal-menstrual-parameters
- NHS, prueba de embarazo desde el primer día de atraso. https://www.nhs.uk/pregnancy/trying-for-a-baby/doing-a-pregnancy-test/
- MedlinePlus, sangrado al inicio del embarazo y señales de urgencia. https://medlineplus.gov/ency/patientinstructions/000614.htm
- HSE, después de dejar anticonceptivos. https://www.hse.ie/pregnancy-birth/trying-for-a-baby/coming-off-contraception/contraceptive-methods-and-fertility/

Los valores por defecto y las reglas de §4.5, §4.7 y §5 son decisiones de producto apoyadas en estas fuentes; falta que las revise una ginecóloga.
