"use client";
import { Bell, CalendarDays, CheckSquare, Dumbbell, Flower2, Receipt, Utensils } from "lucide-react";
import { Checkbox } from "@/components/ui/kit";
import { useStore } from "@/lib/store";
import { useActions } from "./hooks";
import type { AgendaItem } from "@/lib/domain";
import { fmtTime } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";

const ICONS = { event: CalendarDays, task: CheckSquare, workout: Dumbbell, routine: Flower2, bill: Receipt, reminder: Bell, meal: Utensils };
export const KIND_LABEL = { event: "Event", task: "Task", workout: "Workout", routine: "Routine", bill: "Bill", reminder: "Reminder", meal: "Meal" };

export function AgendaList({ items, date, onOpenEvent, emptyText = "Nothing scheduled." }: { items: AgendaItem[]; date: string; onOpenEvent?: (id: string, date: string) => void; emptyText?: string }) {
  const { data, put } = useStore();
  const { setTaskDone, completeWorkout, completeRoutine } = useActions();
  const router = useRouter();
  if (!items.length) return <p className="py-6 text-sm text-muted">{emptyText}</p>;

  const toggle = (it: AgendaItem, v: boolean) => {
    if (it.kind === "task") { const t = data.tasks.find((x) => x.id === it.id); if (t) setTaskDone(t, v); }
    if (it.kind === "workout") { const w = data.workouts.find((x) => x.id === it.id); if (w) completeWorkout(w, v); }
    if (it.kind === "routine") { const r = data.routines.find((x) => x.id === it.id); if (r) completeRoutine(r, date); }
    if (it.kind === "reminder") { const r = data.reminders.find((x) => x.id === it.id); if (r) put("reminders", { ...r, done: v }); }
  };
  const open = (it: AgendaItem) => {
    if (it.kind === "event") onOpenEvent ? onOpenEvent(it.id, it.date) : router.push(`/calendar?date=${it.date}`);
    else if (it.kind === "task") router.push(`/work?open=${it.id}`);
    else router.push({ workout: "/fitness", routine: "/self-care", bill: "/money?tab=recurring", reminder: "/", meal: "/groceries?tab=meals", event: "/calendar", task: "/work" }[it.kind]);
  };
  return (
    <ol>
      {items.map((it) => {
        const Icon = ICONS[it.kind];
        const checkable = ["task", "workout", "routine", "reminder"].includes(it.kind);
        return (
          <li key={it.key} className="group flex items-start gap-3 border-b border-line py-2.5 last:border-0">
            <span className="tnum w-[62px] shrink-0 pt-0.5 text-right text-xs text-muted">{it.time ? fmtTime(it.time) : it.allDay ? "All day" : ""}</span>
            <span className="mt-1 h-8 w-[3px] shrink-0 rounded-full" style={{ background: it.color }} />
            <button onClick={() => open(it)} className="min-w-0 flex-1 text-left">
              <span className={cn("block truncate text-sm font-medium", it.done && "text-faint line-through")}>{it.title}</span>
              <span className="flex items-center gap-1.5 text-xs text-muted"><Icon size={11} aria-hidden />{KIND_LABEL[it.kind]}{it.sub ? ` · ${it.sub}` : ""}{it.endTime ? ` · until ${fmtTime(it.endTime)}` : ""}</span>
            </button>
            {checkable && <div className="pt-1"><Checkbox checked={!!it.done} onChange={(v) => toggle(it, v)} label={`Mark ${it.title} ${it.done ? "incomplete" : "complete"}`} /></div>}
          </li>
        );
      })}
    </ol>
  );
}
