# ADR-0009 · Respaldos cifrados de 30 días

**Estado:** aceptada (2026-12-29).

**Decisión.** `restic` en el servidor y, si se configura, en un almacenamiento externo. `--keep-within 30d` en ambos, también para las copias previas a cada despliegue. No hay respaldos sin cifrar.

**Motivo.** RF-05 promete que lo borrado desaparece en 30 días. Contar copias no lo garantiza: si fallan noches, 30 copias abarcan más.

**Consecuencias.**
- No hay copias mensuales: un daño que nadie note en 30 días no se puede deshacer.
- restic mide los 30 días desde la copia más reciente. Si los respaldos se detienen, lo viejo se queda: por eso healthchecks.io avisa.
- B2 debe conservar solo la última versión de cada archivo.
- Los horarios de avisos pendientes se excluyen ([ADR-0006](0006-envio-de-avisos.md)).
