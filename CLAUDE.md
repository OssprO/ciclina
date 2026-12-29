# CLAUDE.md

Guía para Claude Code en este repositorio.

## Proyecto

**Ciclina**: PWA para llevar el ciclo menstrual. Libre (AGPL-3.0), autoalojable, con cifrado de extremo a extremo.

Lee antes de tocar código:
- `docs/SPEC.md`: fuente de verdad (requisitos `RF-xx`, motor en §5, cifrado en §7).
- `docs/PLAN-ETAPA-1.md`: fases y orden.
- `docs/SEGURIDAD.md`, `docs/DISENO.md`, `docs/adr/`.
- `docs/TAREAS-MANUALES.md`: lo que hace la persona a cargo; actualízalo si una fase agrega o cambia un paso.

Referencias, solo lectura: DepAdmin (convenciones y despliegue) y Meditorio (envío de avisos; ver ADR-0006 antes de copiar).

**Idioma:** código en inglés; interfaz en español de México (ver «Voz» en DISENO.md).

## Modo de trabajo

- Una fase por PR.
- Explica el porqué del diseño antes de implementar.
- Primero las pruebas en el motor y en el cifrado.
- Entrega con pruebas y **espera aprobación** antes de la siguiente fase.
- Si la spec no alcanza o se contradice, pregunta; no inventes reglas médicas.
- Cada decisión nueva de arquitectura es un ADR.
- Conventional Commits.

## Estructura

```
backend/            NestJS (ESM). modules/{identity,sync,push,mail,legal}
frontend/           React + Vite. features/<feature>, platform/{storage,crypto,sync,push}
packages/cycle/     Motor del ciclo, puro
packages/shared/    Contratos Zod de API y de registros
docs/  infra/  .github/
```

## Reglas de arquitectura

- **Hexagonal** en backend: `modules/<m>/{domain,application,infrastructure,http,jobs}`, verificado con `eslint-plugin-boundaries`. `domain/` no importa paquetes ni APIs de Node.
- Un caso de uso = una clase. Los puertos son pequeños.
- El frontend también separa: la interfaz llama casos de uso; estos dependen de puertos (`CycleRepository`, `Clock`, `Cipher`); IndexedDB, HTTP y Web Crypto son adaptadores.
- `packages/cycle` no tiene dependencias, ni `Date`, ni reloj: recibe `today` y usa `LocalDate`.
- Errores de dominio tipados → Problem Details (RFC 9457).

## Invariantes (no negociables)

1. El servidor nunca recibe datos de salud sin cifrar ni la contraseña.
2. No se guardan ni se registran IPs, agentes de usuario, cuerpos o cabeceras.
3. Ningún recurso de terceros en el navegador.
4. Toda consulta se limita a la usuaria de la sesión.
5. Lo estimado siempre se muestra como estimado.
6. Sin datos reales en pruebas, semillas ni capturas.
7. Los avisos empiezan apagados.

Si una tarea choca con una de estas, detente y dilo.

## Frontend

- Móvil primero; tema según el sistema; tokens en `src/index.css` desde `docs/diseno/tokens.css`.
- Toda vista con espera, vacío y error.
- WCAG 2.2 AA; el color nunca es la única señal.

## Comandos

- `pnpm dev` · `pnpm build` · `pnpm db:up` (Postgres local en 5434)
- `pnpm lint` · `pnpm typecheck` · `pnpm format:check`
- `pnpm test`: unitarias y reglas de arquitectura · `pnpm test:int`: contra Postgres 18
- `pnpm test:ops`: ensayo de despliegue, reversión, respaldo y restauración (antes, las dos imágenes; ver el script)
- `test:e2e` llega en la fase 2.

El frontend se organiza en `app/` (une todo), `features/<f>/{application,ui}` y `platform/` (adaptadores). El lint lo verifica.
