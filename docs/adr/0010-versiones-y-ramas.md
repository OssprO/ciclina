# ADR-0010 · Versiones, ramas y despliegue

**Estado:** aceptada (2026-12-29).

**Decisión.**
- Solo `main` y una rama por fase; no hay `develop`. Fusionar despliega.
- La versión sale de los Conventional Commits, desde `0.1.0`. Antes de la 1.0.0, un cambio incompatible sube el número de en medio. El pie `Release-As: 1.0.0` en un commit cierra el MVP.
- **Cada migración funciona también con la versión anterior del código:** al revertir vuelve la imagen, no la base. Quitar una columna toma dos versiones.
- `deploy.yml` llama a la CI en vez de reaccionar a ella con `workflow_run`: ese evento también se dispara con una rama `main` de un fork y ejecutaría código ajeno con nuestros secretos.
- Las acciones se fijan por commit.

**Versiones base.** Node 26 LTS, pnpm 11, NestJS 12, Prisma 7.10, React 19, Vite 8, Tailwind 4. TypeScript se queda en 6.0 porque `typescript-eslint` pide menos de 6.1. Prisma se queda en 7 porque su adaptador de Postgres aún no tiene versión 8 estable.
