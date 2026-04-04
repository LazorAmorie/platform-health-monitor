import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import Link from 'next/link'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

const navigation = [
  { href: '/', label: 'Services' },
  { href: '/endpoints', label: 'Endpoints' },
  { href: '/latency', label: 'Latency' },
  { href: '/health', label: 'Health' },
]

export const metadata: Metadata = {
  title: 'Platform Health Monitor',
  description: 'Local service health dashboard for the platform-health-monitor monorepo',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const monitorServer = process.env.NEXT_PUBLIC_MONITOR_SERVER || 'http://localhost:4000'

  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <div className="min-h-screen px-4 py-6 sm:px-6 lg:px-10">
          <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
            <aside className="rounded-[28px] border border-white/60 bg-[var(--panel)] p-6 shadow-[0_22px_60px_rgba(15,23,42,0.10)] backdrop-blur">
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-teal-700">
                  Platform Health
                </p>
                <div>
                  <h1 className="text-2xl font-semibold text-slate-900">Local monitor</h1>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    Fastify ingestion, PostgreSQL persistence, and a Next.js dashboard running
                    directly on your machine.
                  </p>
                </div>
              </div>

              <nav className="mt-8 space-y-2">
                {navigation.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="block rounded-2xl border border-transparent px-4 py-3 text-sm font-medium text-slate-700 transition hover:border-slate-200 hover:bg-white/70 hover:text-slate-950"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>

              <div className="mt-8 rounded-2xl border border-teal-200/70 bg-[var(--accent-soft)] p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-teal-800">
                  Monitor server
                </p>
                <p className="mt-2 break-all font-mono text-sm text-slate-800">{monitorServer}</p>
              </div>
            </aside>

            <main className="rounded-[32px] border border-white/60 bg-[var(--panel)] shadow-[0_22px_60px_rgba(15,23,42,0.10)] backdrop-blur">
              <header className="border-b border-slate-200/70 px-6 py-6 sm:px-8">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">
                  Dashboard
                </p>
                <h2 className="mt-2 text-3xl font-semibold text-slate-950">Service health overview</h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                  Watch local services register, send heartbeats, and report telemetry with the
                  apps talking directly to the local database and monitor server.
                </p>
              </header>

              <div className="px-6 py-6 sm:px-8">{children}</div>
            </main>
          </div>
        </div>
      </body>
    </html>
  )
}
