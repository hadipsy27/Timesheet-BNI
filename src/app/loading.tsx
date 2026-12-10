export default function RootLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="fixed inset-x-0 top-0 z-50 h-1 overflow-hidden bg-brand-100">
        <div className="h-full w-1/3 animate-loading-bar bg-brand-600" />
      </div>

      <div className="flex flex-col items-center gap-4">
        <div className="flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl bg-brand-600 text-xl font-bold text-white shadow-lg shadow-brand-200">
          T
        </div>
        <p className="text-sm font-medium text-slate-500" role="status">
          Memuat halaman…
        </p>
      </div>
    </main>
  );
}
