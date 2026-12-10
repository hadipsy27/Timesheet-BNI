export default function TimesheetEditorLoading() {
  return (
    <div className="min-h-screen">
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

      <main className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="space-y-2">
            <div className="h-4 w-36 animate-pulse rounded bg-slate-100" />
            <div className="h-7 w-64 animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-48 animate-pulse rounded bg-slate-100" />
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="h-10 w-28 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-10 w-24 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-10 w-32 animate-pulse rounded-lg bg-slate-200" />
            <div className="h-10 w-32 animate-pulse rounded-lg bg-slate-100" />
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="h-12 animate-pulse bg-slate-100" />
          <div className="divide-y divide-slate-100">
            {Array.from({ length: 10 }).map((_, index) => (
              <div key={index} className="flex gap-4 px-4 py-3">
                <div className="h-4 w-10 animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-16 animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-16 animate-pulse rounded bg-slate-100" />
                <div className="h-4 flex-1 animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>
        </div>

        <p className="sr-only" role="status">
          Memuat timesheet…
        </p>
      </main>
    </div>
  );
}
