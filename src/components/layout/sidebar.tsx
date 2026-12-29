import { NavLink } from "react-router-dom";
import { PanelLeftClose, PanelLeftOpen, Settings } from "lucide-react";
import { NAV, type NavItem } from "@/app/nav";
import { cn } from "@/lib/cn";
import { setPrefs, usePrefs } from "@/lib/prefs";
import { Tooltip } from "@/components/ui/menu";
import { useProfile, useWorkspace } from "@/lib/data/hooks";

function Logo({ collapsed }: { collapsed: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative grid size-7 place-items-center rounded-lg bg-gradient-to-br from-[#9b8cff] to-[#5b3fd9] shadow-[0_0_18px_-4px_rgba(139,124,246,0.7)]">
        <div className="size-2.5 rounded-full border-2 border-white/90" />
      </div>
      {!collapsed && (
        <span className="text-[15px] font-semibold tracking-[-0.02em]">
          LIFE<span className="text-muted-foreground">OS</span>
        </span>
      )}
    </div>
  );
}

function Item({ item, collapsed, onNavigate }: { item: NavItem; collapsed: boolean; onNavigate?: () => void }) {
  const link = (
    <NavLink
      to={item.path}
      end={item.path === "/"}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          "group relative flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium transition-colors",
          collapsed && "justify-center px-0",
          isActive ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && <span className="absolute -left-3 top-1.5 bottom-1.5 w-[3px] rounded-r bg-primary" />}
          <item.icon className={cn("size-4 shrink-0", isActive && "text-primary")} />
          {!collapsed && <span className="truncate">{item.label}</span>}
          {!collapsed && item.status !== "live" && (
            <span className="ml-auto rounded px-1 text-[10px] font-medium uppercase tracking-wide text-subtle-foreground">
              {item.status === "preview" ? "view" : `P${item.phase}`}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
  return collapsed ? <Tooltip content={item.label}>{link}</Tooltip> : link;
}

export function SidebarBody({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const ws = useWorkspace();
  const { data: profile } = useProfile();
  const name = profile?.displayName || (ws === "demo" ? "Demo workspace" : "You");
  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-14 items-center px-4", collapsed && "justify-center px-0")}>
        <Logo collapsed={collapsed} />
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-2 scrollbar-thin" aria-label="Main">
        {NAV.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="mb-1 px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-subtle-foreground">{group.label}</p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <Item key={item.path} item={item} collapsed={collapsed} onNavigate={onNavigate} />
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t border-border p-3">
        <NavLink
          to="/settings"
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-2.5 rounded-md p-1.5 transition-colors hover:bg-muted/60",
              collapsed && "justify-center",
              isActive && "bg-muted",
            )
          }
        >
          <div className="grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-series-1/80 to-series-7/80 text-[11px] font-semibold text-white">
            {(profile?.displayName || "L").slice(0, 1).toUpperCase()}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium">{name}</p>
              <p className="truncate text-[11px] text-muted-foreground">{ws === "demo" ? "Sample data" : "Local · this browser"}</p>
            </div>
          )}
          {!collapsed && <Settings className="size-4 text-muted-foreground" />}
        </NavLink>
      </div>
    </div>
  );
}

export function Sidebar() {
  const { sidebarCollapsed: collapsed } = usePrefs();
  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-screen shrink-0 border-r border-border bg-sidebar transition-[width] duration-200 ease-out lg:block",
        collapsed ? "w-[60px]" : "w-60",
      )}
    >
      <SidebarBody collapsed={collapsed} />
      <button
        onClick={() => setPrefs((p) => ({ sidebarCollapsed: !p.sidebarCollapsed }))}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className="absolute -right-3 top-[18px] grid size-6 place-items-center rounded-full border border-border bg-card text-muted-foreground shadow transition-colors hover:text-foreground"
      >
        {collapsed ? <PanelLeftOpen className="size-3.5" /> : <PanelLeftClose className="size-3.5" />}
      </button>
    </aside>
  );
}
