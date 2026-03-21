/**
 * API client for Platform Health Monitor
 * Communicates with the Monitor Server API
 */

const API_BASE = process.env.NEXT_PUBLIC_MONITOR_SERVER || 'http://localhost:4000'

export interface Service {
  id: number
  name: string
  project: string
  status: 'healthy' | 'unhealthy'
  last_seen: string
  seconds_since_heartbeat: number
}

export interface Metric {
  id: number
  service: string
  project: string
  endpoint: string
  latency: number // milliseconds
  status_code: number
  timestamp: string
}

export interface MetricsSummary {
  service: string
  endpoint: string
  total_requests: number
  avg_latency: number
  p95_latency: number
  error_count: number
  error_rate_pct: string
}

export interface HealthScore {
  service: string
  project: string
  score: number // 0-100
  status: 'healthy' | 'unhealthy' | 'degraded'
  avgLatency: number
  errorRate: number
  uptime: number // percentage
}

/**
 * Fetch all services with health status
 */
export async function getServices(): Promise<Service[]> {
  try {
    const res = await fetch(`${API_BASE}/services`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } catch (err) {
    console.error('Failed to fetch services:', err)
    return []
  }
}

/**
 * Fetch recent metrics for a service
 */
export async function getMetrics(
  service?: string,
  endpoint?: string,
  limit: number = 200
): Promise<Metric[]> {
  try {
    const params = new URLSearchParams()
    if (service) params.append('service', service)
    if (endpoint) params.append('endpoint', endpoint)
    params.append('limit', limit.toString())

    const res = await fetch(`${API_BASE}/metrics?${params}`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } catch (err) {
    console.error('Failed to fetch metrics:', err)
    return []
  }
}

/**
 * Fetch metric summaries (per-endpoint aggregates)
 */
export async function getMetricsSummary(service?: string): Promise<MetricsSummary[]> {
  try {
    const params = new URLSearchParams()
    if (service) params.append('service', service)

    const res = await fetch(`${API_BASE}/metrics/summary?${params}`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } catch (err) {
    console.error('Failed to fetch metrics summary:', err)
    return []
  }
}

/**
 * Calculate health score for a service
 * Score = (100 - error_rate) * 0.4 + (200 - capped_latency) / 2 * 0.6
 * where capped_latency = min(avg_latency, 200)
 */
export function calculateHealthScore(
  avgLatency: number,
  errorRatePercent: number,
  isHealthy: boolean
): HealthScore['score'] {
  if (!isHealthy) return 0

  // Error rate component (0-40 points)
  const errorScore = Math.max(0, 40 - errorRatePercent * 0.4)

  // Latency component (0-60 points)
  const cappedLatency = Math.min(avgLatency, 200)
  const latencyScore = (200 - cappedLatency) / 200 * 60

  return Math.round(errorScore + latencyScore)
}

/**
 * Calculate health status based on score
 */
export function getHealthStatus(
  score: number,
  isServiceHealthy: boolean
): 'healthy' | 'unhealthy' | 'degraded' {
  if (!isServiceHealthy) return 'unhealthy'
  if (score >= 80) return 'healthy'
  if (score >= 50) return 'degraded'
  return 'unhealthy'
}

/**
 * Format latency for display
 */
export function formatLatency(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`
  return `${(ms / 1000).toFixed(2)}s`
}

/**
 * Format percentage with 2 decimals
 */
export function formatPercent(value: number): string {
  return `${value.toFixed(2)}%`
}

/**
 * Format timestamp to readable format
 */
export function formatTimestamp(ts: string): string {
  const date = new Date(ts)
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

/**
 * Get time since last heartbeat
 */
export function getTimeSinceHeartbeat(seconds: number): string {
  if (seconds < 60) return `${seconds}s ago`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  return `${Math.floor(seconds / 86400)}d ago`
}
