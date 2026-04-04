# Local Setup

## 1. Create the PostgreSQL Role and Database

Run these commands from `psql` as a PostgreSQL superuser:

```sql
CREATE USER monitor WITH PASSWORD '5002';
CREATE DATABASE platform_health OWNER monitor;
```

If the role already exists, update the password instead:

```sql
ALTER USER monitor WITH PASSWORD '5002';
```

## 2. Apply the Schema

```bash
cd server/db
psql -U monitor -d platform_health -f schema.sql
```

## 3. Install Dependencies

```bash
npm install
cd server && npm install
cd ../dashboard && npm install
cd ../examples && npm install
```

## 4. Start the Monitor Server

```bash
cd server
npm run dev
```

The server listens on `http://localhost:4000`.

## 5. Start the Dashboard

```bash
cd dashboard
npm run dev
```

The dashboard listens on `http://localhost:3000`.

## 6. Start the Example App

```bash
cd examples/express-app
npm start
```

The example app listens on `http://localhost:5000`.

## 7. Generate Telemetry

```bash
curl http://localhost:5000/api/hello
curl http://localhost:5000/api/users/42
curl http://localhost:5000/api/products
curl http://localhost:5000/api/error
```

These requests produce:

- `POST /ingest/heartbeat`
- `POST /ingest/metrics`

## 8. Verify End-to-End

Check the server APIs:

```bash
curl http://localhost:4000/services
curl http://localhost:4000/metrics
```

Then open `http://localhost:3000` and confirm the dashboard shows:

- `name`
- `status`
- `last_seen`
