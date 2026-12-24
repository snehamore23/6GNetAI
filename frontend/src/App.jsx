function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-xl w-full rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              6GNetAI
            </h1>
            <p className="text-sm text-slate-400">
              Intelligent Network Monitoring &amp; AI-Based Prediction Platform
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            Simulated Data
          </span>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-5 space-y-2">
          <p className="text-sm font-medium text-emerald-400">
            Phase 2 Setup Complete
          </p>
          <p className="text-sm text-slate-300 leading-relaxed">
            React, Vite, and Tailwind CSS are configured and running. The full
            dark-themed monitoring dashboard with charts, devices, alerts, and
            AI predictions will be built in the next phases.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap gap-2 text-xs text-slate-400">
          <span className="rounded-md border border-slate-800 bg-slate-950 px-2.5 py-1">
            React
          </span>
          <span className="rounded-md border border-slate-800 bg-slate-950 px-2.5 py-1">
            Vite
          </span>
          <span className="rounded-md border border-slate-800 bg-slate-950 px-2.5 py-1">
            Tailwind CSS
          </span>
        </div>
      </div>
    </div>
  )
}

export default App
