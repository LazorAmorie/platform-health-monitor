'use strict'

/**
 * Example Express application instrumented with node-health-agent.
 *
 * Run:
 *   cd examples/express-app && npm install && npm start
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

monitor.init({
  service: 'example-service',
  project: 'demo',
  server: process.env.MONITOR_SERVER || 'http://localhost:4000',
})

app.use(monitor.track)

app.get('/api/hello', (req, res) => {
  res.json({ message: 'Hello, World!', ts: new Date().toISOString() })
})

app.get('/api/users/:id', async (req, res) => {
  const delay = Math.floor(Math.random() * 250) + 50
  await new Promise((resolve) => setTimeout(resolve, delay))
  res.json({ id: req.params.id, name: 'John Doe', delay })
})

app.get('/api/products', async (req, res) => {
  await new Promise((resolve) => setTimeout(resolve, 120))
  res.json({ products: ['Widget A', 'Widget B', 'Widget C'] })
})

app.post('/api/transfer', async (req, res) => {
  await new Promise((resolve) => setTimeout(resolve, 340))
  res.status(201).json({ txId: `tx_${Date.now()}`, status: 'success' })
})

app.get('/api/error', (req, res) => {
  res.status(500).json({ error: 'Something went wrong' })
})

app.get('/api/not-found', (req, res) => {
  res.status(404).json({ error: 'Resource not found' })
})

const PORT = process.env.PORT || 5000
app.listen(PORT, () => {
  console.log(`[example-app] Listening on http://localhost:${PORT}`)
  console.log(
    `[example-app] Sending telemetry to ${process.env.MONITOR_SERVER || 'http://localhost:4000'}`
  )
})
