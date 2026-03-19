'use strict'

/**
 * Example Express application instrumented with node-health-agent.
 *
 * Run:
 *   cd examples/express-app && npm install && node index.js
 *
 * Then hit endpoints like:
 *   curl http://localhost:5000/api/hello
 *   curl http://localhost:5000/api/users/42
 *   curl http://localhost:5000/api/error
 */

const express = require('express')
const monitor = require('node-health-agent')

const app = express()
app.use(express.json())

// ─── 1. Initialize the health agent ─────────────────────────────────────────
monitor.init({
  service: 'example-service',
  project: 'demo',
  server:  process.env.MONITOR_SERVER || 'http://localhost:4000',
  // heartbeatInterval: 5000  (default)
})

// ─── 2. Attach tracking middleware (before your routes) ─────────────────────
app.use(monitor.track)

// ─── 3. Application routes ───────────────────────────────────────────────────

app.get('/api/hello', (req, res) => {
  // Simulate a fast endpoint
  res.json({ message: 'Hello, World!', ts: new Date().toISOString() })
})

app.get('/api/users/:id', async (req, res) => {
  // Simulate variable latency (50–300 ms)
  const delay = Math.floor(Math.random() * 250) + 50
  await new Promise(r => setTimeout(r, delay))
  res.json({ id: req.params.id, name: 'John Doe', delay })
})

app.get('/api/products', async (req, res) => {
  // Simulate medium latency
  await new Promise(r => setTimeout(r, 120))
  res.json({ products: ['Widget A', 'Widget B', 'Widget C'] })
})

app.post('/api/transfer', async (req, res) => {
  // Simulate a slow write operation
  await new Promise(r => setTimeout(r, 340))
  res.status(201).json({ txId: `tx_${Date.now()}`, status: 'success' })
})

app.get('/api/error', (req, res) => {
  // Deliberately returns a 500 to test error tracking
  res.status(500).json({ error: 'Something went wrong' })
})

app.get('/api/not-found', (req, res) => {
  res.status(404).json({ error: 'Resource not found' })
})

// ─── Start ───────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000
app.listen(PORT, () => {
  console.log(`[example-app] Listening on http://localhost:${PORT}`)
  console.log(`[example-app] Sending telemetry to ${process.env.MONITOR_SERVER || 'http://localhost:4000'}`)
})
