# Platform Health Monitor - API Reference

Complete documentation for Monitor Server REST API endpoints.

## Base URL

```
http://localhost:4000
```

## Authentication

No authentication required (Phase 1). Consider implementing in Phase 2.

---

## Endpoints Overview

| Method | Path | Description |
|--------|------|-------------|
| POST | `/ingest/metrics` | Record request metric |
| POST | `/ingest/heartbeat` | Register service heartbeat |
| POST | `/ingest/system` | Record system metrics (CPU, memory) |
| GET | `/services` | List all services |
| GET | `/metrics` | Query request metrics |
| GET | `/metrics/summary` | Get per-endpoint aggregates |
| GET | `/health` | Server health check |

---

## Ingest Endpoints

### POST /ingest/metrics

Record a single request metric from a monitored service.

#### Request

**Headers:**
```
Content-Type: application/json
```

**Body Schema:**
```typescript
{
  service: string      // (required) Service name, e.g. "wallet-service"
  project?: string     // (optional) Project/team name, e.g. "masterkey"
  endpoint: string     // (required) API endpoint path, e.g. "/api/transfer"
  latency: number      // (required) Response time in milliseconds
  status: number       // (required) HTTP status code (200, 404, 500, etc)
  timestamp?: number   // (optional) Unix timestamp in seconds (default: current time)
}
```

**Example Request:**
```bash
curl -X POST http://localhost:4000/ingest/metrics \
  -H "Content-Type: application/json" \
  -d '{
    "service": "wallet-service",
    "project": "masterkey",
    "endpoint": "/api/transfer",
    "latency": 340,
    "status": 200,
    "timestamp": 1710000000
  }'
```

#### Response

**Success (201 Created):**
```json
{
  "ok": true
}
```

**Error (400 Bad Request):**
```json
{
  "error": "Missing required field: latency"
}
```

**Error (500 Internal Server Error):**
```json
{
  "ok": false,
  "error": "Database error"
}
```

#### Status Codes

| Code | Meaning |
|------|---------|
| 201 | Metric recorded successfully |
| 400 | Invalid or missing required fields |
| 500 | Database or server error |

#### Notes

- The service is automatically registered in the `services` table if it doesn't exist
- Endpoint path should be normalized (e.g., `/users/123` → `/users/:id` for grouping)
- Telemetry is asynchronous, so this endpoint returns immediately

---

### POST /ingest/heartbeat

Register a service heartbeat to track service health.

#### Request

**Headers:**
```
Content-Type: application/json
```

**Body Schema:**
```typescript
{
  service: string      // (required) Service name
  project?: string     // (optional) Project name
}
```

**Example Request:**
```bash
curl -X POST http://localhost:4000/ingest/heartbeat \
  -H "Content-Type: application/json" \
  -d '{
    "service": "wallet-service",
    "project": "masterkey"
  }'
```

#### Response

**Success (200 OK):**
```json
{
  "ok": true
}
```

**Error (400 Bad Request):**
```json
{
  "error": "Missing required field: service"
}
```

#### Status Codes

| Code | Meaning |
|------|---------|
| 200 | Heartbeat recorded |
| 400 | Invalid or missing required fields |
| 500 | Database error |

#### Notes

- Heartbeats should be sent every 5 seconds (configured in agent)
- Services not receiving heartbeats for 30 seconds are marked as unhealthy
- Updates `services.last_seen` and `services.status` in the database

---

### POST /ingest/system

Record system resource metrics (CPU, memory usage).

#### Request

**Headers:**
```
Content-Type: application/json
```

**Body Schema:**
```typescript
{
  service: string      // (required) Service name
  cpu?: number         // (optional) CPU usage percentage (0-100)
  memory?: number      // (optional) Memory usage percentage (0-100)
}
```

**Example Request:**
```bash
curl -X POST http://localhost:4000/ingest/system \
  -H "Content-Type: application/json" \
  -d '{
    "service": "wallet-service",
    "cpu": 45.5,
    "memory": 62.3
  }'
```

#### Response

**Success (201 Created):**
```json
{
  "ok": true
}
```

#### Status Codes

| Code | Meaning |
|------|---------|
| 201 | System metric recorded |
| 400 | Invalid request |
| 500 | Database error |

#### Notes

- Optional endpoint used for advanced monitoring
- Current Phase 1 doesn't display system metrics in dashboard (Phase 2 feature)

---

## Query Endpoints

### GET /services

List all registered services with their current health status.

#### Request

**Query Parameters:** None

**Example Request:**
```bash
curl http://localhost:4000/services
```

#### Response

**Success (200 OK):**
```json
[
  {
    "id": 1,
    "name": "wallet-service",
    "project": "masterkey",
    "status": "healthy",
    "last_seen": "2026-03-21T14:30:25.123Z",
    "seconds_since_heartbeat": 5
  },
  {
    "id": 2,
    "name": "api-gateway",
    "project": "masterkey",
    "status": "unhealthy",
    "last_seen": "2026-03-21T14:25:10.456Z",
    "seconds_since_heartbeat": 335
  }
]
```

**Error (500 Internal Server Error):**
```json
{
  "error": "Database error"
}
```

#### Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 500 | Database error |

#### Response Fields

| Field | Type | Description |
|-------|------|-------------|
| id | integer | Service database ID |
| name | string | Service name |
| project | string | Project/team name |
| status | string | `healthy` or `unhealthy` |
| last_seen | ISO 8601 | Timestamp of last heartbeat |
| seconds_since_heartbeat | integer | Seconds elapsed since last heartbeat |

#### Notes

- Services are marked `healthy` when actively sending heartbeats
- Services marked `unhealthy` after 30 seconds without heartbeat
- Results ordered by service name (ascending)

---

### GET /metrics

Query recent metrics with optional filtering.

#### Request

**Query Parameters:**

| Parameter | Type | Default | Max | Description |
|-----------|------|---------|-----|-------------|
| service | string | (none) | - | Filter by service name |
| endpoint | string | (none) | - | Filter by endpoint path |
| limit | integer | 200 | 1000 | Number of results to return |

**Example Requests:**
```bash
# Get last 200 metrics
curl http://localhost:4000/metrics

# Get metrics for specific service
curl "http://localhost:4000/metrics?service=wallet-service"

# Get metrics for specific endpoint
curl "http://localhost:4000/metrics?endpoint=/api/transfer"

# Combine filters
curl "http://localhost:4000/metrics?service=api-gateway&endpoint=/api/users&limit=50"
```

#### Response

**Success (200 OK):**
```json
[
  {
    "id": 1,
    "service": "wallet-service",
    "project": "masterkey",
    "endpoint": "/api/transfer",
    "latency": 340,
    "status_code": 200,
    "timestamp": "2026-03-21T14:30:25.123Z"
  },
  {
    "id": 2,
    "service": "wallet-service",
    "project": "masterkey",
    "endpoint": "/api/transfer",
    "latency": 325,
    "status_code": 200,
    "timestamp": "2026-03-21T14:30:23.456Z"
  }
]
```

**Error (500 Internal Server Error):**
```json
{
  "error": "Database error"
}
```

#### Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 500 | Database error |

#### Response Fields

| Field | Type | Description |
|-------|------|-------------|
| id | integer | Metric database ID |
| service | string | Service name |
| project | string | Project name |
| endpoint | string | API endpoint path |
| latency | integer | Response time in milliseconds |
| status_code | integer | HTTP status code |
| timestamp | ISO 8601 | When the request was made |

#### Notes

- Results are sorted by timestamp (newest first)
- Limit is capped at 1000 for performance
- Filters are combined with AND logic (all conditions must match)

---

### GET /metrics/summary

Get aggregated metrics per endpoint (average latency, p95 latency, error count).

#### Request

**Query Parameters:**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| service | string | (none) | Filter by service name (optional) |

**Example Requests:**
```bash
# Get aggregates for all services
curl http://localhost:4000/metrics/summary

# Get aggregates for specific service
curl "http://localhost:4000/metrics/summary?service=wallet-service"
```

#### Response

**Success (200 OK):**
```json
[
  {
    "service": "wallet-service",
    "endpoint": "/api/transfer",
    "total_requests": 150,
    "avg_latency": 340,
    "p95_latency": 520,
    "error_count": 3,
    "error_rate_pct": "2.00"
  },
  {
    "service": "wallet-service",
    "endpoint": "/api/balance",
    "total_requests": 420,
    "avg_latency": 45,
    "p95_latency": 78,
    "error_count": 0,
    "error_rate_pct": "0.00"
  }
]
```

**Error (500 Internal Server Error):**
```json
{
  "error": "Database error"
}
```

#### Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 500 | Database error |

#### Response Fields

| Field | Type | Description |
|-------|------|-------------|
| service | string | Service name |
| endpoint | string | API endpoint path |
| total_requests | integer | Total number of requests |
| avg_latency | integer | Average response time in milliseconds |
| p95_latency | integer | 95th percentile latency in milliseconds |
| error_count | integer | Count of 4xx/5xx responses |
| error_rate_pct | string | Error rate as percentage (e.g., "2.00") |

#### Notes

- Aggregates include all metrics for the service (or all services if not filtered)
- p95 is 95th percentile (95% of requests faster than this value)
- Error count includes all responses with status code >= 400
- Results ordered by service, then endpoint

---

### GET /health

Server health check endpoint.

#### Request

**Query Parameters:** None

**Example Request:**
```bash
curl http://localhost:4000/health
```

#### Response

**Success (200 OK):**
```json
{
  "status": "ok",
  "ts": "2026-03-21T14:30:25.123Z"
}
```

#### Status Codes

| Code | Meaning |
|------|---------|
| 200 | Server is healthy |

#### Notes

- Always returns 200 if server is running
- Use this for Docker health checks
- No database query required

---

## Rate Limits

No rate limits in Phase 1. Consider implementing in Phase 2 if needed.

---

## Error Handling

All endpoints follow consistent error response format:

```json
{
  "error": "Descriptive error message"
}
```

### Common Errors

| Status | Message | Cause |
|--------|---------|-------|
| 400 | `Missing required field: X` | Required field not provided |
| 400 | `Invalid input` | Malformed request body |
| 500 | `Database error` | PostgreSQL connection or query failed |

---

## Webhooks

Not implemented in Phase 1.

---

## Pagination

Metrics are returned in descending timestamp order (newest first).

Use `limit` parameter to paginate:

```bash
# Get first 100
curl "http://localhost:4000/metrics?limit=100"

# Dashboard typically fetches last 200
curl "http://localhost:4000/metrics?limit=200"
```

For older data, consider implementing `offset` in Phase 2.

---

## Performance Tips

1. **Ingest Endpoints** - Non-blocking, safe to call frequently
2. **Query Endpoints** - Use `limit` to avoid large result sets
3. **Summary Endpoint** - Index on service + endpoint, very fast
4. **Filtering** - Always filter by service when possible

---

## Example Client Code (JavaScript)

```javascript
// Fetch all services
const services = await fetch('http://localhost:4000/services')
  .then(r => r.json())

// Fetch metrics for a service
const metrics = await fetch('http://localhost:4000/metrics?service=api-gateway&limit=100')
  .then(r => r.json())

// Fetch summary for endpoint analysis
const summary = await fetch('http://localhost:4000/metrics/summary?service=wallet-service')
  .then(r => r.json())

// Send a metric (usually done by agent automatically)
await fetch('http://localhost:4000/ingest/metrics', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    service: 'my-app',
    endpoint: '/api/users',
    latency: 125,
    status: 200
  })
})
```

---

## Curl Examples

### Record Metrics

```bash
# Single metric
curl -X POST http://localhost:4000/ingest/metrics \
  -H "Content-Type: application/json" \
  -d '{"service":"api","endpoint":"/users","latency":120,"status":200}'

# With timestamp
curl -X POST http://localhost:4000/ingest/metrics \
  -H "Content-Type: application/json" \
  -d '{"service":"api","endpoint":"/users","latency":120,"status":200,"timestamp":'$(date +%s)'}'
```

### Send Heartbeat

```bash
curl -X POST http://localhost:4000/ingest/heartbeat \
  -H "Content-Type: application/json" \
  -d '{"service":"api-gateway"}'
```

### Query Metrics

```bash
# Pretty print results
curl http://localhost:4000/metrics | jq

# With filters
curl "http://localhost:4000/metrics?service=wallet&limit=50" | jq

# Summary
curl http://localhost:4000/metrics/summary | jq '.[] | {endpoint, avg_latency, error_rate_pct}'
```

---

## Changelog

### Phase 1 (Current)
- Core ingest/query endpoints
- Service registration & heartbeat tracking
- Metric aggregation

### Phase 2 (Planned)
- Authentication & API keys
- Rate limiting
- Webhook notifications
- Data retention policies
- Metric exports (CSV, JSON)
- Advanced filtering & search

---

## Support

For issues or questions:
1. Check [README.md](../README.md) for general documentation
2. Review [IMPLEMENTATION_STATUS.md](../IMPLEMENTATION_STATUS.md) for component details
3. Test with [examples/express-app](../examples/express-app) integration
