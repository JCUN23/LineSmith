# LineSmith

**Sports betting parlay analyzer.** Build a parlay, get it graded.

LineSmith analyzes sports betting parlays by comparing current odds against historical outcomes to calculate expected value, detect correlated legs, and grade each parlay from A to F.

## Status

🚧 **In Development** — Schema and data layer.

## Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Frontend | Next.js 14+ (App Router) | SSR, React Server Components, co-located API routes |
| Styling | Tailwind CSS + shadcn/ui | Rapid prototyping, accessible components |
| Database | PostgreSQL 16 | ACID, analytical queries, materialized views, JSONB |
| ORM | Prisma | Type-safe schema, migrations, seeding |
| Cache | Redis | API response caching, rate limit tracking |
| Job Queue | BullMQ | Background data ingestion, retry logic, scheduling |
| Language | TypeScript | End-to-end type safety |

## Sports Covered

- 🏀 NBA
- 🏈 NFL
- ⚽ EPL (English Premier League)
- ⚽ La Liga

## Data Sources

- **[The Odds API](https://the-odds-api.com)** — Live odds (free tier: 500 credits/month)
- **ESPN Hidden API** — Historical game results, scores, box scores (free, no key)
- **[API-Sports](https://api-sports.io)** — Historical soccer data (free tier: 100 req/day)

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     Next.js App                          │
│  ┌──────────┐  ┌──────────────┐  ┌───────────────────┐  │
│  │ Frontend  │  │  API Routes  │  │  Analysis Engine  │  │
│  │  (React)  │──│  (tRPC/REST) │──│  (EV, Correlation │  │
│  │           │  │              │  │   Hit Rates)      │  │
│  └──────────┘  └──────┬───────┘  └─────────┬─────────┘  │
│                       │                     │            │
└───────────────────────┼─────────────────────┼────────────┘
                        │                     │
              ┌─────────▼─────────┐  ┌────────▼────────┐
              │   PostgreSQL 16   │  │      Redis      │
              │                   │  │                 │
              │  games            │  │  odds cache     │
              │  odds_snapshots   │  │  rate limits    │
              │  parlays          │  │  job queues     │
              │  analysis_cache   │  │                 │
              │  materialized     │  └────────┬────────┘
              │  views            │           │
              └───────────────────┘  ┌────────▼────────┐
                                     │     BullMQ      │
                                     │                 │
                                     │  ESPN worker    │
                                     │  Odds API worker│
                                     │  API-Sports     │
                                     │  worker         │
                                     └─────────────────┘
```

## Getting Started

### Prerequisites

- Node.js 20+
- Docker & Docker Compose
- Git

### Setup

```bash
# Clone the repo
git clone https://github.com/YOUR_USERNAME/linesmith.git
cd linesmith

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Start Postgres + Redis
docker compose up -d

# Run database migrations
npx prisma migrate dev

# Seed reference data (sports + teams)
npx prisma db seed

# Start the dev server
npm run dev
```

## Design Decisions

See the [Architecture Decision Records](./docs/decisions/) for detailed rationale on:

- **Single `games` table with JSONB metadata** over per-sport tables — cross-sport parlay queries are the dominant access pattern
- **PostgreSQL over Snowflake** — data volume doesn't justify a separate warehouse; materialized views handle the analytical workload
- **American odds stored as integers** — canonical format from data sources, convert in application layer to preserve precision
- **Immutable odds snapshots** — line movement analysis requires historical price data, not just latest odds
- **BullMQ over cron** — persistent job state, retry logic, concurrency control, and monitoring

## License

MIT
