"use client";
import { Minimize2, Pause, Play, SkipForward, Square } from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import { useApp } from "./app-context";
import { useStore } from "@/lib/store";
import { Button, IconButton } from "@/components/ui/kit";
import { Ring } from "@/components/charts/charts";

export function FocusMode() {
  const { focus, setFocusTask, toggleFocus, endFocus, setFocusOpen, skipFocusPhase } = useApp();
  const { data, put } = useStore();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!focus.open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setFocusOpen(false);
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [focus.open, setFocusOpen]);
  if (!focus.open || !mounted) return null;
  const task = data.tasks.find((t) => t.id === focus.taskId);
  const mm = String(Math.floor(focus.remaining / 60)).padStart(2, "0");
  const ss = String(focus.remaining % 60).padStart(2, "0");
  const pctDone = focus.total ? ((focus.total - focus.remaining) / focus.total) * 100 : 0;
  const open = data.tasks.filter((t) => t.status !== "done" && !t.archived);
  return createPortal(
    <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-forest-deep px-6 text-ivory animate-[fade_.2s_ease-out]" role="dialog" aria-modal="true" aria-label="Focus mode">
      <div className="absolute right-4 top-4"><IconButton icon={Minimize2} label="Minimise focus mode" onClick={() => setFocusOpen(false)} className="text-sage hover:bg-white/10 hover:text-white" size={20} /></div>
      <p className="eyebrow !text-sand">{focus.mode === "focus" ? "Focus session" : "Break"}</p>
      <div className="relative mt-6">
        <div className="sm:hidden"><Ring value={pctDone} size={220} stroke={6} color="var(--color-sand)" label="" /></div>
        <div className="hidden sm:block"><Ring value={pctDone} size={280} stroke={6} color="var(--color-sand)" label="" /></div>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="tnum font-display text-5xl font-extrabold tracking-tight sm:text-7xl" aria-live="off">{mm}:{ss}</span>
          <span className="mt-1 text-sm text-sage">{focus.running ? "In progress" : "Paused"}</span>
        </div>
      </div>
      <div className="mt-8 w-full max-w-sm text-center">
        {focus.mode === "focus" && (
          <>
            <label htmlFor="focus-task" className="text-xs text-sage">Working on</label>
            <select id="focus-task" value={focus.taskId ?? ""} onChange={(e) => setFocusTask(e.target.value || undefined)} className="mt-1 block w-full rounded-md border border-white/20 bg-transparent px-3 py-2 text-center font-serif text-xl text-ivory focus:outline-none">
              <option value="" className="text-ink">Open focus (no task)</option>
              {open.map((t) => <option key={t.id} value={t.id} className="text-ink">{t.title}</option>)}
            </select>
            {task && (
              <button className="mt-2 text-xs font-medium text-sand underline underline-offset-2" onClick={() => { put("tasks", { ...task, status: "done", completedAt: new Date().toISOString() }); endFocus(true); }}>Mark task done and finish</button>
            )}
          </>
        )}
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button variant="accent" icon={focus.running ? Pause : Play} onClick={toggleFocus}>{focus.running ? "Pause" : "Resume"}</Button>
        <Button variant="ghost" className="!text-ivory hover:!bg-white/10" icon={SkipForward} onClick={skipFocusPhase}>{focus.mode === "focus" ? "Finish early" : "Skip break"}</Button>
        <Button variant="ghost" className="!text-ivory hover:!bg-white/10" icon={Square} onClick={() => endFocus(true)}>End</Button>
      </div>
      <p className="mt-10 text-xs text-sage/80">Press Esc to minimise. The timer keeps running while you move around.</p>
    </div>,
    document.body,
  );
}
