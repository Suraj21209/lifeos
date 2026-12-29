import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { router } from "@/app/router";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/menu";
import { applyTheme, getPrefs } from "@/lib/prefs";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    // Local adapter is synchronous-fast; once Supabase is wired, staleTime keeps navigation snappy.
    queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 1 },
  },
});

applyTheme(getPrefs().theme);
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
  if (getPrefs().theme === "system") applyTheme("system");
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={300}>
        <RouterProvider router={router} />
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  </StrictMode>,
);
