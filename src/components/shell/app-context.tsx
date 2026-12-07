"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useProfile, useStore } from "@/lib/store";
import { todayISO } from "@/lib/dates";
import { useToast } from "@/components/ui/toast";

export type CaptureKind = "task" | "note" | "reminder" | "expense" | "habit" | "event";
interface Focus { active: boolean; open: boolean; taskId?: string; mode: "focus" | "break"; remaining: number; total: number; running: boolean; elapsed: number }
interface AppCtx {
  capture: { open: boolean; kind: CaptureKind };
  openCapture: (k?: CaptureKind) => void;
  closeCapture: () => void;
  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;
  focus: Focus;
  startFocus: (taskId?: string) => void;
  toggleFocus: () => void;
  setFocusOpen: (v: boolean) => void;
  endFocus: (save: boolean) => void;
  skipFocusPhase: () => void;
  setFocusTask: (id?: string) => void;
}
const Ctx = createContext<AppCtx | null>(null);
export const useApp = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("AppProvider missing");
  return c;
};

const idle: Focus = { active: false, open: false, mode: "focus", remaining: 0, total: 0, running: false, elapsed: 0 };

export function AppProvider({ children }: { children: ReactNode }) {
  const { profile } = useProfile();
  const { put, data } = useStore();
  const { toast } = useToast();
  const [capture, setCapture] = useState<{ open: boolean; kind: CaptureKind }>({ open: false, kind: "task" });
  const [searchOpen, setSearchOpen] = useState(false);
  const [focus, setFocus] = useState<Focus>(idle);
  const focusRef = useRef(focus);
  focusRef.current = focus;

  const saveSession = useCallback((minutes: number, taskId?: string) => {
    if (minutes < 1) return;
    put("focusSessions", { taskId, minutes, date: todayISO(), endedAt: new Date().toISOString() });
    if (taskId) {
      const t = data.tasks.find((x) => x.id === taskId);
      if (t) put("tasks", { ...t, focusMinutes: (t.focusMinutes ?? 0) + minutes });
    }
  }, [put, data.tasks]);

  const startFocus = useCallback((taskId?: string) => {
    const total = (profile?.focusMinutes ?? 25) * 60;
    setFocus({ active: true, open: true, taskId, mode: "focus", remaining: total, total, running: true, elapsed: 0 });
  }, [profile?.focusMinutes]);

  useEffect(() => {
    if (!focus.running) return;
    const id = setInterval(() => {
      setFocus((f) => (f.remaining <= 1 ? { ...f, remaining: 0, running: false } : { ...f, remaining: f.remaining - 1, elapsed: f.mode === "focus" ? f.elapsed + 1 : f.elapsed }));
    }, 1000);
    return () => clearInterval(id);
  }, [focus.running]);

  useEffect(() => {
    if (focus.active && focus.remaining === 0 && !focus.running) {
      if (focus.mode === "focus") {
        saveSession(Math.round(focus.elapsed / 60), focus.taskId);
        toast("Focus session complete. Time for a short break.");
        const total = (profile?.breakMinutes ?? 5) * 60;
        setFocus((f) => ({ ...f, mode: "break", remaining: total, total, running: true, elapsed: 0 }));
      } else {
        toast("Break over. Ready for another round?");
        const total = (profile?.focusMinutes ?? 25) * 60;
        setFocus((f) => ({ ...f, mode: "focus", remaining: total, total, running: false, elapsed: 0 }));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus.remaining, focus.running]);

  const endFocus = useCallback((save: boolean) => {
    const f = focusRef.current;
    if (save && f.mode === "focus") {
      const m = Math.round(f.elapsed / 60);
      if (m >= 1) { saveSession(m, f.taskId); toast(`Logged ${m} focused minute${m === 1 ? "" : "s"}.`); }
    }
    setFocus(idle);
  }, [saveSession, toast]);

  const skipFocusPhase = useCallback(() => setFocus((f) => ({ ...f, remaining: 0, running: false })), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "k") { e.preventDefault(); setSearchOpen(true); }
      if (mod && e.key.toLowerCase() === "j") { e.preventDefault(); setCapture({ open: true, kind: "task" }); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const value = useMemo<AppCtx>(() => ({
    capture, openCapture: (k = "task") => setCapture({ open: true, kind: k }), closeCapture: () => setCapture((c) => ({ ...c, open: false })),
    searchOpen, setSearchOpen, focus, startFocus, setFocusOpen: (v) => setFocus((f) => ({ ...f, open: v })),
    toggleFocus: () => setFocus((f) => ({ ...f, running: !f.running })), endFocus, skipFocusPhase,
    setFocusTask: (id) => setFocus((f) => ({ ...f, taskId: id })),
  }), [capture, searchOpen, focus, startFocus, endFocus, skipFocusPhase]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
