import { NavLink } from "react-router-dom";
import { LayoutDashboard, ListChecks, History, BookOpen, GitPullRequest, Settings, Settings2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/auth/AuthContext";

const navItems = [
  { to: "/", label: "Início", icon: LayoutDashboard, end: true },
  { to: "/regras", label: "Regras de Review", icon: ListChecks, end: false },
  { to: "/historico", label: "Histórico", icon: History, end: false },
  { to: "/adrs", label: "ADRs", icon: BookOpen, end: false },
  { to: "/configuracoes", label: "Minhas configurações", icon: Settings2, end: false },
];

export function Sidebar() {
  const { role } = useAuth();
  const items = role === "admin"
    ? [...navItems, { to: "/admin", label: "Administração", icon: Settings, end: false }]
    : navItems;

  return (
    <aside className="flex w-60 flex-shrink-0 flex-col border-r border-gray-800 bg-gray-900">
      {/* Logo */}
      <div className="flex items-center gap-2.5 border-b border-gray-800 px-4 py-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
          <GitPullRequest className="h-4 w-4 text-white" />
        </div>
        <span className="text-base font-semibold tracking-tight text-white">
          DevReview
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1 px-3 py-4">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-gray-800 text-white"
                  : "text-gray-400 hover:bg-gray-800/60 hover:text-white"
              )
            }
          >
            <Icon className="h-4 w-4 flex-shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="border-t border-gray-800 px-4 py-3">
        <p className="text-xs text-gray-600">v0.1.0 — Alura MCP Course</p>
      </div>
    </aside>
  );
}
