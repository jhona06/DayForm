"use client";
import type { ReactNode } from "react";
import { ToastProvider } from "@/components/ui/toast";
import { StoreProvider } from "@/lib/store";
import { AppProvider } from "./app-context";
import { AppShell } from "./app-shell";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <StoreProvider>
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </StoreProvider>
    </ToastProvider>
  );
}
