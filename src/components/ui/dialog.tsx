import * as React from "react";
import * as D from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

export function DialogContent({
  className,
  children,
  title,
  description,
  side,
  ...props
}: React.ComponentPropsWithoutRef<typeof D.Content> & {
  title: string;
  description?: string;
  side?: "center" | "left" | "right";
}) {
  const s = side ?? "center";
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] data-[state=open]:animate-fade-in" />
      <D.Content
        className={cn(
          "fixed z-50 border border-border bg-popover text-popover-foreground shadow-2xl focus:outline-none",
          s === "center" &&
            "left-1/2 top-[12vh] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 rounded-xl p-6 data-[state=open]:animate-scale-in max-h-[80vh] overflow-y-auto scrollbar-thin",
          s === "left" && "inset-y-0 left-0 w-72 border-y-0 border-l-0 data-[state=open]:animate-fade-in",
          s === "right" && "inset-y-0 right-0 w-[min(28rem,100vw)] border-y-0 border-r-0 p-6 data-[state=open]:animate-fade-in",
          className,
        )}
        {...props}
      >
        <div className={cn(s === "left" && "sr-only", "mb-4 pr-8")}>
          <D.Title className="text-base font-semibold tracking-tight">{title}</D.Title>
          {description ? (
            <D.Description className="mt-1 text-sm text-muted-foreground">{description}</D.Description>
          ) : (
            <D.Description className="sr-only">{title}</D.Description>
          )}
        </div>
        {children}
        <D.Close
          className="absolute right-4 top-4 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label="Close"
        >
          <X className="size-4" />
        </D.Close>
      </D.Content>
    </D.Portal>
  );
}
