import { useSyncExternalStore } from "react";
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from "lucide-react";
import { cn } from "@/lib/cn";

type Tone = "info" | "good" | "warning" | "critical";
interface Toast {
  id: number;
  title: string;
  body?: string;
  tone: Tone;
}

let toasts: Toast[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function toast(t: { title: string; body?: string; tone?: Tone }) {
  const id = ++seq;
  toasts = [...toasts, { id, title: t.title, body: t.body, tone: t.tone ?? "good" }].slice(-4);
  emit();
  setTimeout(() => dismiss(id), 4200);
}
function dismiss(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

const icons = { info: Info, good: CheckCircle2, warning: AlertTriangle, critical: XCircle };
const colors = { info: "var(--series-1)", good: "var(--status-good)", warning: "var(--status-warning)", critical: "var(--status-critical)" };

export function Toaster() {
  const list = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => toasts,
  );
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-80 flex-col gap-2 max-sm:left-4 max-sm:w-auto">
      {list.map((t) => {
        const Icon = icons[t.tone];
        return (
          <div
            key={t.id}
            className={cn("pointer-events-auto flex items-start gap-3 rounded-lg border border-border bg-popover p-3 shadow-xl animate-slide-up")}
          >
            <Icon className="mt-0.5 size-4 shrink-0" style={{ color: colors[t.tone] }} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{t.title}</p>
              {t.body && <p className="mt-0.5 text-xs text-muted-foreground">{t.body}</p>}
            </div>
            <button aria-label="Dismiss" onClick={() => dismiss(t.id)} className="text-muted-foreground hover:text-foreground">
              <X className="size-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
