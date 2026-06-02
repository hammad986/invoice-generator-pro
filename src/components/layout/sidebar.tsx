import { Link, useRouterState } from "@tanstack/react-router";
import { FileText, Plus, LayoutDashboard, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/invoices", label: "Invoices", icon: FileText },
  { to: "/invoices/new", label: "New Invoice", icon: Plus },
];

export function Sidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <aside className="hidden md:flex w-[220px] shrink-0 flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
      <div className="h-14 flex items-center gap-2 px-5 border-b border-sidebar-border">
        <div className="h-7 w-7 rounded-md bg-primary flex items-center justify-center">
          <LayoutDashboard className="h-4 w-4 text-primary-foreground" />
        </div>
        <span className="text-sm font-semibold tracking-tight">Invoice Pro</span>
      </div>
      <nav className="flex-1 p-3 space-y-1">
        {nav.map((item) => {
          const Icon = item.icon;
          const active =
            item.to === "/invoices"
              ? pathname === "/invoices"
              : pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-foreground"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground",
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t border-sidebar-border">
        <div className="flex items-center gap-2 px-3 py-2 text-xs text-sidebar-foreground/60">
          <Settings className="h-3.5 w-3.5" />
          Aetherion Labs
        </div>
      </div>
    </aside>
  );
}
