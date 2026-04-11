'use strict'

require('dotenv').config()

const fastify = require('fastify')({ logger: true })
const cors    = require('@fastify/cors')

const pool = require('./db/pool')
const ingestRoutes = require('./routes/ingest')
const queryRoutes  = require('./routes/query')
const { startHeartbeatChecker } = require('./services/heartbeat')
const { startRuntimeMonitor } = require('./services/runtime-monitor')

async function ensureDatabaseIndexes () {
  await pool.query('CREATE INDEX IF NOT EXISTS idx_services_name ON services (name)')
  await pool.query('CREATE INDEX IF NOT EXISTS idx_services_last_seen ON services (last_seen DESC)')
}

async function build () {
  // CORS — allow dashboard on any origin during development
  await fastify.register(cors, { origin: true })

  // Routes
  fastify.register(ingestRoutes, { prefix: '/ingest' })
  fastify.register(queryRoutes)

  // Root health check
  fastify.get('/health', async () => ({ status: 'ok', ts: new Date().toISOString() }))

  return fastify
}

async function main () {
  await pool.query('SELECT 1')
  await ensureDatabaseIndexes()

  const app  = await build()
  startRuntimeMonitor(app)
  const port = parseInt(process.env.PORT || '4000', 10)
  const host = process.env.HOST || '0.0.0.0'

  await app.listen({ port, host })
  console.log(`[server] Monitor Server listening on port ${port}`)

  // Start background heartbeat staleness checker
  startHeartbeatChecker()
}

main().catch(err => {
  console.error('[server] Fatal error:', err)
  process.exit(1)
})
