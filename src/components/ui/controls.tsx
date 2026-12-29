import * as React from "react";
import * as S from "@radix-ui/react-switch";
import * as C from "@radix-ui/react-checkbox";
import * as Tb from "@radix-ui/react-tabs";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

export function Switch({ className, ...props }: React.ComponentPropsWithoutRef<typeof S.Root>) {
  return (
    <S.Root
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-transparent bg-muted transition-colors data-[state=checked]:bg-primary",
        className,
      )}
      {...props}
    >
      <S.Thumb className="block size-4 translate-x-0.5 rounded-full bg-foreground shadow transition-transform data-[state=checked]:translate-x-[18px] data-[state=checked]:bg-primary-foreground" />
    </S.Root>
  );
}

export function Checkbox({ className, ...props }: React.ComponentPropsWithoutRef<typeof C.Root>) {
  return (
    <C.Root
      className={cn(
        "grid size-[18px] shrink-0 place-items-center rounded-[5px] border border-border-strong transition-colors hover:border-primary data-[state=checked]:border-primary data-[state=checked]:bg-primary",
        className,
      )}
      {...props}
    >
      <C.Indicator className="text-primary-foreground">
        <Check className="size-3" strokeWidth={3} />
      </C.Indicator>
    </C.Root>
  );
}

export const Tabs = Tb.Root;
export function TabsList({ className, ...props }: React.ComponentPropsWithoutRef<typeof Tb.List>) {
  return (
    <Tb.List
      className={cn("inline-flex h-9 items-center gap-0.5 rounded-lg border border-border bg-muted/60 p-0.5", className)}
      {...props}
    />
  );
}
export function TabsTrigger({ className, ...props }: React.ComponentPropsWithoutRef<typeof Tb.Trigger>) {
  return (
    <Tb.Trigger
      className={cn(
        "inline-flex h-full items-center gap-1.5 rounded-md px-3 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm [&_svg]:size-3.5",
        className,
      )}
      {...props}
    />
  );
}
export const TabsContent = Tb.Content;

export function Progress({ value, className, tone = "primary" }: { value: number; className?: string; tone?: "primary" | "series-1" | "series-3" | "series-2" | "series-7" }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(v)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-muted", className)}
    >
      <div
        className="h-full rounded-full transition-[width] duration-500 ease-out"
        style={{ width: `${v}%`, background: tone === "primary" ? "var(--primary)" : `var(--${tone})` }}
      />
    </div>
  );
}
