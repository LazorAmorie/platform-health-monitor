'use strict'

const DEFAULT_SERVICES = 30
const MIN_SERVICES = 20
const MAX_SERVICES = 50
const HEARTBEAT_MIN_MS = 5_000
const HEARTBEAT_MAX_MS = 10_000
const METRICS_MIN_MS = 10_000
const METRICS_MAX_MS = 15_000
const PAUSE_MIN_MS = 30_000
const PAUSE_MAX_MS = 60_000

function parseArgs() {
  const args = process.argv.slice(2)
  const parsed = {
    services: DEFAULT_SERVICES,
    burst: false,
    baseUrl: process.env.MONITOR_URL || 'http://localhost:4000',
  }

  for (const arg of args) {
    if (arg.startsWith('--services=')) {
      const rawValue = Number.parseInt(arg.split('=')[1], 10)
      if (Number.isFinite(rawValue)) {
        parsed.services = Math.min(MAX_SERVICES, Math.max(MIN_SERVICES, rawValue))
      }
    }
    if (arg.startsWith('--burst=')) {
      parsed.burst = arg.split('=')[1] === 'true'
    }
    if (arg.startsWith('--url=')) {
      parsed.baseUrl = arg.split('=')[1]
    }
  }

  return parsed
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function pickRandom(items, count) {
  const copy = items.slice()
  const picked = []

  while (copy.length > 0 && picked.length < count) {
    const index = randomInt(0, copy.length - 1)
    picked.push(copy[index])
    copy.splice(index, 1)
  }

  return picked
}

async function postJson(url, body, timeoutMs = 8_000) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)
  const started = Date.now()

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    })

    return {
      ok: response.ok,
      status: response.status,
      latencyMs: Date.now() - started,
    }
  } catch (error) {
    return {
      ok: false,
      status: 'ERR',
      latencyMs: Date.now() - started,
      error: error instanceof Error ? error.message : String(error),
    }
  } finally {
    clearTimeout(timeout)
  }
}

function createService(name, project) {
  return {
    name,
    project,
    pausedUntil: 0,
    heartbeatTimer: null,
    metricsTimer: null,
  }
}

async function main() {
  const { services: serviceCount, burst, baseUrl } = parseArgs()
  const stats = {
    heartbeat: { ok: 0, failed: 0, slow: 0 },
    metrics: { ok: 0, failed: 0, slow: 0 },
  }

  const services = Array.from({ length: serviceCount }, (_, index) => {
    const serviceNumber = index + 1
    return createService(`service-${serviceNumber}`, 'load-test')
  })

  function isPaused(service) {
    return service.pausedUntil > Date.now()
  }

  async function sendHeartbeat(service) {
    const result = await postJson(`${baseUrl}/ingest/heartbeat`, {
      service: service.name,
      project: service.project,
    })

    if (result.ok) stats.heartbeat.ok += 1
    else stats.heartbeat.failed += 1
    if (result.latencyMs > 200) stats.heartbeat.slow += 1
  }

  async function sendMetric(service) {
    const latency = randomInt(50, 800)
    const failureChance = Math.random()
    const status = failureChance < 0.12 ? 500 : failureChance < 0.2 ? 429 : 200
    const endpoint = ['/health', '/orders', '/payments', '/inventory', '/status'][
      randomInt(0, 4)
    ]

    const result = await postJson(`${baseUrl}/ingest/metrics`, {
      service: service.name,
      project: service.project,
      endpoint,
      latency,
      status,
      timestamp: Math.floor(Date.now() / 1000),
    })

    if (result.ok) stats.metrics.ok += 1
    else stats.metrics.failed += 1
    if (result.latencyMs > 200) stats.metrics.slow += 1
  }

  function scheduleHeartbeat(service) {
    const run = async () => {
      if (!isPaused(service)) {
        await sendHeartbeat(service)
      }
      const next = randomInt(HEARTBEAT_MIN_MS, HEARTBEAT_MAX_MS)
      service.heartbeatTimer = setTimeout(run, next)
    }

    const initialDelay = randomInt(200, 2_000)
    service.heartbeatTimer = setTimeout(run, initialDelay)
  }

  function scheduleMetrics(service) {
    const run = async () => {
      if (!isPaused(service)) {
        await sendMetric(service)
      }
      const next = randomInt(METRICS_MIN_MS, METRICS_MAX_MS)
      service.metricsTimer = setTimeout(run, next)
    }

    const initialDelay = randomInt(300, 3_000)
    service.metricsTimer = setTimeout(run, initialDelay)
  }

  let burstTimer = null
  if (burst) {
    burstTimer = setInterval(async () => {
      const active = services.filter((service) => !isPaused(service))
      await Promise.all(active.map((service) => sendHeartbeat(service)))
    }, HEARTBEAT_MIN_MS)
  } else {
    for (const service of services) scheduleHeartbeat(service)
  }

  for (const service of services) scheduleMetrics(service)

  const flapperTimer = setInterval(() => {
    const active = services.filter((service) => !isPaused(service))
    if (active.length === 0) return

    const batchSize = Math.max(1, Math.floor(active.length * (Math.random() * 0.15 + 0.05)))
    const selected = pickRandom(active, batchSize)

    for (const service of selected) {
      const pauseMs = randomInt(PAUSE_MIN_MS, PAUSE_MAX_MS)
      service.pausedUntil = Date.now() + pauseMs
      console.log(`[flap] ${service.name} paused for ${(pauseMs / 1000).toFixed(0)}s`)
      setTimeout(() => {
        if (service.pausedUntil <= Date.now()) {
          console.log(`[flap] ${service.name} resumed`)
        }
      }, pauseMs + 50)
    }
  }, 15_000)

  const reporterTimer = setInterval(() => {
    console.log(
      `[load] hb ok=${stats.heartbeat.ok} fail=${stats.heartbeat.failed} slow=${stats.heartbeat.slow} | ` +
      `metrics ok=${stats.metrics.ok} fail=${stats.metrics.failed} slow=${stats.metrics.slow}`
    )
  }, 10_000)

  console.log(
    `[load] started services=${serviceCount} burst=${burst} target=${baseUrl} (Ctrl+C to stop)`
  )

  process.on('SIGINT', async () => {
    console.log('\n[load] stopping...')
    clearInterval(flapperTimer)
    clearInterval(reporterTimer)
    if (burstTimer) clearInterval(burstTimer)
    for (const service of services) {
      if (service.heartbeatTimer) clearTimeout(service.heartbeatTimer)
      if (service.metricsTimer) clearTimeout(service.metricsTimer)
    }
    await sleep(200)
    process.exit(0)
  })
}

main().catch((error) => {
  console.error('[load] fatal:', error)
  process.exit(1)
})
