# node-health-agent

> Lightweight Express middleware for the Platform Health Monitor — zero dependencies, fully async, never blocks your app.

## Installation

```bash
# From monorepo root — link locally
npm install ../agents/node-agent

# Or publish to npm and install normally
npm install node-health-agent
```

## Quick Start

```js
const express = require('express')
const monitor = require('node-health-agent')

const app = express()

// 1. Initialize the agent (call before app.use(monitor.track))
monitor.init({
  service: 'wallet-service',   // required
  project: 'masterkey',        // optional — groups services by project
  server:  'http://localhost:4000', // Monitor Server URL
})

// 2. Register the tracking middleware (should be early in the chain)
app.use(monitor.track)

// 3. Your routes
app.get('/api/hello', (req, res) => res.json({ hello: 'world' }))

app.listen(5000)
```

## Options

| Option              | Type     | Default                    | Description                                |
|---------------------|----------|----------------------------|--------------------------------------------|
| `service`           | string   | **required**               | Unique service identifier                  |
| `project`           | string   | `''`                       | Project / team name                        |
| `server`            | string   | `http://localhost:4000`    | Monitor Server base URL                    |
| `heartbeatInterval` | number   | `5000`                     | Heartbeat frequency in milliseconds        |

## What gets tracked

- **Latency** — wall-clock time from request received to response finished
- **Endpoint** — Express route path (e.g. `/users/:id` — not the raw URL)
- **Status code** — HTTP response status

## Requirements

- Node.js ≥ 18 (uses built-in `fetch`; falls back to `http` module on older versions)
- Express ≥ 4

## API

```js
monitor.init(options)   // Initialize agent + start heartbeat
monitor.track           // Express middleware (req, res, next)
monitor.stop()          // Stop heartbeat timer (useful in tests)
```
