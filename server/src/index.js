'use strict'

require('dotenv').config()

const fastify = require('fastify')({ logger: true })
const cors    = require('@fastify/cors')

const ingestRoutes = require('./routes/ingest')
const queryRoutes  = require('./routes/query')
const { startHeartbeatChecker } = require('./services/heartbeat')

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
  const app  = await build()
  const port = parseInt(process.env.PORT || '4000', 10)

  await app.listen({ port, host: '0.0.0.0' })
  console.log(`[server] Monitor Server listening on port ${port}`)

  // Start background heartbeat staleness checker
  startHeartbeatChecker()
}

main().catch(err => {
  console.error('[server] Fatal error:', err)
  process.exit(1)
})
