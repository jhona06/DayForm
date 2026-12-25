"use client";
import { useEffect, useState } from "react";
import { Check, Dumbbell, Pencil, Plus, Target, Trash2, X } from "lucide-react";
import { useProfile, useStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { Badge, Button, ConfirmDialog, Dialog, Empty, Field, IconButton, Input, PageHeader, Progress, Section, Select, Stat, Tabs, Textarea } from "@/components/ui/kit";
import { BarChart, Donut } from "@/components/charts/charts";
import { useActions } from "@/modules/shared/hooks";
import { addDays, fmtShort, inRange, monthKey, monthRange, relativeDay, startOfWeek, todayISO } from "@/lib/dates";
import { PALETTE, pct, plural, sum } from "@/lib/utils";
import type { FitnessGoal, Recurrence, Workout } from "@/lib/types";

export function FitnessModule() {
  const { data } = useStore();
  const { profile } = useProfile();
  const [tab, setTab] = useState<"log" | "progress" | "goals">("log");
  const [dlg, setDlg] = useState<Workout | "new" | "log" | null>(null);
  const today = todayISO();
  const ws = startOfWeek(today, profile.weekStartsOn);
  const done = data.workouts.filter((w) => w.status === "done");
  const week = done.filter((w) => inRange(w.date, ws, addDays(ws, 6)));
  const mins = sum(week.map((w) => w.minutes));
  return (<>
    <PageHeader eyebrow="Fitness" title="Move, log, progress" subtitle="Schedule sessions, log what you did and track it against goals. Completed workouts feed your dashboard and weekly review."
      actions={<><Button variant="secondary" icon={Plus} onClick={() => setDlg("new")}>Schedule workout</Button><Button icon={Check} onClick={() => setDlg("log")}>Log workout</Button></>} />
    <div className="mb-6 grid grid-cols-2 gap-6 border-y border-line py-4 sm:grid-cols-4">
      <Stat label="Active minutes" value={mins} sub={`of ${profile.weeklyWorkoutGoalMin} weekly goal`} />
      <Stat label="Workouts this week" value={week.length} sub={`${data.workouts.filter((w) => w.status === "planned" && w.date >= today && w.date <= addDays(ws, 6)).length} still planned`} />
      <Stat label="All-time sessions" value={done.length} sub={`${Math.round(sum(done.map((w) => w.minutes)) / 60)} hours total`} />
      <div><p className="eyebrow">Weekly goal</p><p className="tnum mt-1 font-display text-2xl font-bold">{pct(mins, profile.weeklyWorkoutGoalMin)}%</p><Progress value={pct(mins, profile.weeklyWorkoutGoalMin)} className="mt-2" label="Weekly active minutes" /></div>
    </div>
    <Tabs value={tab} onChange={setTab} options={[{ value: "log", label: "Schedule & history" }, { value: "progress", label: "Progress" }, { value: "goals", label: "Goals", count: data.fitnessGoals.length }]} />
    <div className="mt-6">{tab === "log" ? <Log onEdit={setDlg} onNew={() => setDlg("new")} /> : tab === "progress" ? <Progression /> : <Goals />}</div>
    <WorkoutDialog target={dlg} onClose={() => setDlg(null)} />
  </>);
}

function Log({ onEdit, onNew }: { onEdit: (w: Workout) => void; onNew: () => void }) {
  const { data, del } = useStore();
  const { completeWorkout } = useActions();
  const today = todayISO();
  const [type, setType] = useState("");
  const all = data.workouts.filter((w) => !type || w.type === type);
  const planned = all.filter((w) => w.status === "planned").sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? ""));
  const history = all.filter((w) => w.status === "done").sort((a, b) => b.date.localeCompare(a.date));
  const Row = ({ w }: { w: Workout }) => (
    <div className="group flex items-center gap-3 border-b border-line py-2.5">
      <button onClick={() => completeWorkout(w, w.status !== "done")} aria-label={w.status === "done" ? `Mark ${w.title} planned again` : `Mark ${w.title} complete`} className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border ${w.status === "done" ? "border-forest bg-forest text-ivory" : "border-line-strong hover:border-forest"}`}>{w.status === "done" && <Check size={11} strokeWidth={3} />}</button>
      <button className="min-w-0 flex-1 text-left" onClick={() => onEdit(w)}><span className="block truncate text-sm font-medium">{w.title}</span><span className="text-xs text-muted">{w.type} · {w.minutes} min{w.exercises.length ? ` · ${plural(w.exercises.length, "exercise")}` : ""}{w.recurrence && w.recurrence !== "none" ? ` · repeats ${w.recurrence}` : ""}</span></button>
      <span className={`tnum text-xs ${w.status === "planned" && w.date < today ? "font-semibold text-terracotta-deep" : "text-muted"}`}>{relativeDay(w.date)}{w.time ? "" : ""}</span>
      <IconButton icon={Trash2} label={`Delete ${w.title}`} size={14} className="hover-reveal opacity-0 focus:opacity-100 group-hover:opacity-100" onClick={() => { del("workouts", w.id); }} />
    </div>);
  return (<>
    <div className="mb-5"><Select aria-label="Filter by activity" className="w-auto" value={type} onChange={(e) => setType(e.target.value)}><option value="">All activities</option>{[...new Set(data.workouts.map((w) => w.type))].map((t) => <option key={t}>{t}</option>)}</Select></div>
    {data.workouts.length === 0 ? <Empty icon={Dumbbell} title="No workouts yet" body="Log a session you just finished, or schedule one for later. Scheduled workouts also appear on your calendar and Today view." action={<Button icon={Plus} onClick={onNew}>Schedule workout</Button>} /> : (
      <div className="grid gap-10 lg:grid-cols-2">
        <Section title="Scheduled" note={plural(planned.length, "session")}>{planned.length === 0 ? <p className="py-4 text-sm text-muted">Nothing scheduled. Plan your next session.</p> : planned.map((w) => <Row key={w.id} w={w} />)}</Section>
        <Section title="History" note={plural(history.length, "session")}>{history.length === 0 ? <p className="py-4 text-sm text-muted">Completed workouts will appear here.</p> : history.slice(0, 30).map((w) => <Row key={w.id} w={w} />)}</Section>
      </div>)}
  </>);
}

function Progression() {
  const { data } = useStore();
  const { profile } = useProfile();
  const today = todayISO();
  const done = data.workouts.filter((w) => w.status === "done");
  const weeks = Array.from({ length: 8 }, (_, i) => startOfWeek(addDays(today, -7 * (7 - i)), profile.weekStartsOn));
  const bars = weeks.map((w) => ({ label: fmtShort(w), highlight: w === startOfWeek(today, profile.weekStartsOn), values: [{ name: "Minutes", value: sum(done.filter((x) => inRange(x.date, w, addDays(w, 6))).map((x) => x.minutes)), color: "#7C3336" }] }));
  const types = [...new Set(done.map((w) => w.type))];
  const slices = types.map((t, i) => ({ label: t, value: sum(done.filter((w) => w.type === t).map((w) => w.minutes)), color: PALETTE[i % PALETTE.length] }));
  const exercises = new Map<string, { date: string; weight: number }[]>();
  done.forEach((w) => w.exercises.forEach((e) => e.weight && exercises.set(e.name, [...(exercises.get(e.name) ?? []), { date: w.date, weight: e.weight }])));
  if (done.length === 0) return <Empty icon={Dumbbell} title="No data to chart yet" body="Log your first workout and your weekly volume and activity mix will appear here." />;
  return (<div className="grid gap-10 lg:grid-cols-2">
    <Section title="Active minutes per week" note="dashed line is your goal"><BarChart data={bars} goal={profile.weeklyWorkoutGoalMin} format={(n) => `${n} min`} /></Section>
    <Section title="Activity mix" note="total minutes"><div className="flex flex-wrap items-center gap-6"><Donut data={slices} center={String(Math.round(sum(slices.map((s) => s.value)) / 60))} sub="hours" /><ul className="space-y-1.5 text-sm">{slices.map((s) => <li key={s.label} className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />{s.label}<span className="tnum ml-2 text-muted">{s.value}m</span></li>)}</ul></div></Section>
    <Section title="Strength tracking" note="heaviest logged lift">{exercises.size === 0 ? <p className="text-sm text-muted">Add exercises with weights to a workout to track personal bests.</p> : [...exercises.entries()].map(([n, v]) => { const best = Math.max(...v.map((x) => x.weight)); const first = v.sort((a, b) => a.date.localeCompare(b.date))[0].weight; return <div key={n} className="flex items-center justify-between border-b border-line py-2 text-sm"><span>{n}</span><span className="tnum text-muted">{best} kg {best > first && <Badge tone="green">+{best - first}</Badge>}</span></div>; })}</Section>
    <Section title="Consistency" note="last 28 days"><div className="grid grid-cols-7 gap-1">{Array.from({ length: 28 }, (_, i) => addDays(today, i - 27)).map((d) => { const m = sum(done.filter((w) => w.date === d).map((w) => w.minutes)); return <div key={d} title={`${d}: ${m} min`} className="flex h-9 items-center justify-center rounded text-[10px]" style={{ background: m ? `rgba(124,51,54,${Math.min(1, 0.3 + m / 90)})` : "var(--color-sage-soft)", color: m ? "#fff" : "var(--color-faint)" }}>{Number(d.slice(8))}</div>; })}</div></Section>
  </div>);
}

function goalValue(g: FitnessGoal, ws: string, ws7: string, data: ReturnType<typeof useStore>["data"], today: string) {
  const [a, b] = g.period === "week" ? [ws, ws7] : monthRange(monthKey(today));
  const list = data.workouts.filter((w) => w.status === "done" && inRange(w.date, a, b) && (!g.activityType || w.type === g.activityType));
  return g.metric === "workouts" ? list.length : sum(list.map((w) => w.minutes));
}
function Goals() {
  const { data, put, del } = useStore();
  const { profile, update } = useProfile();
  const { toast } = useToast();
  const today = todayISO();
  const ws = startOfWeek(today, profile.weekStartsOn);
  const [dlg, setDlg] = useState<FitnessGoal | "new" | null>(null);
  const [g, setG] = useState<FitnessGoal>({ id: "", title: "", metric: "workouts", target: 3, period: "week" });
  const [err, setErr] = useState("");
  const [wk, setWk] = useState(String(profile.weeklyWorkoutGoalMin));
  useEffect(() => { if (dlg) { setG(dlg === "new" ? { id: "", title: "", metric: "workouts", target: 3, period: "week" } : { ...dlg }); setErr(""); } }, [dlg]);
  const save = () => {
    if (!g.title.trim()) return setErr("Describe the goal.");
    if (!(g.target > 0)) return setErr("Target must be above zero.");
    put("fitnessGoals", { ...g, title: g.title.trim(), activityType: g.activityType || undefined }); toast("Goal saved"); setDlg(null);
  };
  return (<div className="grid gap-10 lg:grid-cols-[1fr_320px]">
    <Section title="Personal goals" action={<Button size="sm" icon={Plus} onClick={() => setDlg("new")}>New goal</Button>}>
      {data.fitnessGoals.length === 0 ? <Empty icon={Target} title="No fitness goals" body="Set a weekly or monthly target by sessions or minutes, optionally for one activity like yoga." action={<Button icon={Plus} onClick={() => setDlg("new")}>New goal</Button>} /> : data.fitnessGoals.map((x) => {
        const v = goalValue(x, ws, addDays(ws, 6), data, today);
        return (<div key={x.id} className="border-b border-line py-4"><div className="flex items-start justify-between gap-3"><div><p className="font-medium">{x.title}</p><p className="text-xs text-muted">{x.target} {x.metric === "workouts" ? "sessions" : "minutes"} per {x.period}{x.activityType ? ` · ${x.activityType}` : ""}</p></div><div className="flex"><IconButton icon={Pencil} label="Edit goal" size={14} onClick={() => setDlg(x)} /><IconButton icon={Trash2} label="Delete goal" size={14} onClick={() => del("fitnessGoals", x.id)} /></div></div>
          <div className="mt-2 flex items-center gap-3"><Progress value={pct(v, x.target)} className="flex-1" label={x.title} /><span className="tnum text-xs font-semibold">{v}/{x.target}</span>{v >= x.target && <Badge tone="green">Reached</Badge>}</div></div>);
      })}
    </Section>
    <Section title="Weekly activity target">
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const n = Number(wk); if (!(n > 0)) return toast("Enter minutes above zero", "err"); update({ weeklyWorkoutGoalMin: n }); toast("Weekly target updated"); }}>
        <Field label="Active minutes per week" hint="Drives the dashboard and life-balance fitness score.">{(id) => <Input id={id} type="number" min="1" value={wk} onChange={(e) => setWk(e.target.value)} />}</Field><Button type="submit" variant="secondary">Update target</Button></form>
    </Section>
    <Dialog open={!!dlg} onClose={() => setDlg(null)} title={dlg === "new" ? "New fitness goal" : "Edit goal"} footer={<><Button variant="secondary" onClick={() => setDlg(null)}>Cancel</Button><Button onClick={save}>Save goal</Button></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label="Goal" error={err}>{(id) => <Input id={id} value={g.title} onChange={(e) => { setG({ ...g, title: e.target.value }); setErr(""); }} invalid={!!err} placeholder="e.g. Yoga twice a week" />}</Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3"><Field label="Target">{(id) => <Input id={id} type="number" min="1" value={g.target} onChange={(e) => setG({ ...g, target: Number(e.target.value) })} />}</Field>
          <Field label="Measured in">{(id) => <Select id={id} value={g.metric} onChange={(e) => setG({ ...g, metric: e.target.value as FitnessGoal["metric"] })}><option value="workouts">Sessions</option><option value="minutes">Minutes</option></Select>}</Field>
          <Field label="Per">{(id) => <Select id={id} value={g.period} onChange={(e) => setG({ ...g, period: e.target.value as FitnessGoal["period"] })}><option value="week">Week</option><option value="month">Month</option></Select>}</Field></div>
        <Field label="Activity">{(id) => <Select id={id} value={g.activityType ?? ""} onChange={(e) => setG({ ...g, activityType: e.target.value || undefined })}><option value="">Any activity</option>{profile.activityTypes.map((t) => <option key={t}>{t}</option>)}</Select>}</Field>
      </form>
    </Dialog>
  </div>);
}

function WorkoutDialog({ target, onClose }: { target: Workout | "new" | "log" | null; onClose: () => void }) {
  const { put, del } = useStore();
  const { profile, update } = useProfile();
  const { toast } = useToast();
  const blank = (s: Workout["status"]): Workout => ({ id: "", title: "", type: profile.activityTypes[0] ?? "Gym", date: todayISO(), minutes: 45, status: s, exercises: [], recurrence: "none" });
  const [w, setW] = useState<Workout>(blank("planned"));
  const [err, setErr] = useState<Record<string, string>>({});
  const [custom, setCustom] = useState("");
  const [confirm, setConfirm] = useState(false);
  useEffect(() => { if (target) { setW(typeof target === "string" ? blank(target === "log" ? "done" : "planned") : { ...target, exercises: target.exercises.map((e) => ({ ...e })) }); setErr({}); setCustom(""); } // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  const editing = typeof target === "object" && target !== null;
  const save = () => {
    const e: Record<string, string> = {};
    if (!w.title.trim()) e.title = "Give the workout a name.";
    if (!(w.minutes > 0)) e.minutes = "Duration must be above zero.";
    if (!w.date) e.date = "Pick a date.";
    setErr(e); if (Object.keys(e).length) return;
    let type = w.type;
    if (custom.trim()) { type = custom.trim(); if (!profile.activityTypes.includes(type)) update({ activityTypes: [...profile.activityTypes, type] }); }
    put("workouts", { ...w, type, title: w.title.trim(), time: w.time || undefined, completedAt: w.status === "done" ? w.completedAt ?? new Date().toISOString() : undefined, exercises: w.exercises.filter((x) => x.name.trim()) });
    toast(w.status === "done" ? "Workout logged" : "Workout scheduled"); onClose();
  };
  const upEx = (i: number, p: Partial<Workout["exercises"][number]>) => setW({ ...w, exercises: w.exercises.map((x, k) => (k === i ? { ...x, ...p } : x)) });
  const num = (v: string) => (v === "" ? undefined : Number(v));
  return (<>
    <Dialog open={!!target} onClose={onClose} wide title={editing ? "Edit workout" : target === "log" ? "Log a workout" : "Schedule a workout"} footer={<>{editing && <IconButton icon={Trash2} label="Delete workout" className="mr-auto" onClick={() => setConfirm(true)} />}<Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save}>{w.status === "done" ? "Save to history" : "Schedule"}</Button></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }} noValidate>
        <Field label="Name" error={err.title}>{(id) => <Input id={id} value={w.title} onChange={(e) => { setW({ ...w, title: e.target.value }); setErr({ ...err, title: "" }); }} invalid={!!err.title} placeholder="e.g. Upper body strength" />}</Field>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field label="Activity">{(id) => <Select id={id} value={w.type} disabled={!!custom} onChange={(e) => setW({ ...w, type: e.target.value })}>{[...new Set([...profile.activityTypes, w.type])].map((t) => <option key={t}>{t}</option>)}</Select>}</Field>
          <Field label="New activity type">{(id) => <Input id={id} value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="e.g. Pilates" maxLength={24} />}</Field>
          <Field label="Date" error={err.date}>{(id) => <Input id={id} type="date" value={w.date} onChange={(e) => setW({ ...w, date: e.target.value })} />}</Field>
          <Field label="Time">{(id) => <Input id={id} type="time" value={w.time ?? ""} onChange={(e) => setW({ ...w, time: e.target.value })} />}</Field>
          <Field label="Minutes" error={err.minutes}>{(id) => <Input id={id} type="number" min="1" value={w.minutes} onChange={(e) => setW({ ...w, minutes: Number(e.target.value) })} invalid={!!err.minutes} />}</Field>
          <Field label="Status">{(id) => <Select id={id} value={w.status} onChange={(e) => setW({ ...w, status: e.target.value as Workout["status"] })}><option value="planned">Planned</option><option value="done">Completed</option></Select>}</Field>
          <Field label="Repeats">{(id) => <Select id={id} value={w.recurrence ?? "none"} onChange={(e) => setW({ ...w, recurrence: e.target.value as Recurrence })}><option value="none">Does not repeat</option><option value="daily">Daily</option><option value="weekly">Weekly</option></Select>}</Field>
        </div>
        <div><p className="mb-2 text-[13px] font-medium">Exercises</p>
          {w.exercises.map((x, i) => (<div key={i} className="mb-2 grid grid-cols-3 gap-1.5 sm:grid-cols-[1fr_58px_58px_72px_auto]"><Input aria-label="Exercise" className="col-span-3 sm:col-span-1" value={x.name} onChange={(e) => upEx(i, { name: e.target.value })} placeholder="Exercise" /><Input aria-label="Sets" type="number" min="0" placeholder="Sets" value={x.sets ?? ""} onChange={(e) => upEx(i, { sets: num(e.target.value) })} /><Input aria-label="Reps" type="number" min="0" placeholder="Reps" value={x.reps ?? ""} onChange={(e) => upEx(i, { reps: num(e.target.value) })} /><Input aria-label="Weight in kilograms" type="number" min="0" placeholder="kg" value={x.weight ?? ""} onChange={(e) => upEx(i, { weight: num(e.target.value) })} /><IconButton icon={X} label="Remove exercise" onClick={() => setW({ ...w, exercises: w.exercises.filter((_, k) => k !== i) })} /></div>))}
          <Button variant="secondary" size="sm" icon={Plus} onClick={() => setW({ ...w, exercises: [...w.exercises, { name: "" }] })}>Add exercise</Button></div>
        <Field label="Notes">{(id) => <Textarea id={id} rows={2} value={w.notes ?? ""} onChange={(e) => setW({ ...w, notes: e.target.value })} />}</Field>
      </form>
    </Dialog>
    <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} title="Delete this workout?" body="It will be removed from your history and statistics." onConfirm={() => { del("workouts", w.id); toast("Workout deleted"); onClose(); }} />
  </>);
}
