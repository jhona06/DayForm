"use client";
import { uid } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { completeTask } from "@/lib/domain";
import type { Habit, Routine, Task, Workout } from "@/lib/types";
import { nextOccurrence, todayISO } from "@/lib/dates";

export function useActions() {
  const { data, put, del } = useStore();
  const { toast } = useToast();

  const setTaskDone = (t: Task, done: boolean) => {
    if (done) {
      const { updated, spawned } = completeTask(t);
      put("tasks", updated);
      const next = spawned ? { ...spawned, id: uid() } : undefined;
      if (next) put("tasks", next);
      toast(next ? "Done. Next occurrence scheduled." : "Task completed", "ok", { label: "Undo", run: () => { put("tasks", { ...t }); if (next) del("tasks", next.id); } });
    } else {
      put("tasks", { ...t, status: "todo", completedAt: undefined });
    }
  };

  const setTaskStatus = (t: Task, status: Task["status"]) => {
    if (status === "done") return setTaskDone(t, true);
    put("tasks", { ...t, status, completedAt: undefined });
  };

  const toggleHabit = (h: Habit, date = todayISO()) => {
    const log = data.habitLogs.find((l) => l.habitId === h.id && l.date === date);
    if (log) del("habitLogs", log.id);
    else put("habitLogs", { habitId: h.id, date });
  };

  const completeWorkout = (w: Workout, done = true) => {
    put("workouts", { ...w, status: done ? "done" : "planned", completedAt: done ? new Date().toISOString() : undefined });
    if (done) {
      toast("Workout logged to your history");
      if (w.recurrence && w.recurrence !== "none") {
        put("workouts", { ...w, id: "", status: "planned", completedAt: undefined, date: nextOccurrence(w.date, w.recurrence), demo: false });
      }
    }
  };

  const toggleRoutineStep = (r: Routine, stepId: string, date = todayISO()) => {
    const log = data.routineLogs.find((l) => l.routineId === r.id && l.date === date);
    const ids = new Set(log?.stepIds ?? []);
    if (ids.has(stepId)) ids.delete(stepId); else ids.add(stepId);
    put("routineLogs", { ...(log ?? { routineId: r.id, date }), stepIds: [...ids] });
  };
  const completeRoutine = (r: Routine, date = todayISO()) => {
    const log = data.routineLogs.find((l) => l.routineId === r.id && l.date === date);
    const all = r.steps.every((s) => log?.stepIds.includes(s.id));
    put("routineLogs", { ...(log ?? { routineId: r.id, date }), stepIds: all ? [] : r.steps.map((s) => s.id) });
  };

  return { setTaskDone, setTaskStatus, toggleHabit, completeWorkout, toggleRoutineStep, completeRoutine };
}
