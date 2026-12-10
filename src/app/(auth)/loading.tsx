export default function AuthLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 via-white to-brand-50 px-4 py-10">
      <div className="fixed inset-x-0 top-0 z-50 h-1 overflow-hidden bg-brand-100">
        <div className="h-full w-1/3 animate-loading-bar bg-brand-600" />
      </div>

      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center">
          <div className="h-12 w-12 animate-pulse rounded-2xl bg-brand-200" />
          <div className="mt-4 h-7 w-40 animate-pulse rounded bg-slate-200" />
          <div className="mt-2 h-4 w-56 animate-pulse rounded bg-slate-100" />
        </div>

        <div className="card space-y-5 p-6 sm:p-8">
          <div className="space-y-2">
            <div className="h-4 w-20 animate-pulse rounded bg-slate-100" />
            <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
            <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
          </div>
          <div className="h-10 animate-pulse rounded-lg bg-slate-200" />
        </div>

        <div className="mx-auto mt-6 h-4 w-48 animate-pulse rounded bg-slate-100" />

        <p className="sr-only" role="status">
          Memuat halaman…
        </p>
      </div>
    </main>
  );
}
