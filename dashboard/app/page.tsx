'use client'

import { useEffect, useState } from 'react'
import type { Service } from '@/lib/api'
import { EmptyState, LoadingSpinner, StatsGrid } from '@/components/ServiceCard'

const SERVICES_URL = `${
  process.env.NEXT_PUBLIC_MONITOR_SERVER || 'http://localhost:4000'
}/services`

function hasSameServiceSnapshot(previous: Service[], next: Service[]) {
  if (previous.length !== next.length) return false

  for (let i = 0; i < previous.length; i += 1) {
    const a = previous[i]
    const b = next[i]
    if (
      a.id !== b.id ||
      a.status !== b.status ||
      a.last_seen !== b.last_seen ||
      a.seconds_since_heartbeat !== b.seconds_since_heartbeat
    ) {
      return false
    }
  }

  return true
}

function isHealthy(service: Service) {
  return service.status === 'healthy' && service.seconds_since_heartbeat < 30
}

function formatLastSeen(lastSeen: string) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(lastSeen))
}

export default function HomePage() {
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true

    async function loadServices() {
      try {
        const response = await fetch(SERVICES_URL, { cache: 'no-store' })

        if (!response.ok) {
          throw new Error(`Failed to load services (${response.status})`)
        }

        const data = (await response.json()) as Service[]

        if (isMounted) {
          setServices((previous) =>
            hasSameServiceSnapshot(previous, data) ? previous : data
          )
          setError(null)
        }
      } catch (loadError) {
        if (isMounted) {
          setError(loadError instanceof Error ? loadError.message : 'Unable to load services')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadServices()
    const interval = setInterval(loadServices, 5000)

    return () => {
      isMounted = false
      clearInterval(interval)
    }
  }, [])

  const healthyServices = services.filter(isHealthy).length
  const unhealthyServices = services.length - healthyServices
  const latestHeartbeat = services.length
    ? services.reduce((latest, service) => {
        return new Date(service.last_seen) > new Date(latest.last_seen) ? service : latest
      }).last_seen
    : null

  const stats = [
    { label: 'Registered services', value: services.length },
    { label: 'Healthy', value: healthyServices },
    { label: 'Needs attention', value: unhealthyServices },
    {
      label: 'Latest heartbeat',
      value: latestHeartbeat ? formatLastSeen(latestHeartbeat) : 'Waiting',
    },
  ]

  return (
    <div className="space-y-6">
      <StatsGrid stats={stats} />

      {error ? (
        <div className="rounded-3xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          Dashboard cannot reach the monitor server at `{SERVICES_URL}`. {error}
        </div>
      ) : null}

      <section className="overflow-hidden rounded-[28px] border border-slate-200/70 bg-[var(--panel-strong)]">
        <div className="flex flex-col gap-2 border-b border-slate-200/70 px-5 py-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="text-xl font-semibold text-slate-950">Observed services</h3>
            <p className="mt-1 text-sm text-slate-600">
              This list refreshes every 5 seconds from the local Fastify monitor server.
            </p>
          </div>
          <p className="text-sm text-slate-500">Source: {SERVICES_URL}</p>
        </div>

        {loading && services.length === 0 ? (
          <LoadingSpinner />
        ) : services.length === 0 ? (
          <div className="p-6">
            <EmptyState message="No services have registered yet. Start the server, launch the example app, and hit an endpoint to see data here." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50/90">
                <tr>
                  <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Name
                  </th>
                  <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Status
                  </th>
                  <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Last seen
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {services.map((service) => {
                  const serviceHealthy = isHealthy(service)

                  return (
                    <tr key={service.id} className="bg-white/70">
                      <td className="px-5 py-4 align-top">
                        <p className="font-semibold text-slate-900">{service.name}</p>
                        <p className="mt-1 text-sm text-slate-500">
                          {service.project || 'Local project'}
                        </p>
                      </td>
                      <td className="px-5 py-4 align-top">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-sm font-medium ${
                            serviceHealthy
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {serviceHealthy ? 'healthy' : 'unhealthy'}
                        </span>
                      </td>
                      <td className="px-5 py-4 align-top text-sm text-slate-600">
                        <p>{formatLastSeen(service.last_seen)}</p>
                        <p className="mt-1 text-xs uppercase tracking-[0.14em] text-slate-400">
                          {service.seconds_since_heartbeat}s since heartbeat
                        </p>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
