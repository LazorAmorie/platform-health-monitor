'use client'

import { useEffect, useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import {
  getServices,
  getMetricsSummary,
  calculateHealthScore,
  getHealthStatus,
  type Service,
  type MetricsSummary,
} from '@/lib/api'
import { HealthScoreBadge, LoadingSpinner, EmptyState, StatsGrid } from '@/components/ServiceCard'

interface HealthData {
  service: string
  score: number
  status: 'healthy' | 'unhealthy' | 'degraded'
  avgLatency: number
  errorRate: number
  uptime: number
}

export default function HealthScoresPage() {
  const [services, setServices] = useState<Service[]>([])
  const [healthData, setHealthData] = useState<HealthData[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const svc = await getServices()
        setServices(svc)

        // Calculate health score for each service
        const health: HealthData[] = []
        for (const service of svc) {
          const summary = await getMetricsSummary(service.name)

          const avgLatency =
            summary.length > 0
              ? Math.round(
                  summary.reduce((sum, s) => sum + s.avg_latency, 0) /
                    summary.length
                )
              : 0
          const totalErrors = summary.reduce((sum, s) => sum + s.error_count, 0)
          const totalRequests = summary.reduce((sum, s) => sum + s.total_requests, 0)
          const errorRate = totalRequests > 0 ? (totalErrors / totalRequests) * 100 : 0

          const isHealthy = service.status === 'healthy' && service.seconds_since_heartbeat < 30
          const score = calculateHealthScore(avgLatency, errorRate, isHealthy)
          const status = getHealthStatus(score, isHealthy)

          health.push({
            service: service.name,
            score,
            status,
            avgLatency,
            errorRate,
            uptime: isHealthy ? 100 : 0,
          })
        }

        setHealthData(health)
      } finally {
        setLoading(false)
      }
    }

    load()
    const interval = setInterval(load, 5000)
    return () => clearInterval(interval)
  }, [])

  if (loading && healthData.length === 0) {
    return <LoadingSpinner />
  }

  if (healthData.length === 0) {
    return <EmptyState message="No services registered yet." />
  }

  // Overall stats
  const avgScore = Math.round(
    healthData.reduce((sum, h) => sum + h.score, 0) / healthData.length
  )
  const healthyCount = healthData.filter(h => h.status === 'healthy').length
  const degradedCount = healthData.filter(h => h.status === 'degraded').length
  const unhealthyCount = healthData.filter(h => h.status === 'unhealthy').length

  const stats = [
    {
      label: 'Overall Health Score',
      value: avgScore,
    },
    {
      label: 'Healthy Services',
      value: healthyCount,
    },
    {
      label: 'Degraded Services',
      value: degradedCount,
    },
    {
      label: 'Unhealthy Services',
      value: unhealthyCount,
    },
  ]

  // Prepare chart data
  const chartData = healthData.map(h => ({
    name: h.service.substring(0, 20),
    score: h.score,
  }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Health Scores</h1>
        <p className="text-gray-600 mt-1">Service health calculated from latency, error rate, and uptime</p>
      </div>

      {/* Overall Stats */}
      <StatsGrid stats={stats} />

      {/* Health Score Chart */}
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Health Scores by Service</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" stroke="#6B7280" />
            <YAxis stroke="#6B7280" domain={[0, 100]} label={{ value: 'Score', angle: -90, position: 'insideLeft' }} />
            <Tooltip
              contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #E5E7EB' }}
              formatter={(value) => `${value}/100`}
            />
            <Bar dataKey="score" fill="#3B82F6" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Detailed Service Health */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Service Details</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {healthData.map((health) => (
            <div
              key={health.service}
              className="rounded-lg border border-gray-200 bg-white p-6"
            >
              <div className="flex items-start justify-between mb-4">
                <h3 className="font-semibold text-gray-900">{health.service}</h3>
                <HealthScoreBadge score={health.score} />
              </div>

              <div className="space-y-3 border-t border-gray-100 pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Status</span>
                  <span
                    className={`text-sm font-medium px-2 py-1 rounded ${
                      health.status === 'healthy'
                        ? 'bg-green-100 text-green-800'
                        : health.status === 'degraded'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {health.status}
                  </span>
                </div>

                <div>
                  <p className="text-xs text-gray-500 mb-1">Latency</p>
                  <p className="text-sm font-medium text-gray-900">{health.avgLatency}ms</p>
                </div>

                <div>
                  <p className="text-xs text-gray-500 mb-1">Error Rate</p>
                  <p className={`text-sm font-medium ${
                    health.errorRate > 0 ? 'text-red-600' : 'text-gray-900'
                  }`}>
                    {health.errorRate.toFixed(2)}%
                  </p>
                </div>

                <div className="pt-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-gray-500">Health Score Breakdown</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full ${
                        health.score >= 80
                          ? 'bg-green-500'
                          : health.score >= 50
                            ? 'bg-yellow-500'
                            : 'bg-red-500'
                      }`}
                      style={{ width: `${health.score}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-600 mt-2 text-right">{health.score}%</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Health Score Calculation Info */}
      <div className="rounded-lg border border-blue-200 bg-blue-50 p-6">
        <h3 className="font-semibold text-blue-900">Health Score Calculation</h3>
        <div className="mt-3 space-y-2 text-sm text-blue-800">
          <p>
            The health score (0-100) is calculated using:
          </p>
          <ul className="list-inside list-disc space-y-1 ml-2">
            <li><strong>Error Rate Component (40%)</strong>: Score decreases with higher error rates</li>
            <li><strong>Latency Component (60%)</strong>: Score based on average response time (capped at 200ms)</li>
          </ul>
          <p className="mt-3">
            <strong>Status Levels:</strong> Healthy (80+) • Degraded (50-79) • Unhealthy (&lt;50 or offline)
          </p>
        </div>
      </div>
    </div>
  )
}
