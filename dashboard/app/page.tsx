'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  getServices,
  getMetricsSummary,
  calculateHealthScore,
  getHealthStatus,
  type Service,
  type MetricsSummary,
} from '@/lib/api'
import { ServiceCard, HealthScoreBadge, StatsGrid, LoadingSpinner, EmptyState } from '@/components/ServiceCard'

export default function ServicesOverviewPage() {
  const [services, setServices] = useState<Service[]>([])
  const [summaryByService, setSummaryByService] = useState<Map<string, MetricsSummary[]>>(new Map())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const svc = await getServices()
        setServices(svc)

        // Load summary for each service
        const summaryMap = new Map<string, MetricsSummary[]>()
        for (const service of svc) {
          const summary = await getMetricsSummary(service.name)
          summaryMap.set(service.name, summary)
        }
        setSummaryByService(summaryMap)
      } finally {
        setLoading(false)
      }
    }

    load()
    // Refresh every 5 seconds
    const interval = setInterval(load, 5000)
    return () => clearInterval(interval)
  }, [])

  if (loading && services.length === 0) {
    return <LoadingSpinner />
  }

  if (services.length === 0) {
    return (
      <div>
        <EmptyState message="No services registered yet. Start your monitoring agent to see services here." />
        <p className="mt-4 text-sm text-gray-600">
          See <Link href="/health" className="text-blue-600 hover:underline">Health Scores</Link> for more details.
        </p>
      </div>
    )
  }

  // Calculate overall stats
  const healthyCount = services.filter(
    s => s.status === 'healthy' && s.seconds_since_heartbeat < 30
  ).length

  const totalEndpoints = Array.from(summaryByService.values()).reduce(
    (sum, summaries) => sum + summaries.length,
    0
  )

  const totalErrors = Array.from(summaryByService.values()).reduce((sum, summaries) => {
    return sum + summaries.reduce((s, summary) => s + summary.error_count, 0)
  }, 0)

  const stats = [
    {
      label: 'Healthy Services',
      value: `${healthyCount}/${services.length}`,
    },
    {
      label: 'Total Endpoints',
      value: totalEndpoints,
    },
    {
      label: 'Total Errors',
      value: totalErrors,
    },
    {
      label: 'Services Monitored',
      value: services.length,
    },
  ]

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <StatsGrid stats={stats} />

      {/* Services Grid */}
      <div>
        <h2 className="mb-4 text-xl font-semibold text-gray-900">Services</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {services.map(service => {
            const summaries = summaryByService.get(service.name) || []
            const avgLatency =
              summaries.length > 0
                ? Math.round(
                    summaries.reduce((sum, s) => sum + s.avg_latency, 0) /
                      summaries.length
                  )
                : 0
            const totalErrors = summaries.reduce((sum, s) => sum + s.error_count, 0)
            const totalRequests = summaries.reduce((sum, s) => sum + s.total_requests, 0)
            const errorRate = totalRequests > 0 ? (totalErrors / totalRequests) * 100 : 0

            const isHealthy = service.status === 'healthy' && service.seconds_since_heartbeat < 30
            const score = calculateHealthScore(avgLatency, errorRate, isHealthy)
            const status = getHealthStatus(score, isHealthy)

            return (
              <div
                key={service.id}
                className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-gray-900">{service.name}</h3>
                    <p className="text-sm text-gray-500">{service.project}</p>
                  </div>
                  <HealthScoreBadge score={score} />
                </div>

                <div className="space-y-2 border-t border-gray-100 pt-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Status:</span>
                    <span
                      className={`font-medium ${
                        isHealthy ? 'text-green-600' : 'text-red-600'
                      }`}
                    >
                      {isHealthy ? 'Healthy' : 'Unhealthy'}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Avg Latency:</span>
                    <span className="text-gray-900">{avgLatency}ms</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Error Rate:</span>
                    <span
                      className={`${errorRate > 0 ? 'text-red-600 font-medium' : 'text-gray-900'}`}
                    >
                      {errorRate.toFixed(2)}%
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Endpoints:</span>
                    <span className="text-gray-900">{summaries.length}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

            Deploy Now
          </a>
          <a
            className="flex h-12 w-full items-center justify-center rounded-full border border-solid border-black/[.08] px-5 transition-colors hover:border-transparent hover:bg-black/[.04] dark:border-white/[.145] dark:hover:bg-[#1a1a1a] md:w-[158px]"
            href="https://nextjs.org/docs?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
            target="_blank"
            rel="noopener noreferrer"
          >
            Documentation
          </a>
        </div>
      </main>
    </div>
  );
}
