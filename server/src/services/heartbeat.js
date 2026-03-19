'use strict'

const pool = require('../db/pool')

const HEARTBEAT_TIMEOUT_SECONDS = parseInt(
  process.env.HEARTBEAT_TIMEOUT_SECONDS || '30',
  10
)

/**
 * Runs every 10 seconds.
 * Any service that hasn't sent a heartbeat within HEARTBEAT_TIMEOUT_SECONDS
 * is marked as 'unhealthy'.
 */
async function checkStaleness () {
  try {
    const { rowCount } = await pool.query(
      `UPDATE services
       SET status = 'unhealthy'
       WHERE status = 'healthy'
         AND last_seen < NOW() - ($1 || ' seconds')::INTERVAL`,
      [HEARTBEAT_TIMEOUT_SECONDS]
    )

    if (rowCount > 0) {
      console.log(`[heartbeat] Marked ${rowCount} service(s) as unhealthy`)
    }
  } catch (err) {
    console.error('[heartbeat] Staleness check failed:', err.message)
  }
}

function startHeartbeatChecker () {
  console.log(
    `[heartbeat] Checker started (timeout = ${HEARTBEAT_TIMEOUT_SECONDS}s, interval = 10s)`
  )
  // Run once immediately, then every 10 s
  checkStaleness()
  setInterval(checkStaleness, 10_000)
}

module.exports = { startHeartbeatChecker }
