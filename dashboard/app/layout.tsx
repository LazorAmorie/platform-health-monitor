import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Platform Health Monitor",
  description: "Observability dashboard for service health and endpoint performance",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-gray-50`}
      >
        <div className="flex h-screen overflow-hidden">
          {/* Sidebar */}
          <nav className="w-64 border-r border-gray-200 bg-white shadow-sm">
            <div className="flex h-16 items-center border-b border-gray-200 px-6">
              <h1 className="text-xl font-bold text-gray-900">
                Platform Health
              </h1>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-4">
              <ul className="space-y-2">
                <li>
                  <Link
                    href="/"
                    className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                  >
                    <span>📊</span> Services Overview
                  </Link>
                </li>
                <li>
                  <Link
                    href="/endpoints"
                    className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                  >
                    <span>⚡</span> Endpoint Performance
                  </Link>
                </li>
                <li>
                  <Link
                    href="/latency"
                    className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                  >
                    <span>📈</span> Latency Trends
                  </Link>
                </li>
                <li>
                  <Link
                    href="/health"
                    className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                  >
                    <span>❤️</span> Health Scores
                  </Link>
                </li>
              </ul>
            </div>
            <div className="border-t border-gray-200 p-4">
              <p className="text-xs text-gray-500">
                Monitor Server: {process.env.NEXT_PUBLIC_MONITOR_SERVER || 'http://localhost:4000'}
              </p>
            </div>
          </nav>

          {/* Main Content */}
          <main className="flex-1 overflow-auto">
            <header className="border-b border-gray-200 bg-white px-8 py-4 shadow-sm">
              <h2 className="text-2xl font-bold text-gray-900">
                Platform Health Monitor
              </h2>
              <p className="text-sm text-gray-600 mt-1">
                Real-time observability for your services
              </p>
            </header>
            <div className="p-8">
              {children}
            </div>
          </main>
        </div>
      </body>
    </html>
  );
}
