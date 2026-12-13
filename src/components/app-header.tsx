import Link from "next/link";
import LogoutButton from "@/components/logout-button";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Timesheet", key: "dashboard" },
  { href: "/dashboard/templates", label: "Template", key: "templates" },
  { href: "/dashboard/profile", label: "Profile", key: "profile" },
  { href: "/dashboard/how-to-use", label: "Docs", key: "how-to-use" },
] as const;

type NavKey = (typeof NAV_ITEMS)[number]["key"];

export default function AppHeader({
  userName,
  active,
}: {
  userName: string;
  active?: NavKey;
}) {
  // Satu baris di semua ukuran layar: logo, menu (bisa digeser di HP), lalu
  // nama pengguna dan tombol keluar.
  const linkClass = (isActive: boolean) =>
    `shrink-0 whitespace-nowrap rounded-full px-2 py-1.5 text-xs font-medium transition sm:px-3 sm:text-[13px] lg:rounded-lg lg:px-3 lg:py-2 lg:text-sm ${
      isActive
        ? "bg-brand-50 text-brand-700"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    }`;

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 sm:gap-3 sm:px-6 lg:h-16">
        <Link
          href="/dashboard"
          aria-label="Timesheet App"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-sm font-bold text-white"
        >
          T
        </Link>

        <nav
          aria-label="Navigasi utama"
          className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto sm:gap-1 lg:overflow-visible"
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              className={linkClass(active === item.key)}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden max-w-[120px] truncate text-sm text-slate-600 sm:block lg:max-w-[160px]">
            {userName}
          </span>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
