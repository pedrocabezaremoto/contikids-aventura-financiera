# CONTIKIDS · Aventura Financiera

**[Guía del equipo · Instalación desde cero, pruebas y Panel Docente](docs/GUIA_EQUIPO.md)**

Simulador de procesos contables básicos (Libro Diario, Mayor y Balance de Comprobación) en un entorno gamificado para niños de 9 a 11 años.
Proyecto de Sistemas de Información III · UNERG.

- Fuente de verdad técnica: [`docs/CONTIKIDS_CONTEXTO_LLM.md`](docs/CONTIKIDS_CONTEXTO_LLM.md)
- [Hoja de ruta y mejoras pendientes](docs/HOJA_DE_RUTA.md)

## Stack

| Parte | Tecnología |
|---|---|
| `apps/web` | React 19 + Vite 7 + Tailwind CSS 4 (fuentes self-hosted) |
| `apps/api` | NestJS 11 + Prisma 6 + PostgreSQL 16 (Swagger en `/api/docs`) |
| `packages/shared` | Helpers compartidos (`formatBs`) |

Monorepo con **pnpm** (Node 22). TypeScript estricto, ESLint + Prettier, CI en GitHub Actions.

## Desarrollo local

Sigue la [instalación paso a paso](docs/GUIA_EQUIPO.md#instalación-local) en Windows, macOS o Linux. Solo necesitas PostgreSQL en Docker para desarrollar. La [guía de pruebas](docs/GUIA_EQUIPO.md#pruebas) explica cómo aislar la integración en `contikids_test`.

## Producción

Cada push a `main` despliega automáticamente en [ContiKids](https://contikids.pedroservicios.xyz). Trabaja en ramas `feat/<tema>` y abre un Pull Request hacia `main`. Revisa la [lista previa a la publicación](docs/GUIA_EQUIPO.md#seguridad-y-flujo-git).

## Privacidad

El repositorio es público: no se suben `.env`, llaves, cédulas ni datos reales de niños. Los datos del seed son ficticios.

### Créditos de los emojis

Los SVG de la bienvenida y de los diagramas se distribuyen localmente en
`apps/web/src/assets/emoji/`. Gráficos originales de Twitter, Inc. y otros
colaboradores, versión 14.0.2, sin modificaciones.
[Twemoji](https://github.com/twitter/twemoji/tree/v14.0.2) · [Licencia CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
