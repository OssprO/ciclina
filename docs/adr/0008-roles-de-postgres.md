# ADR-0008 · Roles de Postgres

**Estado:** aceptada (2026-12-29).

**Decisión.**

| Rol | Uso |
| --- | --- |
| `postgres` | Superusuario. Solo respaldos y restauraciones, dentro del contenedor |
| `ciclina_migrator` | Dueño del esquema; lo usa el servicio `migrate` |
| `ciclina_app` | La API: lee y escribe filas, no cambia el esquema |

`infra/postgres/10-roles.sh` los crea con la base y se puede repetir. Las tablas nuevas dan lectura y escritura a `ciclina_app` por defecto; una migración retira lo que sobre.

**Motivo.** Si comprometen la API, no puede borrar tablas, crear funciones ni ver las migraciones.

**Consecuencias.** Las copias se restauran con dueños y permisos. Las pruebas de integración usan los mismos roles.
