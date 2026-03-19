-- Platform Health Monitor — PostgreSQL Schema
-- Run automatically by Docker on first start

CREATE TABLE IF NOT EXISTS services (
  id          SERIAL PRIMARY KEY,
  name        TEXT        NOT NULL,
  project     TEXT        NOT NULL,
  status      TEXT        NOT NULL DEFAULT 'healthy',
  last_seen   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (name, project)
);

CREATE TABLE IF NOT EXISTS metrics (
  id          SERIAL PRIMARY KEY,
  service     TEXT        NOT NULL,
  project     TEXT,
  endpoint    TEXT        NOT NULL,
  latency     INTEGER     NOT NULL,  -- milliseconds
  status_code INTEGER     NOT NULL,
  timestamp   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS system_metrics (
  id          SERIAL PRIMARY KEY,
  service     TEXT        NOT NULL,
  cpu         NUMERIC(5,2),          -- percentage 0-100
  memory      NUMERIC(5,2),          -- percentage 0-100
  timestamp   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast dashboard queries
CREATE INDEX IF NOT EXISTS idx_metrics_service     ON metrics (service);
CREATE INDEX IF NOT EXISTS idx_metrics_timestamp   ON metrics (timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_metrics_endpoint    ON metrics (service, endpoint);
CREATE INDEX IF NOT EXISTS idx_sys_metrics_service ON system_metrics (service);
CREATE INDEX IF NOT EXISTS idx_services_last_seen  ON services (last_seen DESC);
