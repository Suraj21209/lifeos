import { Link } from "react-router-dom";
import { Bell, BellOff, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/menu";
import { Button } from "@/components/ui/button";
import { deriveNotifications } from "@/lib/insights/notifications";
import { useSnapshot } from "@/lib/data/use-snapshot";
import { setPrefs, usePrefs } from "@/lib/prefs";

const toneColor = { info: "var(--series-1)", good: "var(--status-good)", warning: "var(--status-warning)", critical: "var(--status-critical)" };

export function NotificationCenter() {
  const { snapshot } = useSnapshot();
  const { dismissedNotifications } = usePrefs();
  const items = deriveNotifications(snapshot).filter((n) => !dismissedNotifications.includes(n.id));
  const dismiss = (id: string) =>
    setPrefs((p) => ({ dismissedNotifications: [...p.dismissedNotifications, id].slice(-200) }));

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Notifications${items.length ? ` (${items.length})` : ""}`} className="relative">
          <Bell />
          {items.length > 0 && (
            <span className="absolute right-2 top-2 size-2 rounded-full bg-primary ring-2 ring-background" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(22rem,calc(100vw-2rem))] p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <p className="text-sm font-semibold">Notifications</p>
          {items.length > 0 && (
            <button className="text-xs text-muted-foreground hover:text-foreground" onClick={() => items.forEach((n) => dismiss(n.id))}>
              Clear all
            </button>
          )}
        </div>
        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
            <BellOff className="size-5 text-muted-foreground" />
            <p className="text-sm font-medium">You're all caught up</p>
            <p className="text-xs text-muted-foreground">Overdue tasks, budgets, habits and upcoming dates show up here.</p>
          </div>
        ) : (
          <ul className="max-h-96 divide-y divide-border overflow-y-auto scrollbar-thin">
            {items.map((n) => (
              <li key={n.id} className="group flex gap-3 px-4 py-3 hover:bg-muted/40">
                <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: toneColor[n.tone] }} />
                <Link to={n.href} className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{n.title}</p>
                  <p className="truncate text-xs text-muted-foreground">{n.body}</p>
                </Link>
                <button aria-label="Dismiss" onClick={() => dismiss(n.id)} className="text-muted-foreground opacity-0 transition-opacity hover:text-foreground group-hover:opacity-100 focus:opacity-100">
                  <X className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="border-t border-border px-4 py-2 text-[11px] text-subtle-foreground">Derived from your data in this browser. Push notifications are not connected.</p>
      </PopoverContent>
    </Popover>
  );
}
