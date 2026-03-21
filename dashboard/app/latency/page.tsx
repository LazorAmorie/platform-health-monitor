'use client'

import { useEffect, useState } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { getServices, getMetrics, type Service, type Metric } from '@/lib/api'
import { LoadingSpinner, EmptyState } from '@/components/ServiceCard'

interface LatencyDataPoint {
  time: string
  latency: number
  status: number
}

export default function LatencyTrendsPage() {
  const [services, setServices] = useState<Service[]>([])
  const [selectedService, setSelectedService] = useState<string | null>(null)
  const [metrics, setMetrics] = useState<Metric[]>([])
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
    const interval = setInterval(load, 10000)
    return () => clearInterval(interval)
  }, [selectedService])

  useEffect(() => {
    async function loadMetrics() {
      if (!selectedService) return
      setLoading(true)
      try {
        const data = await getMetrics(selectedService, undefined, 500)
        setMetrics(data)
      } finally {
        setLoading(false)
      }
    }

    loadMetrics()
    const interval = setInterval(loadMetrics, 10000)
    return () => clearInterval(interval)
  }, [selectedService])

  // Prepare chart data
  const chartData = metrics
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
    .map((metric) => ({
      time: new Date(metric.timestamp).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      latency: metric.latency,
      status: metric.status_code,
    }))
    .slice(-100) // Last 100 for performance

  if (services.length === 0 && !loading) {
    return <EmptyState message="No services registered yet." />
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Latency Trends</h1>
        <p className="text-gray-600 mt-1">Monitor response time over time</p>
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

      {/* Latency Chart */}
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Response Time (Last 100 requests)
        </h2>
        {loading && chartData.length === 0 ? (
          <LoadingSpinner />
        ) : chartData.length === 0 ? (
          <EmptyState message="No metrics available yet. Send some requests to see trends." />
        ) : (
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" stroke="#6B7280" />
              <YAxis stroke="#6B7280" label={{ value: 'Latency (ms)', angle: -90, position: 'insideLeft' }} />
              <Tooltip
                contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #E5E7EB' }}
                formatter={(value) => `${value}ms`}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="latency"
                stroke="#3B82F6"
                name="Latency (ms)"
                isAnimationActive={false}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Error Rate Chart */}
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Status Code Distribution
        </h2>
        {chartData.length > 0 ? (
          <div className="grid grid-cols-4 gap-4">
            {(() => {
              const statusCounts = new Map<number, number>()
              chartData.forEach((d) => {
                statusCounts.set(d.status, (statusCounts.get(d.status) || 0) + 1)
              })
              
              const statuses = Array.from(statusCounts.entries())
                .sort(([a], [b]) => a - b)

              return statuses.map(([status, count]) => {
                const isError = status >= 400
                const percentage = ((count / chartData.length) * 100).toFixed(1)
                return (
                  <div
                    key={status}
                    className={`rounded-lg p-4 ${
                      isError
                        ? 'bg-red-50 border border-red-200'
                        : 'bg-green-50 border border-green-200'
                    }`}
                  >
                    <p className={`text-sm font-medium ${
                      isError ? 'text-red-700' : 'text-green-700'
                    }`}>
                      {status}
                    </p>
                    <p className="mt-1 text-2xl font-bold text-gray-900">
                      {count}
                    </p>
                    <p className={`text-xs mt-1 ${
                      isError ? 'text-red-600' : 'text-green-600'
                    }`}>
                      {percentage}%
                    </p>
                  </div>
                )
              })
            })()}
          </div>
        ) : (
          <EmptyState message="No status code data available yet." />
        )}
      </div>
    </div>
  )
}
