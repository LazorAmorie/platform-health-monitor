'use strict'

const { monitorEventLoopDelay } = require('node:perf_hooks')

function startRuntimeMonitor(fastify, options = {}) {
  const requestLogIntervalMs = options.requestLogIntervalMs || 1000
  const lagWarnMs = options.lagWarnMs || 120

  let requestsInWindow = 0

  fastify.addHook('onRequest', async (request) => {
    request.startNs = process.hrtime.bigint()
    requestsInWindow += 1
  })

  fastify.addHook('onResponse', async (request, reply) => {
    if (!request.startNs) return

    const durationMs = Number(process.hrtime.bigint() - request.startNs) / 1e6
    if (durationMs > 200) {
      fastify.log.warn({
        msg: 'Slow request',
        method: request.method,
        url: request.url,
        statusCode: reply.statusCode,
        durationMs: Math.round(durationMs),
      })
    }
  })

  setInterval(() => {
    fastify.log.info({ rps: requestsInWindow }, '[perf] requests/sec')
    requestsInWindow = 0
  }, requestLogIntervalMs)

  const histogram = monitorEventLoopDelay({ resolution: 20 })
  histogram.enable()

  setInterval(() => {
    const meanMs = histogram.mean / 1e6
    const maxMs = histogram.max / 1e6

    if (maxMs > lagWarnMs) {
      fastify.log.warn({
        msg: 'Event loop lag detected',
        meanLagMs: Math.round(meanMs),
        maxLagMs: Math.round(maxMs),
      })
    }

    histogram.reset()
  }, 5000)
}

module.exports = { startRuntimeMonitor }
