'use client'
import { useEffect, useState } from 'react'
import { Activity, CheckCircle, AlertCircle } from 'lucide-react'

export default function ServiceGrid() {
  const [services, setServices] = useState([])

  useEffect(() => {
    const fetchServices = () => {
      fetch('http://localhost:4000/services')
        .then(res => res.json())
        .then(data => setServices(data))
        .catch(err => console.error("Dashboard fetch error:", err))
    }

    fetchServices()
    const interval = setInterval(fetchServices, 5000) // Poll every 5s
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
      {services.map(s => (
        <div key={s.id} className="p-4 bg-white border rounded-xl shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start mb-2">
            <h3 className="font-bold text-slate-800">{s.name}</h3>
            {s.status === 'healthy' 
              ? <CheckCircle className="text-emerald-500 w-5 h-5" /> 
              : <AlertCircle className="text-rose-500 w-5 h-5 animate-pulse" />
            }
          </div>
          <p className="text-xs text-slate-500 uppercase tracking-wider">{s.project}</p>
          <div className="mt-4 flex items-center gap-2 text-sm text-slate-600">
            <Activity className="w-4 h-4 text-slate-400" />
            <span>Last seen: {s.seconds_since_heartbeat}s ago</span>
          </div>
        </div>
      ))}
    </div>
  )
}