"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";
import { uid } from "@/lib/utils";

interface T { id: string; msg: string; kind: "ok" | "err"; action?: { label: string; run: () => void } }
const Ctx = createContext<{ toast: (msg: string, kind?: "ok" | "err", action?: T["action"]) => void }>({ toast: () => {} });
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<T[]>([]);
  const dismiss = (id: string) => setItems((x) => x.filter((i) => i.id !== id));
  const toast = useCallback((msg: string, kind: "ok" | "err" = "ok", action?: T["action"]) => {
    const id = uid();
    setItems((x) => [...x.slice(-3), { id, msg, kind, action }]);
    setTimeout(() => dismiss(id), action ? 6000 : 3200);
  }, []);
  return (
    <Ctx.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-1/2 z-[100] flex w-[min(100%,28rem)] -translate-x-1/2 flex-col items-center gap-2 px-4 lg:bottom-4 lg:w-auto" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className="flex max-w-full items-center gap-3 rounded-lg bg-ink px-4 py-2.5 text-sm text-ivory shadow-lg animate-[rise_.2s_ease-out]">
            {t.kind === "ok" ? <CheckCircle2 size={16} className="text-sage" /> : <AlertCircle size={16} className="text-terracotta" />}
            <span>{t.msg}</span>
            {t.action && (
              <button className="font-semibold text-sand underline-offset-2 hover:underline" onClick={() => { t.action!.run(); dismiss(t.id); }}>
                {t.action.label}
              </button>
            )}
            <button aria-label="Dismiss" onClick={() => dismiss(t.id)} className="opacity-60 hover:opacity-100"><X size={14} /></button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
