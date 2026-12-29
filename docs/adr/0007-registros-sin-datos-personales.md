# ADR-0007 · Registros sin datos personales

**Estado:** aceptada (2026-12-29).

**Contexto.** La invariante 2 prohíbe guardar IPs, agentes de usuario, cuerpos y cabeceras. Ocultar campos uno por uno (como en DepAdmin) falla cuando aparece uno nuevo.

**Decisión.** Lista de lo permitido, no de lo prohibido.
- Por petición: método, patrón de la ruta (`/api/records/:id`), estado y milisegundos.
- Por error inesperado: clase, código y pila **sin el mensaje**, porque los de base de datos citan valores.
- Los dos nginx no escriben accesos ni errores: su `error_log` también lleva la IP. Postgres omite el detalle de sus errores.
- El logger es el de Nest en JSON; se evita `pino`, que por defecto registra la petición completa.

**Consecuencias.** Investigar un fallo es más lento. Una prueba envía datos marcados y comprueba que no aparecen; el ensayo de operación hace lo mismo con los contenedores reales.
