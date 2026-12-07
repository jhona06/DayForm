"use client";
import { useEffect, useState } from "react";
import { Archive, Plus, Timer, Trash2, X } from "lucide-react";
import { Button, ConfirmDialog, Dialog, Field, Input, Select, Textarea, IconButton, Checkbox } from "@/components/ui/kit";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { useApp } from "@/components/shell/app-context";
import { completeTask } from "@/lib/domain";
import { uid } from "@/lib/utils";
import type { Priority, Recurrence, Subtask, Task, TaskStatus } from "@/lib/types";

const blank = (over: Partial<Task> = {}): Task => ({ id: "", title: "", description: "", status: "todo", priority: "medium", recurrence: "none", subtasks: [], ...over });

export function TaskDialog({ open, onClose, task, defaults }: { open: boolean; onClose: () => void; task?: Task | null; defaults?: Partial<Task> }) {
  const { data, put, del } = useStore();
  const { toast } = useToast();
  const { startFocus } = useApp();
  const [t, setT] = useState<Task>(blank());
  const [err, setErr] = useState<Record<string, string>>({});
  const [newSub, setNewSub] = useState("");
  const [confirm, setConfirm] = useState(false);
  useEffect(() => { if (open) { setT(task ? { ...task } : blank(defaults)); setErr({}); setNewSub(""); } }, [open, task, defaults]);
  const editing = !!task;
  const set = <K extends keyof Task>(k: K, v: Task[K]) => { setT((x) => ({ ...x, [k]: v })); setErr((e) => ({ ...e, [k]: "" })); };

  const save = () => {
    const e: Record<string, string> = {};
    if (!t.title.trim()) e.title = "A task needs a title.";
    if (t.recurrence !== "none" && !t.due) e.due = "Recurring tasks need a due date to repeat from.";
    setErr(e);
    if (Object.keys(e).length) return;
    const clean = { ...t, title: t.title.trim(), due: t.due || undefined, dueTime: t.due ? t.dueTime || undefined : undefined };
    if (clean.status === "done" && !clean.completedAt) {
      if (!editing || task!.status !== "done") {
        const { updated, spawned } = completeTask({ ...clean, status: "todo" });
        put("tasks", { ...updated, id: clean.id || uid() });
        if (spawned) put("tasks", { ...spawned, id: uid() });
        toast("Task completed"); onClose(); return;
      }
    }
    if (clean.status !== "done") clean.completedAt = undefined;
    put("tasks", clean);
    toast(editing ? "Task updated" : "Task created");
    onClose();
  };
  const addSub = () => {
    if (!newSub.trim()) return;
    set("subtasks", [...t.subtasks, { id: uid(), title: newSub.trim(), done: false }]);
    setNewSub("");
  };
  const upSub = (id: string, p: Partial<Subtask>) => set("subtasks", t.subtasks.map((s) => (s.id === id ? { ...s, ...p } : s)));
  const cats = data.categories.filter((c) => c.scope === "task");

  return (
    <>
      <Dialog open={open} onClose={onClose} wide title={editing ? "Edit task" : "New task"}
        footer={
          <>
            {editing && (
              <div className="mr-auto flex gap-1">
                <IconButton icon={Trash2} label="Delete task" onClick={() => setConfirm(true)} />
                <IconButton icon={Archive} label={task!.archived ? "Restore task" : "Archive task"} onClick={() => { put("tasks", { ...task!, archived: !task!.archived }); toast(task!.archived ? "Task restored" : "Task archived"); onClose(); }} />
                {task!.status !== "done" && <IconButton icon={Timer} label="Start focus session" onClick={() => { onClose(); startFocus(task!.id); }} />}
              </div>
            )}
            <Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save}>{editing ? "Save changes" : "Create task"}</Button>
          </>
        }>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }} noValidate>
          <Field label="Title" error={err.title}>{(id) => <Input id={id} value={t.title} onChange={(e) => set("title", e.target.value)} invalid={!!err.title} maxLength={160} placeholder="What needs to happen?" />}</Field>
          <Field label="Description">{(id) => <Textarea id={id} value={t.description} onChange={(e) => set("description", e.target.value)} rows={3} placeholder="Notes, links, context" />}</Field>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Field label="Project">{(id) => <Select id={id} value={t.projectId ?? ""} onChange={(e) => set("projectId", e.target.value || undefined)}><option value="">None</option>{data.projects.filter((p) => !p.archived || p.id === t.projectId).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>}</Field>
            <Field label="Category">{(id) => <Select id={id} value={t.categoryId ?? ""} onChange={(e) => set("categoryId", e.target.value || undefined)}><option value="">None</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>}</Field>
            <Field label="Linked goal">{(id) => <Select id={id} value={t.goalId ?? ""} onChange={(e) => set("goalId", e.target.value || undefined)}><option value="">None</option>{data.goals.filter((g) => !g.archived).map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}</Select>}</Field>
            <Field label="Priority">{(id) => <Select id={id} value={t.priority} onChange={(e) => set("priority", e.target.value as Priority)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></Select>}</Field>
            <Field label="Status">{(id) => <Select id={id} value={t.status} onChange={(e) => set("status", e.target.value as TaskStatus)}><option value="todo">To do</option><option value="doing">In progress</option><option value="done">Done</option></Select>}</Field>
            <Field label="Repeats">{(id) => <Select id={id} value={t.recurrence} onChange={(e) => set("recurrence", e.target.value as Recurrence)}><option value="none">Does not repeat</option><option value="daily">Daily</option><option value="weekdays">Weekdays</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></Select>}</Field>
            <Field label="Due date" error={err.due}>{(id) => <Input id={id} type="date" value={t.due ?? ""} onChange={(e) => set("due", e.target.value || undefined)} invalid={!!err.due} />}</Field>
            <Field label="Due time">{(id) => <Input id={id} type="time" value={t.dueTime ?? ""} disabled={!t.due} onChange={(e) => set("dueTime", e.target.value || undefined)} />}</Field>
          </div>
          <div>
            <p className="mb-2 text-[13px] font-medium">Subtasks</p>
            <ul className="space-y-1">
              {t.subtasks.map((s) => (
                <li key={s.id} className="group flex items-center gap-2">
                  <Checkbox checked={s.done} onChange={(v) => upSub(s.id, { done: v })} label={`Mark ${s.title} done`} />
                  <input aria-label="Subtask title" value={s.title} onChange={(e) => upSub(s.id, { title: e.target.value })} className={`h-8 flex-1 rounded bg-transparent px-1 text-sm hover:bg-sage-soft focus:bg-paper focus:outline-none ${s.done ? "text-faint line-through" : ""}`} />
                  <IconButton icon={X} label="Remove subtask" size={14} onClick={() => set("subtasks", t.subtasks.filter((x) => x.id !== s.id))} />
                </li>
              ))}
            </ul>
            <div className="mt-2 flex gap-2">
              <Input aria-label="New subtask" value={newSub} onChange={(e) => setNewSub(e.target.value)} placeholder="Add a subtask" onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSub(); } }} />
              <Button variant="secondary" icon={Plus} onClick={addSub}>Add</Button>
            </div>
          </div>
          {editing && (task!.focusMinutes ?? 0) > 0 && <p className="text-xs text-muted">{task!.focusMinutes} minutes of focused work logged.</p>}
        </form>
      </Dialog>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} title="Delete this task?" body="This permanently removes the task and its subtasks. Archive it instead if you may need it later." onConfirm={() => { del("tasks", task!.id); toast("Task deleted"); onClose(); }} />
    </>
  );
}
