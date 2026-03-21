'use client'

import { Service } from '@/lib/api'

interface ServiceStatusBadgeProps {
  status: 'healthy' | 'unhealthy'
  secondsSinceHeartbeat: number
}

export function ServiceStatusBadge({
  status,
  secondsSinceHeartbeat,
}: ServiceStatusBadgeProps) {
  const isHealthy = status === 'healthy' && secondsSinceHeartbeat < 30

  return (
    <div className="flex items-center gap-2">
      <div
        className={`h-3 w-3 rounded-full ${
          isHealthy ? 'bg-green-500' : 'bg-red-500'
        }`}
      />
      <span className="text-sm font-medium">
        {isHealthy ? 'Healthy' : 'Unhealthy'}
      </span>
    </div>
  )
}

interface ServiceCardProps {
  service: Service
}

export function ServiceCard({ service }: ServiceCardProps) {
  const isHealthy = service.status === 'healthy' && service.seconds_since_heartbeat < 30
  const lastSeen = new Date(service.last_seen).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-semibold text-gray-900">{service.name}</h3>
          <p className="text-sm text-gray-500">{service.project}</p>
        </div>
        <ServiceStatusBadge
          status={service.status}
          secondsSinceHeartbeat={service.seconds_since_heartbeat}
        />
      </div>
      <div className="mt-3 text-sm text-gray-600">
        <p>Last seen: {lastSeen}</p>
      </div>
    </div>
  )
}

interface HealthScoreProps {
  score: number
}

export function HealthScoreBadge({ score }: HealthScoreProps) {
  const color =
    score >= 80
      ? 'bg-green-100 text-green-800'
      : score >= 50
        ? 'bg-yellow-100 text-yellow-800'
        : 'bg-red-100 text-red-800'

  return (
    <div className={`inline-flex items-center rounded-full px-3 py-1 ${color}`}>
      <span className="font-semibold">{score}</span>
      <span className="ml-1 text-sm">/100</span>
    </div>
  )
}

export function LoadingSpinner() {
  return (
    <div className="flex justify-center py-8">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-blue-600" />
    </div>
  )
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 py-12 text-center">
      <p className="text-gray-500">{message}</p>
    </div>
  )
}

interface StatsGridProps {
  stats: Array<{
    label: string
    value: string | number
    icon?: React.ReactNode
  }>
}

export function StatsGrid({ stats }: StatsGridProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat, idx) => (
        <div key={idx} className="rounded-lg border border-gray-200 bg-white p-4">
          <p className="text-sm text-gray-600">{stat.label}</p>
          <div className="mt-2 flex items-end justify-between">
            <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
            {stat.icon && <div className="text-gray-400">{stat.icon}</div>}
          </div>
        </div>
      ))}
    </div>
  )
}
