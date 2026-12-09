# GamePulse Analytics

[English](#english) · [Español](#español)

## English

GamePulse Analytics is a web dashboard for historical League of Legends performance, built by
Cristian Muñoz as a portfolio project. Its focus is an inspectable, end-to-end data pipeline with
carefully defined metrics, from ingestion through modeling and SQL analytics to a responsive frontend.

> **Status:** early development. The public demo runs on a **deterministic synthetic dataset**
> (no real players). Riot API ingestion and the Databricks pipeline are planned, not implemented yet.

### What works today

- Overview dashboard: profile card, six KPI cards (matches, win rate, KDA, CS/min, gold/min,
  playtime), a daily activity chart with a weekly data table, and recent matches.
- A typed data contract (Zod) that validates the dataset and rejects unknown schema versions.
- A single metric layer with documented formulas: see the [metric dictionary](docs/metrics.md).
- A synthetic dataset of 48 matches with curated edge cases (remake, zero deaths, missing values),
  reproducible from a fixed seed and verified by SHA-256 checksums.

### Tech stack

| Area           | Technologies                                                       |
| -------------- | ------------------------------------------------------------------ |
| Web            | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4      |
| Charts / icons | Recharts, Lucide                                                   |
| Validation     | Zod                                                                |
| Quality        | Vitest, ESLint, Prettier                                           |
| Planned data   | Python ingestion, PySpark, Databricks, Delta Lake, SQL, PostgreSQL |

### Local setup

Requirements: Node.js 20.9 or newer (developed on Node.js 26) and npm. No API keys are needed.

```powershell
npm install
npm run dev
```

Open <http://localhost:3000>. On Windows PowerShell, use `npm.cmd` if script execution blocks `npm`.

### Scripts

| Command                 | Purpose                                         |
| ----------------------- | ----------------------------------------------- |
| `npm run dev`           | Start the development server                    |
| `npm run build`         | Production build                                |
| `npm test`              | Run unit tests (Vitest)                         |
| `npm run lint`          | Lint with ESLint                                |
| `npm run typecheck`     | Generate route types and type-check             |
| `npm run format`        | Format with Prettier (`format:check` to verify) |
| `npm run generate:demo` | Regenerate the synthetic dataset in `data/demo` |

### Project structure

```text
data/demo/           Synthetic dataset + manifest (tracked, no real data)
docs/                Public documentation (metric dictionary)
scripts/             Dataset generator
src/app/             Next.js pages and layout
src/components/      Shared UI (layout shell, cards, panels)
src/features/        Page-specific components (overview)
src/lib/contracts/   Zod schemas for the data contract
src/lib/metrics/     Metric calculations and tests
src/services/        Data-source repositories (demo today, private later)
```

### Roadmap

- [x] App shell, data contract and Overview on synthetic data
- [ ] Match history, match details, champions, performance and activity pages
- [ ] Python ingestion CLI for the official Riot API (owner's own account, data kept private)
- [ ] Databricks Bronze/Silver/Gold pipeline with PySpark and SQL
- [ ] Private data mode backed by a Gold export, then optional PostgreSQL serving layer

### Disclaimer

GamePulse Analytics is an unofficial project. It is not endorsed by or affiliated with Riot Games.
League of Legends and Riot Games are trademarks or registered trademarks of Riot Games, Inc.

---

## Español

GamePulse Analytics es un dashboard web de rendimiento histórico en League of Legends, creado por
Cristian Muñoz como proyecto de portafolio. Su enfoque es un pipeline de datos completo e
inspeccionable, con métricas definidas con cuidado: desde la ingesta y el modelado hasta la
analítica SQL y un frontend responsive.

> **Estado:** desarrollo inicial. La demo pública funciona con un **dataset sintético
> determinista** (sin jugadores reales). La ingesta desde la API de Riot y el pipeline en
> Databricks están planificados, aún no implementados.

### Qué funciona hoy

- Dashboard Overview: tarjeta de perfil, seis KPI (partidas, win rate, KDA, CS/min, oro/min,
  tiempo de juego), gráfico de actividad diaria con tabla semanal y partidas recientes.
- Un contrato de datos tipado (Zod) que valida el dataset y rechaza versiones de esquema desconocidas.
- Una única capa de métricas con fórmulas documentadas: ver el
  [diccionario de métricas](docs/metrics.md) (en inglés).
- Un dataset sintético de 48 partidas con casos límite (remake, cero muertes, valores faltantes),
  reproducible desde una semilla fija y verificado con checksums SHA-256.

### Ejecución local

Requisitos: Node.js 20.9 o superior (desarrollado con Node.js 26) y npm. No se necesitan claves de API.

```powershell
npm install
npm run dev
```

Abre <http://localhost:3000>. En Windows PowerShell, usa `npm.cmd` si la política de ejecución
bloquea `npm`. Los demás comandos están en la tabla [Scripts](#scripts) de la sección en inglés.

### Hoja de ruta

- [x] Estructura de la app, contrato de datos y Overview con datos sintéticos
- [ ] Historial y detalle de partidas, campeones, rendimiento y actividad
- [ ] CLI de ingesta en Python con la API oficial de Riot (cuenta propia, datos privados)
- [ ] Pipeline Bronze/Silver/Gold en Databricks con PySpark y SQL
- [ ] Modo de datos privado desde un export Gold y, opcionalmente, PostgreSQL

### Aviso

GamePulse Analytics es un proyecto no oficial. No está respaldado por Riot Games ni afiliado a
Riot Games. League of Legends y Riot Games son marcas comerciales o marcas registradas de
Riot Games, Inc.
