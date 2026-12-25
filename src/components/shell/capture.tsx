"use client";
import { useEffect, useState, type FormEvent } from "react";
import { Bell, CalendarPlus, CheckSquare, NotebookPen, Receipt, Target } from "lucide-react";
import { Button, Dialog, Field, Input, Select, Textarea, Segmented } from "@/components/ui/kit";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { useApp, type CaptureKind } from "./app-context";
import { minToTime, nowTime, timeToMin, todayISO } from "@/lib/dates";
import { PALETTE } from "@/lib/utils";
import type { Habit, Priority } from "@/lib/types";

type Errors = Record<string, string>;

export function CaptureDialog() {
  const { capture, closeCapture } = useApp();
  const { data, put } = useStore();
  const { toast } = useToast();
  const [kind, setKind] = useState<CaptureKind>("task");
  const [f, setF] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Errors>({});
  const set = (k: string, v: string) => { setF((x) => ({ ...x, [k]: v })); setErrors((e) => ({ ...e, [k]: "" })); };

  useEffect(() => {
    if (capture.open) {
      setKind(capture.kind);
      setF({ date: todayISO(), time: "", start: minToTime(Math.ceil((timeToMin(nowTime()) + 1) / 30) * 30), priority: "medium", etype: "expense", freq: "daily", project: "", due: "" });
      setErrors({});
    }
  }, [capture.open, capture.kind]);

  const expenseCats = data.categories.filter((c) => c.scope === (f.etype === "income" ? "income" : "expense"));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const err: Errors = {};
    const title = (f.title ?? "").trim();
    if (kind !== "expense" && !title) err.title = kind === "note" ? "Give the note a title or first line." : "Please enter a title.";
    if (kind === "expense") {
      const n = Number(f.amount);
      if (!f.amount || !(n > 0)) err.amount = "Enter an amount greater than zero.";
    }
    if (kind === "event" && f.start && f.end && f.end <= f.start) err.end = "End time must be after the start.";
    if (kind === "reminder" && !f.date) err.date = "Pick a date.";
    setErrors(err);
    if (Object.keys(err).length) return;

    switch (kind) {
      case "task":
        put("tasks", { title, description: "", status: "todo", priority: f.priority as Priority, recurrence: "none", subtasks: [], due: f.due || undefined, projectId: f.project || undefined });
        toast("Task added"); break;
      case "note":
        put("notes", { title, body: f.body ? `<p>${f.body.replace(/</g, "&lt;").replace(/\n/g, "</p><p>")}</p>` : "", folder: "", tags: [], pinned: false, kind: "note", updatedAt: new Date().toISOString() });
        toast("Note saved to your notebook"); break;
      case "reminder":
        put("reminders", { title, date: f.date, time: f.time || undefined, done: false });
        toast("Reminder set"); break;
      case "expense":
        put("transactions", { type: f.etype as "income" | "expense", amount: Math.round(Number(f.amount) * 100) / 100, categoryId: f.cat || expenseCats[0]?.id, date: f.date, note: (f.note ?? "").trim() });
        toast(f.etype === "income" ? "Income recorded" : "Expense recorded"); break;
      case "habit":
        put("habits", { name: title, frequency: f.freq as Habit["frequency"], targetPerWeek: f.freq === "daily" ? 7 : 3, days: [], color: PALETTE[data.habits.length % PALETTE.length] });
        toast("Habit created"); break;
      case "event":
        put("events", { title, date: f.date, startTime: f.start || "09:00", endTime: f.end || minToTime(timeToMin(f.start || "09:00") + 60), allDay: false, recurrence: "none", reminder: 15, color: PALETTE[0] });
        toast("Event added to your calendar"); break;
    }
    closeCapture();
  };

  const KINDS = [
    { value: "task" as const, label: "Task", icon: CheckSquare }, { value: "note" as const, label: "Note", icon: NotebookPen },
    { value: "reminder" as const, label: "Reminder", icon: Bell }, { value: "expense" as const, label: "Money", icon: Receipt },
    { value: "habit" as const, label: "Habit", icon: Target }, { value: "event" as const, label: "Event", icon: CalendarPlus },
  ];
  const titleLabel = { task: "What needs doing?", note: "Title", reminder: "Remind me to…", expense: "", habit: "Habit name", event: "Event title" }[kind];

  return (
    <Dialog open={capture.open} onClose={closeCapture} title="Quick capture" description="Save it now, organise it later."
      footer={<><Button variant="secondary" onClick={closeCapture}>Cancel</Button><Button type="submit" form="capture-form">Save</Button></>}>
      <div className="mb-4 -mx-1 overflow-x-auto px-1">
        <Segmented label="Capture type" value={kind} onChange={(k) => { setKind(k); setErrors({}); }} options={KINDS} />
      </div>
      <form id="capture-form" onSubmit={submit} className="space-y-4" noValidate>
        {kind !== "expense" && (
          <Field label={titleLabel} error={errors.title}>{(id) => <Input id={id} value={f.title ?? ""} onChange={(e) => set("title", e.target.value)} invalid={!!errors.title} maxLength={140} autoFocus />}</Field>
        )}
        {kind === "task" && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Due date">{(id) => <Input id={id} type="date" value={f.due ?? ""} onChange={(e) => set("due", e.target.value)} />}</Field>
            <Field label="Priority">{(id) => <Select id={id} value={f.priority} onChange={(e) => set("priority", e.target.value)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></Select>}</Field>
            <Field label="Project" className="col-span-2">{(id) => <Select id={id} value={f.project} onChange={(e) => set("project", e.target.value)}><option value="">No project</option>{data.projects.filter((p) => !p.archived).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>}</Field>
          </div>
        )}
        {kind === "note" && <Field label="Details (optional)">{(id) => <Textarea id={id} value={f.body ?? ""} onChange={(e) => set("body", e.target.value)} rows={4} />}</Field>}
        {kind === "reminder" && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date" error={errors.date}>{(id) => <Input id={id} type="date" value={f.date ?? ""} onChange={(e) => set("date", e.target.value)} />}</Field>
            <Field label="Time (optional)">{(id) => <Input id={id} type="time" value={f.time ?? ""} onChange={(e) => set("time", e.target.value)} />}</Field>
          </div>
        )}
        {kind === "expense" && (
          <>
            <Segmented label="Type" value={(f.etype ?? "expense") as "expense" | "income"} onChange={(v) => { set("etype", v); set("cat", ""); }} options={[{ value: "expense", label: "Expense" }, { value: "income", label: "Income" }]} />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Amount" error={errors.amount}>{(id) => <Input id={id} type="number" step="0.01" min="0" inputMode="decimal" value={f.amount ?? ""} onChange={(e) => set("amount", e.target.value)} invalid={!!errors.amount} autoFocus placeholder="0.00" />}</Field>
              <Field label="Date">{(id) => <Input id={id} type="date" value={f.date ?? ""} onChange={(e) => set("date", e.target.value)} />}</Field>
              <Field label="Category">{(id) => <Select id={id} value={f.cat || expenseCats[0]?.id || ""} onChange={(e) => set("cat", e.target.value)}>{expenseCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>}</Field>
              <Field label="Note">{(id) => <Input id={id} value={f.note ?? ""} onChange={(e) => set("note", e.target.value)} maxLength={100} />}</Field>
            </div>
          </>
        )}
        {kind === "habit" && (
          <Field label="How often?">{(id) => <Select id={id} value={f.freq} onChange={(e) => set("freq", e.target.value)}><option value="daily">Every day</option><option value="weekly">Three times a week</option></Select>}</Field>
        )}
        {kind === "event" && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Field label="Date" className="col-span-2 sm:col-span-1">{(id) => <Input id={id} type="date" value={f.date ?? ""} onChange={(e) => set("date", e.target.value)} />}</Field>
            <Field label="Starts">{(id) => <Input id={id} type="time" value={f.start ?? ""} onChange={(e) => set("start", e.target.value)} />}</Field>
            <Field label="Ends" error={errors.end}>{(id) => <Input id={id} type="time" value={f.end ?? ""} onChange={(e) => set("end", e.target.value)} invalid={!!errors.end} />}</Field>
          </div>
        )}
      </form>
      <p className="mt-4 hidden text-xs text-muted sm:block">Shortcut: <kbd className="rounded border border-line px-1">Ctrl</kbd> + <kbd className="rounded border border-line px-1">J</kbd> opens this from anywhere.</p>
    </Dialog>
  );
}
