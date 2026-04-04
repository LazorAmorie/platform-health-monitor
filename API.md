# API Reference

Base URL: `http://localhost:4000`

## `POST /ingest/metrics`

Accepts request telemetry.

```json
{
  "service": "example-service",
  "project": "demo",
  "endpoint": "/api/hello",
  "latency": 42,
  "status": 200,
  "timestamp": 1719868800
}
```

## `POST /ingest/heartbeat`

Marks a service as active.

```json
{
  "service": "example-service",
  "project": "demo"
}
```

## `GET /services`

Returns registered services with:

- `name`
- `project`
- `status`
- `last_seen`
- `seconds_since_heartbeat`

## `GET /metrics`

Returns recent request metrics. Supports:

- `service`
- `endpoint`
- `limit`

## Additional Routes

- `GET /health`
- `GET /metrics/summary`
- `GET /metrics/timeseries`
- `GET /system-metrics`
