"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Award, Flame, Flag, Pencil, Plus, Target, Trash2, X, CheckCircle2, Archive } from "lucide-react";
import { useProfile, useStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { Badge, Button, Checkbox, ColorPicker, ConfirmDialog, DayPicker, Dialog, Empty, Field, IconButton, Input, PageHeader, Select, Tabs, Textarea } from "@/components/ui/kit";
import { Heat, Ring } from "@/components/charts/charts";
import { useActions } from "@/modules/shared/hooks";
import { addDays, fmtShort, todayISO, weekDays } from "@/lib/dates";
import { AREAS, goalProgress, habitScheduledOn, habitStats } from "@/lib/domain";
import { cn, PALETTE, plural, uid } from "@/lib/utils";
import type { Goal, Habit, LifeArea } from "@/lib/types";

export function HabitsModule() {
  const params = useSearchParams();
  const router = useRouter();
  const tab = (params.get("tab") ?? "habits") as "habits" | "goals" | "achievements";
  const { data } = useStore();
  return (<>
    <PageHeader eyebrow="Habits & goals" title="Become consistent" subtitle="Small repeated actions, pointed at the outcomes you care about." />
    <Tabs value={tab} onChange={(t) => router.replace(`/habits?tab=${t}`)} options={[{ value: "habits", label: "Habits", count: data.habits.filter((h) => !h.archived).length }, { value: "goals", label: "Goals", count: data.goals.filter((g) => !g.archived && !g.completedAt).length }, { value: "achievements", label: "Achievements" }]} />
    <div className="mt-6">{tab === "habits" ? <Habits /> : tab === "goals" ? <Goals /> : <Achievements />}</div>
  </>);
}

function Habits() {
  const { data, del } = useStore();
  const { profile } = useProfile();
  const { toggleHabit } = useActions();
  const [dlg, setDlg] = useState<Habit | "new" | null>(null);
  const today = todayISO();
  const list = data.habits.filter((h) => !h.archived);
  const days = weekDays(today, profile.weekStartsOn);
  const L = ["S", "M", "T", "W", "T", "F", "S"];
  return (<>
    <div className="mb-4 flex justify-end"><Button icon={Plus} onClick={() => setDlg("new")}>New habit</Button></div>
    {list.length === 0 ? <Empty icon={Flame} title="No habits yet" body="Create a daily or weekly habit. Check it off each day to build a streak and a completion calendar." action={<Button icon={Plus} onClick={() => setDlg("new")}>New habit</Button>} /> : (
      <div className="grid gap-x-10 xl:grid-cols-2">{list.map((h) => {
        const s = habitStats(h, data.habitLogs, today, profile.weekStartsOn);
        const hist = Array.from({ length: 84 }, (_, i) => addDays(today, i - 83)).map((d) => ({ date: d, on: s.logs.has(d), muted: h.frequency === "daily" && !habitScheduledOn(h, d) }));
        const goal = data.goals.find((g) => g.id === h.goalId);
        return (
          <article key={h.id} className="border-b border-line py-5">
            <div className="flex items-start gap-3">
              <Checkbox checked={s.doneToday} onChange={() => toggleHabit(h)} label={`Mark ${h.name} ${s.doneToday ? "not done" : "done"} today`} color={h.color} />
              <div className="min-w-0 flex-1"><h3 className="font-semibold leading-tight">{h.name}</h3><p className="text-xs text-muted">{h.frequency === "weekly" ? `${h.targetPerWeek}× per week` : h.days.length ? h.days.map((d) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d]).join(", ") : "Every day"}{goal ? ` · ${goal.title}` : ""}</p></div>
              <IconButton icon={Pencil} label={`Edit ${h.name}`} size={14} onClick={() => setDlg(h)} />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-1.5" role="group" aria-label="This week">{days.map((d) => { const on = s.logs.has(d); const sched = habitScheduledOn(h, d); return (
              <button key={d} disabled={d > today} onClick={() => toggleHabit(h, d)} aria-label={`${d} ${on ? "done" : "not done"}`} aria-pressed={on} title={d}
                className={cn("flex h-9 w-9 flex-col items-center justify-center rounded-full border text-[10px] font-semibold transition-colors disabled:opacity-40 sm:h-8 sm:w-8", on ? "border-transparent text-white" : sched ? "border-line-strong bg-paper text-muted hover:border-forest" : "border-dashed border-line text-faint", d === today && !on && "ring-2 ring-forest/30")} style={on ? { background: h.color } : undefined}>{L[new Date(d + "T00:00").getDay()]}</button>); })}
              <span className="tnum ml-auto text-xs text-muted">{s.weekDone}/{s.weekTarget} this week</span></div>
            <div className="mt-4 grid grid-cols-3 gap-3 text-sm"><div><p className="eyebrow">Streak</p><p className="tnum flex items-center gap-1 font-display text-xl font-bold">{s.streak}<Flame size={15} className={s.streak ? "text-terracotta-deep" : "text-faint"} /></p><p className="text-xs text-muted">{h.frequency === "weekly" ? "weeks" : "days"}</p></div><div><p className="eyebrow">Best</p><p className="tnum font-display text-xl font-bold">{s.best}</p><p className="text-xs text-muted">{h.frequency === "weekly" ? "weeks" : "days"}</p></div><div><p className="eyebrow">30 days</p><p className="tnum font-display text-xl font-bold">{s.rate30}%</p><p className="text-xs text-muted">{s.total} total</p></div></div>
            <div className="mt-4 overflow-x-auto"><p className="eyebrow mb-1.5">Last 12 weeks</p><Heat days={hist} color={h.color} /></div>
          </article>);
      })}</div>)}
    <HabitDialog target={dlg} onClose={() => setDlg(null)} onDelete={(h) => { del("habitLogs", data.habitLogs.filter((l) => l.habitId === h.id).map((l) => l.id)); del("habits", h.id); }} />
  </>);
}

function HabitDialog({ target, onClose, onDelete }: { target: Habit | "new" | null; onClose: () => void; onDelete: (h: Habit) => void }) {
  const { data, put } = useStore();
  const { profile } = useProfile();
  const { toast } = useToast();
  const blank = (): Habit => ({ id: "", name: "", frequency: "daily", targetPerWeek: 3, days: [], color: PALETTE[data.habits.length % PALETTE.length] });
  const [h, setH] = useState<Habit>(blank());
  const [err, setErr] = useState("");
  const [confirm, setConfirm] = useState(false);
  useEffect(() => { if (target) { setH(target === "new" ? blank() : { ...target }); setErr(""); } // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  const editing = target && target !== "new";
  const save = () => { if (!h.name.trim()) return setErr("Name your habit."); if (h.frequency === "weekly" && !(h.targetPerWeek >= 1 && h.targetPerWeek <= 7)) return setErr("Weekly target must be between 1 and 7."); put("habits", { ...h, name: h.name.trim(), goalId: h.goalId || undefined }); toast("Habit saved"); onClose(); };
  return (<>
    <Dialog open={!!target} onClose={onClose} title={editing ? "Edit habit" : "New habit"} footer={<>{editing && <div className="mr-auto flex"><IconButton icon={Trash2} label="Delete habit" onClick={() => setConfirm(true)} /><IconButton icon={Archive} label="Archive habit" onClick={() => { put("habits", { ...h, archived: true }); toast("Habit archived"); onClose(); }} /></div>}<Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save}>Save habit</Button></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label="Habit" error={err}>{(id) => <Input id={id} value={h.name} onChange={(e) => { setH({ ...h, name: e.target.value }); setErr(""); }} invalid={!!err} placeholder="e.g. Read 20 pages" />}</Field>
        <Field label="Schedule">{(id) => <Select id={id} value={h.frequency} onChange={(e) => setH({ ...h, frequency: e.target.value as Habit["frequency"] })}><option value="daily">Daily (on chosen days)</option><option value="weekly">Weekly (times per week)</option></Select>}</Field>
        {h.frequency === "daily" ? <Field label="Days" hint="Leave all unselected for every day.">{() => <DayPicker value={h.days} onChange={(d) => setH({ ...h, days: d })} weekStartsOn={profile.weekStartsOn} />}</Field> : <Field label="Times per week">{(id) => <Input id={id} type="number" min="1" max="7" value={h.targetPerWeek} onChange={(e) => setH({ ...h, targetPerWeek: Number(e.target.value) })} />}</Field>}
        <Field label="Supports goal">{(id) => <Select id={id} value={h.goalId ?? ""} onChange={(e) => setH({ ...h, goalId: e.target.value || undefined })}><option value="">None</option>{data.goals.filter((g) => !g.archived).map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}</Select>}</Field>
        <Field label="Colour">{() => <ColorPicker value={h.color} onChange={(c) => setH({ ...h, color: c })} colors={PALETTE} />}</Field>
      </form>
    </Dialog>
    <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} title="Delete this habit?" body="The habit and its entire history are permanently removed. Archive it to keep the history." onConfirm={() => { onDelete(h); toast("Habit deleted"); onClose(); }} />
  </>);
}

function Goals() {
  const { data, put, del } = useStore();
  const { toast } = useToast();
  const [dlg, setDlg] = useState<Goal | "new" | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [newTask, setNewTask] = useState<Record<string, string>>({});
  const list = data.goals.filter((g) => !g.archived && !!g.completedAt === showDone);
  const today = todayISO();
  return (<>
    <div className="mb-4 flex justify-between"><Button variant="ghost" size="sm" onClick={() => setShowDone(!showDone)}>{showDone ? "Show active goals" : "Show completed"}</Button><Button icon={Plus} onClick={() => setDlg("new")}>New goal</Button></div>
    {list.length === 0 ? <Empty icon={Flag} title={showDone ? "No completed goals yet" : "No active goals"} body="Define an outcome, break it into milestones and link tasks and habits to it." action={!showDone && <Button icon={Plus} onClick={() => setDlg("new")}>New goal</Button>} /> : (
      <div className="grid gap-x-10 xl:grid-cols-2">{list.map((g) => {
        const p = goalProgress(g, data.tasks);
        const area = AREAS.find((a) => a.key === g.area)!;
        const habits = data.habits.filter((h) => h.goalId === g.id && !h.archived);
        return (
          <article key={g.id} className="border-b border-line py-5">
            <div className="flex items-start gap-4"><Ring value={p.pct} size={58} stroke={6} color={area.color} />
              <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><h3 className="font-semibold">{g.title}</h3></div><p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-muted"><Badge>{area.label}</Badge>{g.targetDate && <span className={g.targetDate < today && !g.completedAt ? "font-semibold text-terracotta-deep" : ""}>Target {fmtShort(g.targetDate)}</span>}<span className="tnum">{p.done}/{p.items} steps</span></p>{g.description && <p className="mt-1 text-sm text-muted">{g.description}</p>}</div>
              <IconButton icon={Pencil} label={`Edit ${g.title}`} size={14} onClick={() => setDlg(g)} /></div>
            {g.milestones.length > 0 && <ul className="mt-3">{g.milestones.map((m) => <li key={m.id} className="flex items-center gap-3 py-1"><Checkbox checked={m.done} onChange={(v) => put("goals", { ...g, milestones: g.milestones.map((x) => (x.id === m.id ? { ...x, done: v, completedAt: v ? new Date().toISOString() : undefined } : x)) })} label={m.title} /><span className={cn("text-sm", m.done && "text-faint line-through")}>{m.title}</span>{m.completedAt && <span className="ml-auto text-xs text-faint">{fmtShort(m.completedAt.slice(0, 10))}</span>}</li>)}</ul>}
            <div className="mt-3"><p className="eyebrow mb-1">Actions</p>
              {p.linked.map((t) => <div key={t.id} className="flex items-center gap-3 py-1 text-sm"><CheckCircle2 size={15} className={t.status === "done" ? "text-forest" : "text-line-strong"} /><span className={t.status === "done" ? "text-faint line-through" : ""}>{t.title}</span>{t.due && <span className="ml-auto text-xs text-muted">{fmtShort(t.due)}</span>}</div>)}
              {habits.map((h) => <div key={h.id} className="flex items-center gap-3 py-1 text-sm"><Flame size={15} className="text-terracotta-deep" /><span>{h.name}</span><span className="ml-auto text-xs text-muted">habit</span></div>)}
              <form className="mt-1.5 flex gap-2" onSubmit={(e) => { e.preventDefault(); const t = (newTask[g.id] ?? "").trim(); if (!t) return; put("tasks", { title: t, description: "", status: "todo", priority: "medium", recurrence: "none", subtasks: [], goalId: g.id }); setNewTask({ ...newTask, [g.id]: "" }); toast("Task added to goal"); }}>
                <Input aria-label={`Add task to ${g.title}`} placeholder="Break it down: add a task" value={newTask[g.id] ?? ""} onChange={(e) => setNewTask({ ...newTask, [g.id]: e.target.value })} /><Button type="submit" variant="secondary" size="sm" icon={Plus}>Add</Button></form></div>
            <div className="mt-3 flex gap-2">{!g.completedAt ? <Button size="sm" variant="secondary" icon={Award} onClick={() => { put("goals", { ...g, completedAt: new Date().toISOString() }); toast("Goal achieved. Well done."); }}>Mark achieved</Button> : <Button size="sm" variant="secondary" onClick={() => put("goals", { ...g, completedAt: undefined })}>Reopen</Button>}</div>
          </article>);
      })}</div>)}
    <GoalDialog target={dlg} onClose={() => setDlg(null)} onDelete={(g) => { data.tasks.filter((t) => t.goalId === g.id).forEach((t) => put("tasks", { ...t, goalId: undefined })); data.habits.filter((h) => h.goalId === g.id).forEach((h) => put("habits", { ...h, goalId: undefined })); del("goals", g.id); }} />
  </>);
}

function GoalDialog({ target, onClose, onDelete }: { target: Goal | "new" | null; onClose: () => void; onDelete: (g: Goal) => void }) {
  const { put } = useStore();
  const { toast } = useToast();
  const blank = (): Goal => ({ id: "", title: "", description: "", area: "growth", milestones: [] });
  const [g, setG] = useState<Goal>(blank());
  const [err, setErr] = useState("");
  const [ms, setMs] = useState("");
  const [confirm, setConfirm] = useState(false);
  useEffect(() => { if (target) { setG(target === "new" ? blank() : { ...target, milestones: target.milestones.map((m) => ({ ...m })) }); setErr(""); setMs(""); } }, [target]);
  const editing = target && target !== "new";
  const save = () => { if (!g.title.trim()) return setErr("Describe the goal."); put("goals", { ...g, title: g.title.trim(), targetDate: g.targetDate || undefined }); toast("Goal saved"); onClose(); };
  const addMs = () => { if (ms.trim()) { setG({ ...g, milestones: [...g.milestones, { id: uid(), title: ms.trim(), done: false }] }); setMs(""); } };
  return (<>
    <Dialog open={!!target} onClose={onClose} wide title={editing ? "Edit goal" : "New goal"} footer={<>{editing && <IconButton icon={Trash2} label="Delete goal" className="mr-auto" onClick={() => setConfirm(true)} />}<Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save}>Save goal</Button></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label="Goal" error={err}>{(id) => <Input id={id} value={g.title} onChange={(e) => { setG({ ...g, title: e.target.value }); setErr(""); }} invalid={!!err} placeholder="What do you want to achieve?" />}</Field>
        <Field label="Why it matters">{(id) => <Textarea id={id} rows={2} value={g.description} onChange={(e) => setG({ ...g, description: e.target.value })} />}</Field>
        <div className="grid grid-cols-2 gap-3"><Field label="Life area">{(id) => <Select id={id} value={g.area} onChange={(e) => setG({ ...g, area: e.target.value as LifeArea })}>{AREAS.map((a) => <option key={a.key} value={a.key}>{a.label}</option>)}</Select>}</Field><Field label="Target date">{(id) => <Input id={id} type="date" value={g.targetDate ?? ""} onChange={(e) => setG({ ...g, targetDate: e.target.value })} />}</Field></div>
        <div><p className="mb-2 text-[13px] font-medium">Milestones</p>{g.milestones.map((m) => <div key={m.id} className="mb-1 flex items-center gap-2"><Input aria-label="Milestone" value={m.title} onChange={(e) => setG({ ...g, milestones: g.milestones.map((x) => (x.id === m.id ? { ...x, title: e.target.value } : x)) })} /><IconButton icon={X} label="Remove milestone" onClick={() => setG({ ...g, milestones: g.milestones.filter((x) => x.id !== m.id) })} /></div>)}
          <div className="flex gap-2"><Input aria-label="New milestone" placeholder="Add a milestone" value={ms} onChange={(e) => setMs(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addMs(); } }} /><Button variant="secondary" icon={Plus} onClick={addMs}>Add</Button></div></div>
      </form>
    </Dialog>
    <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} title="Delete this goal?" body="Linked tasks and habits are kept but unlinked." onConfirm={() => { onDelete(g); toast("Goal deleted"); onClose(); }} />
  </>);
}

function Achievements() {
  const { data } = useStore();
  const { profile } = useProfile();
  const today = todayISO();
  const items: { key: string; title: string; detail: string; date?: string; icon: typeof Award }[] = [];
  data.goals.forEach((g) => {
    if (g.completedAt) items.push({ key: g.id, title: `Goal achieved: ${g.title}`, detail: "Long-term goal completed", date: g.completedAt.slice(0, 10), icon: Flag });
    g.milestones.filter((m) => m.completedAt).forEach((m) => items.push({ key: m.id, title: `Milestone: ${m.title}`, detail: g.title, date: m.completedAt!.slice(0, 10), icon: Target }));
  });
  data.habits.forEach((h) => { const s = habitStats(h, data.habitLogs, today, profile.weekStartsOn); [7, 14, 30, 60, 100].filter((n) => s.best >= n).slice(-1).forEach((n) => items.push({ key: `${h.id}-${n}`, title: `${n}-${h.frequency === "weekly" ? "week" : "day"} streak: ${h.name}`, detail: `Best run so far: ${s.best}`, icon: Flame })); });
  const doneTasks = data.tasks.filter((t) => t.status === "done").length;
  [10, 25, 50, 100, 250].filter((n) => doneTasks >= n).slice(-1).forEach((n) => items.push({ key: `t${n}`, title: `${n} tasks completed`, detail: `${doneTasks} done in total`, icon: CheckCircle2 }));
  const wk = data.workouts.filter((w) => w.status === "done").length;
  [5, 10, 25, 50, 100].filter((n) => wk >= n).slice(-1).forEach((n) => items.push({ key: `w${n}`, title: `${n} workouts logged`, detail: `${wk} sessions in total`, icon: Award }));
  const focus = data.focusSessions.reduce((a, s) => a + s.minutes, 0);
  [60, 300, 1000].filter((n) => focus >= n).slice(-1).forEach((n) => items.push({ key: `f${n}`, title: `${Math.round(n / 60)}+ hours of deep focus`, detail: `${focus} minutes across ${plural(data.focusSessions.length, "session")}`, icon: Award }));
  items.sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  if (items.length === 0) return <Empty icon={Award} title="Your achievements will collect here" body="Finish goal milestones, hold streaks, complete tasks and log workouts. Every milestone is recorded automatically." />;
  return <ul className="max-w-2xl">{items.map((a) => <li key={a.key} className="flex items-center gap-4 border-b border-line py-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sand/70 text-sand-deep"><a.icon size={16} /></span><div className="flex-1"><p className="text-sm font-semibold">{a.title}</p><p className="text-xs text-muted">{a.detail}</p></div>{a.date && <span className="tnum text-xs text-muted">{fmtShort(a.date)}</span>}</li>)}</ul>;
}
