import { useState } from "react";
import { useLocation } from "react-router-dom";
import { ListTodo, Menu as MenuIcon, Monitor, Moon, Plus, Repeat, Search, Sun, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { navFor } from "@/app/nav";
import { setPrefs, usePrefs, type Theme } from "@/lib/prefs";
import { SidebarBody } from "./sidebar";
import { NotificationCenter } from "./notification-center";
import { openCommandPalette } from "./command-palette";
import { openQuickAdd } from "./quick-add";

const themeIcon: Record<Theme, typeof Sun> = { dark: Moon, light: Sun, system: Monitor };

export function Topbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme } = usePrefs();
  const { pathname } = useLocation();
  const title = pathname === "/settings" ? "Settings" : (navFor(pathname)?.label ?? "");
  const ThemeIcon = themeIcon[theme];
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-background/80 px-4 backdrop-blur-xl md:px-6">
      <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation" onClick={() => setMobileOpen(true)}>
          <MenuIcon />
        </Button>
        <DialogContent side="left" title="Navigation" className="bg-sidebar">
          <SidebarBody collapsed={false} onNavigate={() => setMobileOpen(false)} />
        </DialogContent>
      </Dialog>
      <p className="truncate text-sm font-medium text-muted-foreground lg:hidden">{title}</p>

      <button
        onClick={openCommandPalette}
        className="ml-auto flex h-9 items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 text-sm text-subtle-foreground transition-colors hover:border-border-strong hover:text-muted-foreground md:w-72 lg:ml-0"
        aria-label="Search"
      >
        <Search className="size-4" />
        <span className="hidden md:inline">Search or jump to…</span>
        <kbd className="ml-auto hidden rounded border border-border px-1.5 text-[10px] md:inline">{isMac ? "⌘" : "Ctrl"} K</kbd>
      </button>

      <div className="flex items-center gap-1 lg:ml-auto">
        <Menu>
          <MenuTrigger asChild>
            <Button size="sm" className="gap-1.5" aria-label="Quick add">
              <Plus /> <span className="hidden sm:inline">New</span>
            </Button>
          </MenuTrigger>
          <MenuContent align="end">
            <MenuLabel>Quick add</MenuLabel>
            <MenuItem onSelect={() => openQuickAdd("task")}>
              <ListTodo /> Task
            </MenuItem>
            <MenuItem onSelect={() => openQuickAdd("habit")}>
              <Repeat /> Habit
            </MenuItem>
            <MenuItem onSelect={() => openQuickAdd("goal")}>
              <Target /> Goal
            </MenuItem>
          </MenuContent>
        </Menu>
        <NotificationCenter />
        <Menu>
          <MenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Theme">
              <ThemeIcon />
            </Button>
          </MenuTrigger>
          <MenuContent align="end" className="min-w-36">
            <MenuLabel>Theme</MenuLabel>
            <MenuItem onSelect={() => setPrefs({ theme: "dark" })}>
              <Moon /> Dark
            </MenuItem>
            <MenuItem onSelect={() => setPrefs({ theme: "light" })}>
              <Sun /> Light
            </MenuItem>
            <MenuSeparator />
            <MenuItem onSelect={() => setPrefs({ theme: "system" })}>
              <Monitor /> System
            </MenuItem>
          </MenuContent>
        </Menu>
      </div>
    </header>
  );
}
