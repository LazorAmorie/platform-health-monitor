'use client'

import { useEffect, useState } from 'react'
import { getServices, getMetricsSummary, type Service, type MetricsSummary } from '@/lib/api'
import { EndpointTable } from '@/components/Tables'
import { LoadingSpinner, EmptyState, StatsGrid } from '@/components/ServiceCard'

export default function EndpointPerformancePage() {
  const [services, setServices] = useState<Service[]>([])
  const [selectedService, setSelectedService] = useState<string | null>(null)
  const [summary, setSummary] = useState<MetricsSummary[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const svc = await getServices()
        setServices(svc)
        if (svc.length > 0 && !selectedService) {
          setSelectedService(svc[0].name)
        }
      } finally {
        setLoading(false)
      }
    }

    load()
    const interval = setInterval(load, 5000)
    return () => clearInterval(interval)
  }, [selectedService])

  useEffect(() => {
    async function loadSummary() {
      if (!selectedService) return
      setLoading(true)
      try {
        const data = await getMetricsSummary(selectedService)
        setSummary(data)
      } finally {
        setLoading(false)
      }
    }

    loadSummary()
    const interval = setInterval(loadSummary, 5000)
    return () => clearInterval(interval)
  }, [selectedService])

  if (services.length === 0 && !loading) {
    return <EmptyState message="No services registered yet." />
  }

  // Calculate stats for selected service
  const stats = summary.length > 0 ? [
    {
      label: 'Total Endpoints',
      value: summary.length,
    },
    {
      label: 'Avg Response Time',
      value: `${Math.round(summary.reduce((sum, s) => sum + s.avg_latency, 0) / summary.length)}ms`,
    },
    {
      label: 'Total Requests',
      value: summary.reduce((sum, s) => sum + s.total_requests, 0),
    },
    {
      label: 'Total Errors',
      value: summary.reduce((sum, s) => sum + s.error_count, 0),
    },
  ] : []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Endpoint Performance</h1>
          <p className="text-gray-600 mt-1">Monitor latency and error rates by endpoint</p>
        </div>
      </div>

      {/* Service Selector */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Select Service
        </label>
        <select
          value={selectedService || ''}
          onChange={(e) => setSelectedService(e.target.value)}
          className="w-full rounded border border-gray-300 px-4 py-2 text-gray-900 focus:border-blue-500 focus:outline-none"
        >
          <option value="">-- Choose a service --</option>
          {services.map((svc) => (
            <option key={svc.id} value={svc.name}>
              {svc.name} ({svc.project})
            </option>
          ))}
        </select>
      </div>

      {selectedService && stats.length > 0 && (
        <StatsGrid stats={stats} />
      )}

      {/* Endpoints Table */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Endpoints</h2>
        <EndpointTable summary={summary} isLoading={loading} />
      </div>
    </div>
  )
}
