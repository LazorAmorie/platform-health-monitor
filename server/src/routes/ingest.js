'use strict'

const pool = require('../db/pool')

async function ingestRoutes (fastify) {
  /**
   * POST /ingest/metrics
   * Body: { service, project, endpoint, latency, status, timestamp }
   */
  fastify.post('/metrics', {
    schema: {
      body: {
        type: 'object',
        required: ['service', 'endpoint', 'latency', 'status'],
        properties: {
          service:   { type: 'string' },
          project:   { type: 'string' },
          endpoint:  { type: 'string' },
          latency:   { type: 'number' },
          status:    { type: 'number' },
          timestamp: { type: 'number' },
        },
      },
    },
  }, async (request, reply) => {
    const { service, project = '', endpoint, latency, status, timestamp } = request.body

    const ts = timestamp
      ? new Date(timestamp * 1000).toISOString()
      : new Date().toISOString()

    try {
      // Insert metric
      await pool.query(
        `INSERT INTO metrics (service, project, endpoint, latency, status_code, timestamp)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [service, project, endpoint, Math.round(latency), status, ts]
      )

      // Keep services.last_seen up to date (upsert)
      await pool.query(
        `INSERT INTO services (name, project, status, last_seen)
         VALUES ($1, $2, 'healthy', NOW())
         ON CONFLICT (name, project)
         DO UPDATE SET last_seen = NOW(), status = 'healthy'`,
        [service, project]
      )

      return reply.code(201).send({ ok: true })
    } catch (err) {
      fastify.log.error(err)
      return reply.code(500).send({ ok: false, error: 'Database error' })
    }
  })

  /**
   * POST /ingest/heartbeat
   * Body: { service, project }
   */
  fastify.post('/heartbeat', {
    schema: {
      body: {
        type: 'object',
        required: ['service'],
        properties: {
          service: { type: 'string' },
          project: { type: 'string' },
        },
      },
    },
  }, async (request, reply) => {
    const { service, project = '' } = request.body

    try {
      await pool.query(
        `INSERT INTO services (name, project, status, last_seen)
         VALUES ($1, $2, 'healthy', NOW())
         ON CONFLICT (name, project)
         DO UPDATE SET last_seen = NOW(), status = 'healthy'`,
        [service, project]
      )

      return reply.code(200).send({ ok: true })
    } catch (err) {
      fastify.log.error(err)
      return reply.code(500).send({ ok: false, error: 'Database error' })
    }
  })

  /**
   * POST /ingest/system
   * Body: { service, cpu, memory }
   */
  fastify.post('/system', {
    schema: {
      body: {
        type: 'object',
        required: ['service'],
        properties: {
          service: { type: 'string' },
          cpu:     { type: 'number' },
          memory:  { type: 'number' },
        },
      },
    },
  }, async (request, reply) => {
    const { service, cpu = 0, memory = 0 } = request.body

    try {
      await pool.query(
        `INSERT INTO system_metrics (service, cpu, memory, timestamp)
         VALUES ($1, $2, $3, NOW())`,
        [service, cpu, memory]
      )
      return reply.code(201).send({ ok: true })
    } catch (err) {
      fastify.log.error(err)
      return reply.code(500).send({ ok: false, error: 'Database error' })
    }
  })
}

module.exports = ingestRoutes
