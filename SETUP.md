# Setup & Deployment Guide

Complete step-by-step guide to set up and deploy the Platform Health Monitoring System.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Quick Start (5 minutes)](#quick-start-5-minutes)
3. [Detailed Setup](#detailed-setup)
4. [Integration Guide](#integration-guide)
5. [Docker Deployment](#docker-deployment)
6. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required

- **Node.js** 14+ ([download](https://nodejs.org/))
- **npm** or **yarn**
- **PostgreSQL** 12+ OR **Docker** & **Docker Compose**

### Check Installation

```bash
node --version          # Should be v14.0.0 or higher
npm --version           # Should be 6.0.0 or higher
docker --version        # Optional but recommended
```

---

## Quick Start (5 minutes)

### Option A: Docker Compose (Fastest)

```bash
# 1. Navigate to project root
cd platform-health-monitor

# 2. Start all services with Docker
cd docker
docker-compose up -d

# 3. Verify services are running
docker-compose ps
docker-compose logs server

# 4. Test Monitor Server is working
curl http://localhost:4000/health
# Expected: {"status":"ok","ts":"..."}
```

Services running:
- ✅ PostgreSQL: `localhost:5432`
- ✅ Monitor Server: `http://localhost:4000`

### Option B: Native Node.js + PostgreSQL

```bash
# 1. Start PostgreSQL (if not already running)
# Windows: Use pgAdmin or postgresql service
# Mac: brew services start postgresql
# Linux: sudo service postgresql start

# 2. Initialize database
psql -U postgres -f docker/init.sql
# Or manually run SQL commands in PgAdmin

# 3. Start Monitor Server
cd server
npm install
PORT=4000 npm run dev

# 4. Verify
curl http://localhost:4000/health
```

---

## Detailed Setup

### Step 1: Database Setup

#### Option A: Docker (Recommended)

```bash
docker run --name postgres-phm \
  -e POSTGRES_USER=monitor \
  -e POSTGRES_PASSWORD=monitor_secret \
  -e POSTGRES_DB=platform_health \
  -p 5432:5432 \
  -d postgres:15-alpine
```

#### Option B: Native PostgreSQL

Install PostgreSQL locally, then:

```bash
# Create database
createdb -U postgres platform_health

# Create user
psql -U postgres -c "CREATE USER monitor WITH PASSWORD 'monitor_secret';"
psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE platform_health TO monitor;"

# Initialize schema
psql -U monitor -d platform_health -f docker/init.sql
```

#### Verify Database

```bash
psql -U monitor -h localhost -d platform_health -c "SELECT * FROM services;"
# Should return empty table (no error)
```

### Step 2: Monitor Server Setup

```bash
cd server

# Install dependencies
npm install

# Create .env file (optional, uses defaults)
cat > .env << EOF
DB_HOST=localhost
DB_PORT=5432
DB_USER=monitor
DB_PASSWORD=monitor_secret
DB_NAME=platform_health
PORT=4000
HEARTBEAT_TIMEOUT_SECONDS=30
EOF

# Start in development mode
npm run dev

# Or start for production
npm run start

# Expected output:
# [server] Monitor Server listening on port 4000
# [heartbeat] Checker started (timeout = 30s, interval = 10s)
```

### Step 3: Dashboard Setup

```bash
cd dashboard

# Install dependencies
npm install

# Create .env.local file
cat > .env.local << EOF
NEXT_PUBLIC_MONITOR_SERVER=http://localhost:4000
EOF

# Start development server
npm run dev

# Expected output:
# ready - started server on 0.0.0.0:3000, url: http://localhost:3000
```

Visit: `http://localhost:3000`

### Step 4: Test with Example App

```bash
cd examples/express-app

# Install dependencies
npm install

# Start the example application
MONITOR_SERVER=http://localhost:4000 node index.js

# Expected output:
# [example-app] Listening on http://localhost:5000
# [example-app] Sending telemetry to http://localhost:4000
```

### Step 5: Generate Test Data

In a new terminal:

```bash
# Send test requests
for i in {1..10}; do
  curl http://localhost:5000/api/hello
  curl http://localhost:5000/api/users/42
  curl http://localhost:5000/api/transfer
  sleep 1
done

# Alternatively, use the provided test script
cd examples/express-app
bash load-test.sh  # If available
```

### Step 6: View Results in Dashboard

Open http://localhost:3000

You should see:
- ✅ Services Overview page with "example-service"
- ✅ Endpoint Performance showing `/api/hello`, `/api/users/:id`, etc.
- ✅ Latency Trends with response time data
- ✅ Health Scores for the service

---

## Integration Guide

### Integrate into Your Express App

#### 1. Install the Agent

```bash
npm install node-health-agent
```

Or add to your project locally:

```bash
npm install ../platform-health-monitor/agents/node-agent
```

#### 2. Initialize in Your App

```javascript
// app.js or main entry point
const express = require('express')
const monitor = require('node-health-agent')

const app = express()

// Initialize monitoring BEFORE defining routes
monitor.init({
  service: 'my-api-service',           // Your service name
  project: 'my-project',               // Optional: your project/team
  server: process.env.MONITOR_SERVER || 'http://localhost:4000'
})

// Attach the tracking middleware (before your routes)
app.use(monitor.track)

// Your routes
app.get('/api/users', (req, res) => {
  res.json({ users: [] })
})

app.post('/api/transfer', async (req, res) => {
  // Simulate some work
  await new Promise(r => setTimeout(r, 100))
  res.json({ status: 'complete' })
})

app.listen(3000, () => {
  console.log('API listening on port 3000')
})
```

#### 3. Set Environment Variable

```bash
# Development
export MONITOR_SERVER=http://localhost:4000
node app.js

# Production
export MONITOR_SERVER=https://monitor.prod.example.com
node app.js
```

#### 4. Verify Integration

```bash
# Make a request to your app
curl http://localhost:3000/api/users

# Check Monitor Server received the metric
curl http://localhost:4000/services
# Should show your service

curl http://localhost:4000/metrics?service=my-api-service
# Should show your request
```

### Advanced Configuration

```javascript
monitor.init({
  service: 'my-service',      // Required
  project: 'my-project',      // Optional
  server: 'http://localhost:4000',  // Optional, default shown
  heartbeatInterval: 5000     // Optional, default: 5000ms
})

// Optional: Stop monitoring (e.g., for testing)
// monitor.stop()
```

---

## Docker Deployment

### Build Custom Image

```bash
cd server
docker build -t platform-health-monitor:latest .
docker run -e DB_HOST=postgres -e PORT=4000 -p 4000:4000 platform-health-monitor:latest
```

### Docker Compose (Production)

```bash
cd docker

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f server
docker-compose logs -f postgres

# Stop services
docker-compose down

# Stop and remove volumes (cleanup)
docker-compose down -v
```

### Kubernetes Deployment (Phase 2)

Planned for future releases. See [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) for roadmap.

---

## Environment Variables

### Monitor Server

```bash
DB_HOST=localhost                  # PostgreSQL host
DB_PORT=5432                       # PostgreSQL port
DB_USER=monitor                    # Database user
DB_PASSWORD=monitor_secret         # Database password
DB_NAME=platform_health            # Database name
PORT=4000                          # HTTP port
HEARTBEAT_TIMEOUT_SECONDS=30       # Service timeout
```

### Dashboard

```bash
NEXT_PUBLIC_MONITOR_SERVER=http://localhost:4000
```

### Application (Running Agent)

```bash
MONITOR_SERVER=http://localhost:4000
```

---

## Production Checklist

- [ ] Use strong database password
- [ ] Set `HEARTBEAT_TIMEOUT_SECONDS` appropriately for your SLA
- [ ] Use HTTPS for Monitor Server and Dashboard
- [ ] Set up database backups
- [ ] Configure log aggregation
- [ ] Set up alerts for service health
- [ ] Implement authentication (Phase 2)
- [ ] Test failover scenarios
- [ ] Document runbooks for operators

---

## Troubleshooting

### Monitor Server Won't Start

**Error:** `Error: connect ECONNREFUSED 127.0.0.1:5432`

**Solution:** PostgreSQL not running
```bash
# Check if PostgreSQL is running
psql -U monitor -h localhost -d platform_health -c "SELECT 1"

# If not, start it
# Docker: docker start postgres-phm
# Native: sudo service postgresql start
```

### Agent Not Sending Data

**Check:**
1. Is Monitor Server running?
   ```bash
   curl http://localhost:4000/health
   ```

2. Is agent initialized?
   ```javascript
   // Should see console output:
   // [node-health-agent] Initialized — service="my-service"
   ```

3. Is middleware attached before routes?
   ```javascript
   // Correct order:
   monitor.init({ ... })
   app.use(monitor.track)  // Must come before routes
   app.get('/...', ...)
   ```

4. Are there firewall issues?
   ```bash
   # Test connectivity
   telnet localhost 4000
   ```

### Dashboard Shows No Data

**Check:**
1. Is Monitor Server running?
   ```bash
   curl http://localhost:4000/services
   ```

2. Have you sent test requests?
   ```bash
   curl http://localhost:5000/api/hello
   curl http://localhost:4000/metrics
   ```

3. Is dashboard pointing to correct server?
   ```bash
   # Check .env.local
   cat dashboard/.env.local
   # Should have: NEXT_PUBLIC_MONITOR_SERVER=http://localhost:4000
   ```

### High Memory Usage

**Solution:**
- Reduce metric retention period (future feature)
- Archive old metrics to separate storage
- Run maintenance query:
  ```sql
  DELETE FROM metrics WHERE timestamp < NOW() - INTERVAL '7 days';
  ```

### Database Connection Timeout

**Solution:**
- Increase `DB_MAX_CONNECTIONS` in server
- Check database resources
- Review active queries:
  ```sql
  SELECT * FROM pg_stat_activity;
  ```

---

## Performance Tuning

### Agent Impact

- Latency added: <1ms per request
- Memory overhead: ~10MB
- CPU impact: Negligible

### Server Tuning

```bash
# Adjust connection pool size
DB_MAX_CONNECTIONS=20  # Default: 10
```

### Database Tuning

The init.sql script includes optimal indexes. For even better performance:

```sql
-- Analyze statistics
ANALYZE metrics;
ANALYZE services;

-- Create additional indexes if needed
CREATE INDEX idx_metrics_project ON metrics (project);
```

---

## Security Considerations

Phase 1 (Current):
- ⚠️ No authentication
- ⚠️ No rate limiting
- ⚠️ No input validation beyond schema

Phase 2 (Planned):
- [ ] API key authentication
- [ ] Rate limiting
- [ ] CORS configuration
- [ ] Input sanitization
- [ ] SQL injection prevention (already using parameterized queries)

For now:
- Keep Monitor Server on internal network
- Firewall dashboard access
- Use VPN for remote access

---

## Monitoring the Monitor

Monitor your Monitor Server health:

```bash
# Check service status
curl http://localhost:4000/health

# Check database connectivity
psql -U monitor -h localhost -d platform_health -c "SELECT count(*) FROM metrics;"

# View recent logs
docker-compose logs --tail=100 server

# Check resource usage
docker stats phm_server
```

---

## Next Steps

1. ✅ Complete setup
2. ✅ Integrate agent into your apps
3. ✅ View metrics in dashboard
4. 📈 Set up alerts (Phase 2)
5. 📊 Export data (Phase 2)
6. 🔐 Add authentication (Phase 2)

---

## Getting Help

- 📖 See [README.md](README.md) for overview
- 🔌 See [API.md](API.md) for API reference
- 🐛 Check [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) for known issues
- 📁 Review [examples/express-app](examples/express-app) for integration example
