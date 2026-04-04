'use strict'

const pool = require('../db/pool')

async function queryRoutes (fastify) {
  function buildWhereClause (conditions, suffix = '') {
    if (conditions.length === 0) {
      return suffix ? `WHERE ${suffix}` : ''
    }

    const where = `WHERE ${conditions.join(' AND ')}`
    return suffix ? `${where} AND ${suffix}` : where
  }

  /**
   * GET /services
   * Returns all services with their health status.
   */
  fastify.get('/services', async (request, reply) => {
    try {
      const { rows } = await pool.query(
        `SELECT
           id,
           name,
           project,
           status,
           last_seen,
           ROUND(EXTRACT(EPOCH FROM (NOW() - last_seen))) AS seconds_since_heartbeat
         FROM services
         ORDER BY name ASC`
      )
      return reply.send(rows)
    } catch (err) {
      fastify.log.error(err)
      return reply.code(500).send({ error: 'Database error' })
    }
  })

  /**
   * GET /metrics?service=&limit=&endpoint=
   * Returns recent metric rows for a service.
   */
  fastify.get('/metrics', async (request, reply) => {
    const { service, limit = '200', endpoint } = request.query

    try {
      const conditions = []
      const params     = []

      if (service) {
        params.push(service)
        conditions.push(`service = $${params.length}`)
      }

      if (endpoint) {
        params.push(endpoint)
        conditions.push(`endpoint = $${params.length}`)
      }

      const where  = buildWhereClause(conditions)
      const lim    = Math.min(parseInt(limit, 10) || 200, 1000)
      params.push(lim)

      const { rows } = await pool.query(
        `SELECT id, service, project, endpoint, latency, status_code, timestamp
         FROM metrics
         ${where}
         ORDER BY timestamp DESC
         LIMIT $${params.length}`,
        params
      )
      return reply.send(rows)
    } catch (err) {
      fastify.log.error(err)
      return reply.code(500).send({ error: 'Database error' })
    }
  })

  /**
   * GET /metrics/summary?service=
   * Returns per-endpoint aggregates: avg latency, p95, error count.
   */
  fastify.get('/metrics/summary', async (request, reply) => {
    const { service } = request.query

    try {
      const params     = []
      const conditions = []

      if (service) {
        params.push(service)
        conditions.push(`service = $${params.length}`)
      }

      const where = buildWhereClause(conditions)

      const { rows } = await pool.query(
        `SELECT
           service,
           endpoint,
           COUNT(*)                                           AS total_requests,
           ROUND(AVG(latency))                               AS avg_latency,
           ROUND(PERCENTILE_CONT(0.95) WITHIN GROUP
             (ORDER BY latency))                             AS p95_latency,
           SUM(CASE WHEN status_code >= 400 THEN 1 ELSE 0 END) AS error_count,
           ROUND(
             SUM(CASE WHEN status_code >= 400 THEN 1 ELSE 0 END)::NUMERIC
             / COUNT(*) * 100, 2
           )                                                 AS error_rate_pct
         FROM metrics
         ${where}
         GROUP BY service, endpoint
         ORDER BY service, avg_latency DESC`,
        params
      )
      return reply.send(rows)
    } catch (err) {
      fastify.log.error(err)
      return reply.code(500).send({ error: 'Database error' })
    }
  })

  /**
   * GET /metrics/timeseries?service=&endpoint=&interval=5m
   * Returns binned latency averages for charting.
   */
  fastify.get('/metrics/timeseries', async (request, reply) => {
    const { service, endpoint, interval = '5 minutes' } = request.query

    try {
      const params     = []
      const conditions = []
      const lookbackByInterval = {
        '5m': '5 minutes',
        '15m': '15 minutes',
        '1h': '1 hour',
        '6h': '6 hours',
        '24h': '24 hours',
      }
      const lookback = lookbackByInterval[interval] || '6 hours'

      if (service) {
        params.push(service)
        conditions.push(`service = $${params.length}`)
      }
      if (endpoint) {
        params.push(endpoint)
        conditions.push(`endpoint = $${params.length}`)
      }

      const where = buildWhereClause(
        conditions,
        `timestamp > NOW() - INTERVAL '${lookback}'`
      )

      const { rows } = await pool.query(
        `SELECT
           DATE_TRUNC('minute', timestamp) AS bucket,
           ROUND(AVG(latency))             AS avg_latency,
           COUNT(*)                        AS requests,
           SUM(CASE WHEN status_code >= 400 THEN 1 ELSE 0 END) AS errors
         FROM metrics
         ${where}
         GROUP BY bucket
         ORDER BY bucket ASC`,
        params
      )
      return reply.send(rows)
    } catch (err) {
      fastify.log.error(err)
      return reply.code(500).send({ error: 'Database error' })
    }
  })

  /**
   * GET /system-metrics?service=&limit=
   */
  fastify.get('/system-metrics', async (request, reply) => {
    const { service, limit = '100' } = request.query

    try {
      const params     = []
      const conditions = []

      if (service) {
        params.push(service)
        conditions.push(`service = $${params.length}`)
      }

      const where = buildWhereClause(conditions)
      const lim   = Math.min(parseInt(limit, 10) || 100, 500)
      params.push(lim)

      const { rows } = await pool.query(
        `SELECT service, cpu, memory, timestamp
         FROM system_metrics
         ${where}
         ORDER BY timestamp DESC
         LIMIT $${params.length}`,
        params
      )
      return reply.send(rows)
    } catch (err) {
      fastify.log.error(err)
      return reply.code(500).send({ error: 'Database error' })
    }
  })
}

module.exports = queryRoutes

