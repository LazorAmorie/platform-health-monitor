'use strict'

const pool = require('../db/pool')

async function ingestRoutes (fastify) {
  async function upsertServiceHeartbeat (service, project) {
    const { rows } = await pool.query(
      `WITH existing AS (
         SELECT status
         FROM services
         WHERE name = $1 AND project = $2
       ),
       upserted AS (
         INSERT INTO services (name, project, status, last_seen)
         VALUES ($1, $2, 'healthy', NOW())
         ON CONFLICT (name, project)
         DO UPDATE SET
           status = 'healthy',
           last_seen = NOW()
         RETURNING name
       )
       SELECT COALESCE((SELECT status FROM existing), 'new') AS previous_status`,
      [service, project]
    )

    return rows[0]?.previous_status || 'new'
  }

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

      const previousStatus = await upsertServiceHeartbeat(service, project)
      if (previousStatus === 'unhealthy') {
        fastify.log.info(`[status] ${service} UP (heartbeat resumed)`)
      }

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
      const previousStatus = await upsertServiceHeartbeat(service, project)
      if (previousStatus === 'unhealthy') {
        fastify.log.info(`[status] ${service} UP (heartbeat resumed)`)
      }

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
