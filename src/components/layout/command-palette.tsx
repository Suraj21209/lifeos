import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Command } from "cmdk";
import * as D from "@radix-ui/react-dialog";
import { ListTodo, Moon, Plus, Repeat, Search, Sun, Target } from "lucide-react";
import { ALL_NAV } from "@/app/nav";
import { useList } from "@/lib/data/hooks";
import { getPrefs, setPrefs } from "@/lib/prefs";
import { openQuickAdd } from "./quick-add";

let setOpenExternal: ((v: boolean) => void) | null = null;
export const openCommandPalette = () => setOpenExternal?.(true);

const itemCls =
  "flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-muted-foreground aria-selected:bg-muted aria-selected:text-foreground [&_svg]:size-4 [&_svg]:shrink-0";
const groupCls =
  "[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-subtle-foreground";

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const tasks = useList("tasks");
  const goals = useList("goals");
  const habits = useList("habits");
  setOpenExternal = setOpen;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const run = (fn: () => void) => {
    setOpen(false);
    fn();
  };
  const dark = document.documentElement.classList.contains("dark");

  return (
    <D.Root open={open} onOpenChange={setOpen}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] data-[state=open]:animate-fade-in" />
        <D.Content className="fixed left-1/2 top-[14vh] z-50 w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl border border-border bg-popover shadow-2xl data-[state=open]:animate-scale-in">
          <D.Title className="sr-only">Search LIFEOS</D.Title>
          <D.Description className="sr-only">Jump to a page, find a record, or run an action.</D.Description>
          <Command label="Search LIFEOS" loop>
            <div className="flex items-center gap-2.5 border-b border-border px-4">
              <Search className="size-4 text-muted-foreground" />
              <Command.Input
                autoFocus
                placeholder="Search pages, tasks, goals, habits…"
                className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-subtle-foreground"
              />
              <kbd className="rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">ESC</kbd>
            </div>
            <Command.List className="max-h-[52vh] overflow-y-auto p-2 scrollbar-thin">
              <Command.Empty className="py-8 text-center text-sm text-muted-foreground">No matches.</Command.Empty>
              <Command.Group heading="Actions" className={groupCls}>
                <Command.Item className={itemCls} onSelect={() => run(() => openQuickAdd("task"))}>
                  <Plus /> New task
                </Command.Item>
                <Command.Item className={itemCls} onSelect={() => run(() => openQuickAdd("habit"))}>
                  <Plus /> New habit
                </Command.Item>
                <Command.Item className={itemCls} onSelect={() => run(() => openQuickAdd("goal"))}>
                  <Plus /> New goal
                </Command.Item>
                <Command.Item
                  className={itemCls}
                  value="toggle theme dark light"
                  onSelect={() => run(() => setPrefs({ theme: getPrefs().theme === "light" ? "dark" : "light" }))}
                >
                  {dark ? <Sun /> : <Moon />} Switch to {dark ? "light" : "dark"} theme
                </Command.Item>
              </Command.Group>
              <Command.Group heading="Go to" className={groupCls}>
                {[...ALL_NAV, { label: "Settings", path: "/settings", icon: Search, keywords: "profile export backup integrations" }].map((n) => (
                  <Command.Item key={n.path} className={itemCls} value={`${n.label} ${n.keywords}`} onSelect={() => run(() => navigate(n.path))}>
                    <n.icon /> {n.label}
                  </Command.Item>
                ))}
              </Command.Group>
              {tasks.length > 0 && (
                <Command.Group heading="Tasks" className={groupCls}>
                  {tasks.slice(0, 50).map((t) => (
                    <Command.Item key={t.id} className={itemCls} value={`task ${t.title} ${t.id}`} onSelect={() => run(() => navigate("/tasks"))}>
                      <ListTodo /> <span className={t.status === "done" ? "line-through opacity-60" : ""}>{t.title}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              {goals.length > 0 && (
                <Command.Group heading="Goals" className={groupCls}>
                  {goals.map((g) => (
                    <Command.Item key={g.id} className={itemCls} value={`goal ${g.title} ${g.id}`} onSelect={() => run(() => navigate("/goals"))}>
                      <Target /> {g.title}
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              {habits.length > 0 && (
                <Command.Group heading="Habits" className={groupCls}>
                  {habits.map((h) => (
                    <Command.Item key={h.id} className={itemCls} value={`habit ${h.name} ${h.id}`} onSelect={() => run(() => navigate("/habits"))}>
                      <Repeat /> {h.name}
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
            </Command.List>
          </Command>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
