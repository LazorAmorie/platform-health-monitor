'use strict'

/**
 * node-health-agent
 *
 * Lightweight Express middleware that instruments any Node.js/Express
 * application and ships telemetry to the Platform Health Monitor server.
 *
 * Usage:
 *   const monitor = require('node-health-agent')
 *
 *   monitor.init({
 *     service: 'wallet-service',
 *     project: 'masterkey',
 *     server:  'http://localhost:4000'
 *   })
 *
 *   app.use(monitor.track)
 */

let _config = null
let _heartbeatTimer = null

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Fire-and-forget POST to the monitor server.
 * Never throws — telemetry must never crash the host app.
 */
function post (path, body) {
  if (!_config) return

  const url = `${_config.server}${path}`
  const payload = JSON.stringify(body)

  // Use built-in fetch (Node 18+). Fall back to http module for older versions.
  if (typeof fetch !== 'undefined') {
    fetch(url, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    payload,
    }).catch(() => { /* swallow — telemetry must never crash the app */ })
    return
  }

  // Fallback: node http module
  try {
    const parsed  = new URL(url)
    const http    = parsed.protocol === 'https:' ? require('https') : require('http')
    const options = {
      hostname: parsed.hostname,
      port:     parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
      path:     parsed.pathname,
      method:   'POST',
      headers:  {
        'Content-Type':   'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
    }

    const req = http.request(options)
    req.on('error', () => { /* swallow */ })
    req.write(payload)
    req.end()
  } catch (_) {
    // swallow all errors
  }
}

// ─── Heartbeat ───────────────────────────────────────────────────────────────

function sendHeartbeat () {
  if (!_config) return
  post('/ingest/heartbeat', {
    service: _config.service,
    project: _config.project,
  })
}

function startHeartbeat (intervalMs) {
  if (_heartbeatTimer) clearInterval(_heartbeatTimer)
  sendHeartbeat() // send immediately on init
  _heartbeatTimer = setInterval(sendHeartbeat, intervalMs)
  // Don't block process exit
  if (_heartbeatTimer.unref) _heartbeatTimer.unref()
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Initialize the agent.
 *
 * @param {object} options
 * @param {string} options.service              Service name (e.g. "wallet-service")
 * @param {string} [options.project]            Project/team name  (e.g. "masterkey")
 * @param {string} [options.server]             Monitor server URL (default: http://localhost:4000)
 * @param {number} [options.heartbeatInterval]  ms between heartbeats (default: 5000)
 */
function init (options = {}) {
  if (!options.service) {
    throw new Error('[node-health-agent] options.service is required')
  }

  _config = {
    service:           options.service,
    project:           options.project  || '',
    server:            (options.server  || 'http://localhost:4000').replace(/\/$/, ''),
    heartbeatInterval: options.heartbeatInterval || 5_000,
  }

  startHeartbeat(_config.heartbeatInterval)

  console.log(
    `[node-health-agent] Initialized — service="${_config.service}" server="${_config.server}"`
  )
}

/**
 * Express middleware.
 * Records latency, captures endpoint and status code, then ships
 * telemetry asynchronously after the response is sent.
 */
function track (req, res, next) {
  if (!_config) return next()

  const startedAt = Date.now()

  res.on('finish', () => {
    const latency  = Date.now() - startedAt
    // Normalize dynamic path segments for grouping ( /users/123 → /users/:id )
    const endpoint = req.route ? req.route.path : req.path

    post('/ingest/metrics', {
      service:   _config.service,
      project:   _config.project,
      endpoint,
      latency,
      status:    res.statusCode,
      timestamp: Math.floor(Date.now() / 1000),
    })
  })

  next()
}

/**
 * Stop the heartbeat timer (useful in tests).
 */
function stop () {
  if (_heartbeatTimer) {
    clearInterval(_heartbeatTimer)
    _heartbeatTimer = null
  }
  _config = null
}

module.exports = { init, track, stop }
