'use client'

import { MetricsSummary, formatLatency, formatPercent } from '@/lib/api'

interface EndpointTableProps {
  summary: MetricsSummary[]
  isLoading?: boolean
}

export function EndpointTable({ summary, isLoading }: EndpointTableProps) {
  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-blue-600" />
      </div>
    )
  }

  if (!summary || summary.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 py-12 text-center">
        <p className="text-gray-500">No endpoints recorded yet</p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-200 bg-gray-50">
            <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
              Endpoint
            </th>
            <th className="px-6 py-3 text-right text-sm font-semibold text-gray-900">
              Requests
            </th>
            <th className="px-6 py-3 text-right text-sm font-semibold text-gray-900">
              Avg Latency
            </th>
            <th className="px-6 py-3 text-right text-sm font-semibold text-gray-900">
              p95 Latency
            </th>
            <th className="px-6 py-3 text-right text-sm font-semibold text-gray-900">
              Errors
            </th>
            <th className="px-6 py-3 text-right text-sm font-semibold text-gray-900">
              Error Rate
            </th>
          </tr>
        </thead>
        <tbody>
          {summary.map((row, idx) => (
            <tr
              key={idx}
              className="border-b border-gray-200 hover:bg-gray-50"
            >
              <td className="px-6 py-4">
                <code className="rounded bg-gray-100 px-2 py-1 text-sm font-mono text-gray-900">
                  {row.endpoint}
                </code>
              </td>
              <td className="px-6 py-4 text-right text-sm text-gray-700">
                {row.total_requests}
              </td>
              <td className="px-6 py-4 text-right text-sm text-gray-700">
                {formatLatency(row.avg_latency)}
              </td>
              <td className="px-6 py-4 text-right text-sm text-gray-700">
                {formatLatency(row.p95_latency)}
              </td>
              <td className="px-6 py-4 text-right text-sm">
                <span
                  className={
                    row.error_count > 0
                      ? 'font-medium text-red-600'
                      : 'text-gray-700'
                  }
                >
                  {row.error_count}
                </span>
              </td>
              <td className="px-6 py-4 text-right text-sm">
                <span
                  className={
                    parseFloat(row.error_rate_pct) > 0
                      ? 'font-medium text-red-600'
                      : 'text-gray-700'
                  }
                >
                  {formatPercent(parseFloat(row.error_rate_pct))}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

interface RecentMetric {
  endpoint: string
  latency: number
  status_code: number
  timestamp: string
}

interface MetricsTableProps {
  metrics: RecentMetric[]
  isLoading?: boolean
}

export function MetricsTable({ metrics, isLoading }: MetricsTableProps) {
  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-blue-600" />
      </div>
    )
  }

  if (!metrics || metrics.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 py-12 text-center">
        <p className="text-gray-500">No metrics recorded yet</p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-200 bg-gray-50">
            <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
              Endpoint
            </th>
            <th className="px-6 py-3 text-right text-sm font-semibold text-gray-900">
              Latency
            </th>
            <th className="px-6 py-3 text-right text-sm font-semibold text-gray-900">
              Status
            </th>
            <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
              Timestamp
            </th>
          </tr>
        </thead>
        <tbody>
          {metrics.map((metric, idx) => {
            const isError = metric.status_code >= 400
            const timestamp = new Date(metric.timestamp).toLocaleString('en-US', {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })

            return (
              <tr
                key={idx}
                className="border-b border-gray-200 hover:bg-gray-50"
              >
                <td className="px-6 py-4">
                  <code className="rounded bg-gray-100 px-2 py-1 text-sm font-mono text-gray-900">
                    {metric.endpoint}
                  </code>
                </td>
                <td className="px-6 py-4 text-right text-sm text-gray-700">
                  {formatLatency(metric.latency)}
                </td>
                <td className="px-6 py-4 text-right text-sm">
                  <span
                    className={`font-medium ${
                      isError ? 'text-red-600' : 'text-green-600'
                    }`}
                  >
                    {metric.status_code}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-600">
                  {timestamp}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
