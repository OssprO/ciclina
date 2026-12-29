# Ciclina

App web instalable para llevar el ciclo menstrual: calendario con fases estimadas, registro rápido y avisos. Libre, autoalojable y con cifrado de extremo a extremo: el servidor no puede leer los datos de salud.

> **En construcción.** Hoy solo existe la base técnica (fase 0). No es un método anticonceptivo ni da diagnósticos.

- Qué hace y cómo: [`docs/SPEC.md`](docs/SPEC.md) · Fases: [`docs/PLAN-ETAPA-1.md`](docs/PLAN-ETAPA-1.md)
- Instalarla en tu servidor: [`docs/DESPLIEGUE.md`](docs/DESPLIEGUE.md)
- Seguridad: [`docs/SEGURIDAD.md`](docs/SEGURIDAD.md). Reporta fallos en **Security → Report a vulnerability**, no en un issue.

## Desarrollo

Necesitas Node 26, pnpm 11 y Docker.

```bash
pnpm install
cp backend/.env.example backend/.env
pnpm db:up                                    # Postgres en 127.0.0.1:5434
pnpm --filter @ciclina/backend db:deploy      # migraciones
pnpm dev                                      # http://localhost:5173
```

| Comando                                              | Qué hace                                                                                        |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `pnpm lint` · `pnpm typecheck` · `pnpm format:check` | Estilo, límites de arquitectura y tipos                                                         |
| `pnpm test`                                          | Pruebas unitarias y de las reglas de arquitectura                                               |
| `pnpm test:int`                                      | API y permisos contra Postgres 18 (usa Docker)                                                  |
| `pnpm test:ops`                                      | Ensayo de despliegue, reversión, respaldo y restauración (necesita las imágenes; ver el script) |

## Licencia

[AGPL-3.0](LICENSE). Si ofreces una versión modificada como servicio, debes publicar su código.
