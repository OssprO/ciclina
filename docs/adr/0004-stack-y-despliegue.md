# ADR-0004 · Stack y despliegue

**Estado:** aceptada (2026-12-28).

**Decisión.** El mismo stack y mecanismo de DepAdmin: pnpm, TypeScript estricto, NestJS (ESM), Prisma + PostgreSQL 18, React + Vite + Tailwind + shadcn (Base UI), Zod; Docker Compose detrás del nginx del VPS; GitHub Actions y GHCR.

**Añadidos.** `vite-plugin-pwa` (modo `injectManifest`), IndexedDB (`idb`), Web Crypto y `hash-wasm` (Argon2id), `web-push` (VAPID), `@fontsource/zen-maru-gothic`.

**Diferencias con DepAdmin.** Sin registro de IPs; respaldos con retención de 30 días; correo y respaldo externo opcionales para quien se autoaloje.

**Mismo VPS que Meditorio** (https://github.com/OssprO/meditorio), que ya ocupa el puerto 8064: Ciclina usa el 8067 (el 8065 y el 8066 son del CV). De ahí sale la parte del servidor de los avisos ([ADR-0006](0006-envio-de-avisos.md)).

**Autoalojar.** `docker compose up` con imágenes publicadas y un `.env`; un script genera las llaves VAPID y los secretos.

Fija las versiones estables vigentes al crear el repositorio.
