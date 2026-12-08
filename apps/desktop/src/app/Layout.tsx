import { Link, Outlet } from "@tanstack/react-router";
import { useAppInfo } from "../ipc/queries";

const NAV = [
  { to: "/", label: "Inbox" },
  { to: "/accounts", label: "Accounts" },
  { to: "/settings", label: "Settings" },
] as const;

export function Layout() {
  const info = useAppInfo();
  return (
    <div className="flex h-screen bg-neutral-50 text-neutral-900">
      <nav className="w-56 border-r border-neutral-200 p-4">
        <h1 className="mb-6 text-lg font-semibold">Email Analyser</h1>
        <ul className="space-y-1">
          {NAV.map((item) => (
            <li key={item.to}>
              <Link
                to={item.to}
                className="block min-h-11 rounded px-3 py-2 hover:bg-neutral-100"
                activeProps={{ className: "bg-neutral-200" }}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-xs text-neutral-500">
          {info.data ? `v${info.data.app_version} · rules v${info.data.rules_version}` : null}
        </p>
      </nav>
      <main className="flex-1 overflow-auto p-6">
        <Outlet />
      </main>
    </div>
  );
}
