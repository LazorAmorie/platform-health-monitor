# Platform Health Monitor

`platform-health-monitor` is a local-first monorepo for collecting service telemetry, storing it in PostgreSQL, and visualizing service health in a Next.js dashboard.

## Stack

- `server/`: Fastify ingestion and query API on `http://localhost:4000`
- `agents/node-agent/`: lightweight telemetry agent for Node.js apps
- `dashboard/`: Next.js dashboard on `http://localhost:3000`
- `examples/express-app/`: sample app that emits heartbeats and request metrics on `http://localhost:5000`

## Updated File Structure

```text
platform-health-monitor/
|-- agents/
|   `-- node-agent/
|-- dashboard/
|   |-- app/
|   |-- components/
|   |-- lib/
|   `-- .env.example
|-- examples/
|   |-- express-app/
|   |   `-- .env.example
|   `-- package.json
|-- server/
|   |-- db/
|   |   `-- schema.sql
|   |-- src/
|   |-- .env
|   `-- .env.example
|-- API.md
|-- DELIVERABLES.md
|-- IMPLEMENTATION_STATUS.md
|-- PHASE1_COMPLETE.md
|-- QUICK_REFERENCE.md
|-- SETUP.md
`-- package.json
```

## Local Prerequisites

- Node.js 18+
- PostgreSQL running locally on `localhost:5432`
- `psql` available in your shell

## Database Setup

Create the database user and database manually:

```sql
CREATE USER monitor WITH PASSWORD '5002';
CREATE DATABASE platform_health OWNER monitor;
```

Apply the schema:

```bash
cd server/db
psql -U monitor -d platform_health -f schema.sql
```

## Environment Defaults

The server defaults to local PostgreSQL:

```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=monitor
DB_PASSWORD=5002
DB_NAME=platform_health
```

The dashboard defaults to:

```env
NEXT_PUBLIC_MONITOR_SERVER=http://localhost:4000
```

The example app defaults to:

```env
MONITOR_SERVER=http://localhost:4000
PORT=5000
```

## Install

```bash
npm install
cd server && npm install
cd ../dashboard && npm install
cd ../examples && npm install
```

## Run Locally

1. Start PostgreSQL locally.
2. Apply `server/db/schema.sql` with `psql`.
3. Start the server with `cd server && npm run dev`.
4. Start the dashboard with `cd dashboard && npm run dev`.
5. Start the example app with `cd examples/express-app && npm start`.
6. Hit the example endpoints:

```bash
curl http://localhost:5000/api/hello
curl http://localhost:5000/api/users/42
curl http://localhost:5000/api/products
curl http://localhost:5000/api/error
```

7. Open `http://localhost:3000` and confirm the service list updates from `http://localhost:4000/services`.

## Root Scripts

- `npm run server`
- `npm run dashboard`
- `npm run example`
- `npm run dev`

`npm run dev` starts the server and dashboard together with `concurrently`.

## Key Fixes

- Removed all tracked legacy orchestration assets and startup assumptions.
- Moved the SQL schema to `server/db/schema.sql`.
- Updated server defaults to local PostgreSQL credentials.
- Added a startup database check so the server fails fast on bad local DB config.
- Fixed the dashboard layout and replaced the homepage with a working services table.
- Kept the example app pointed at the local monitor server.

See `SETUP.md` for the full local workflow and `API.md` for route details.
