export default function DashboardLoading() {
  return (
    <div className="min-h-screen">
      {/* Bilah progres di bagian atas sebagai indikator navigasi */}
      <div className="fixed inset-x-0 top-0 z-50 h-1 overflow-hidden bg-brand-100">
        <div className="h-full w-1/3 animate-loading-bar bg-brand-600" />
      </div>

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 animate-pulse rounded-xl bg-slate-200" />
            <div className="ml-2 flex items-center gap-2">
              <div className="h-8 w-24 animate-pulse rounded-lg bg-slate-100" />
              <div className="h-8 w-20 animate-pulse rounded-lg bg-slate-100" />
              <div className="h-8 w-16 animate-pulse rounded-lg bg-slate-100" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden h-4 w-28 animate-pulse rounded bg-slate-100 sm:block" />
            <div className="h-8 w-20 animate-pulse rounded-lg bg-slate-100" />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-8 space-y-2">
          <div className="h-7 w-56 animate-pulse rounded bg-slate-200" />
          <div className="h-4 w-80 max-w-full animate-pulse rounded bg-slate-100" />
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="card space-y-3 p-5">
              <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
              <div className="h-7 w-16 animate-pulse rounded bg-slate-200" />
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="card space-y-3 p-5 lg:col-span-2">
            <div className="h-5 w-32 animate-pulse rounded bg-slate-200" />
            <div className="mt-4 h-16 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-16 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-16 animate-pulse rounded-lg bg-slate-100" />
          </div>
          <div className="card space-y-4 p-5">
            <div className="h-5 w-28 animate-pulse rounded bg-slate-200" />
            <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-10 animate-pulse rounded-lg bg-slate-200" />
          </div>
        </div>

        <p className="sr-only" role="status">
          Memuat halaman…
        </p>
      </main>
    </div>
  );
}
