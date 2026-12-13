import Link from "next/link";
import LogoutButton from "@/components/logout-button";

export default function AppHeader({
  userName,
  active,
}: {
  userName: string;
  active?: "dashboard" | "profile" | "templates" | "how-to-use";
}) {
  const linkClass = (isActive: boolean) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? "bg-brand-50 text-brand-700"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    }`;

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            aria-label="Timesheet App"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-sm font-bold text-white"
          >
            T
          </Link>
          <nav className="ml-2 flex items-center gap-1 overflow-x-auto">
            <Link
              href="/dashboard"
              className={`${linkClass(active === "dashboard")} whitespace-nowrap`}
            >
              Timesheet
            </Link>
            <Link
              href="/dashboard/templates"
              className={`${linkClass(active === "templates")} whitespace-nowrap`}
            >
              Template
            </Link>
            <Link
              href="/dashboard/profile"
              className={`${linkClass(active === "profile")} whitespace-nowrap`}
            >
              Profil
            </Link>
            <Link
              href="/dashboard/how-to-use"
              className={`${linkClass(active === "how-to-use")} whitespace-nowrap`}
            >
              Cara Pakai
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden max-w-[160px] truncate text-sm text-slate-600 sm:block">
            {userName}
          </span>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
