"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, ChevronLeft, ChevronRight, NotebookPen } from "lucide-react";
import { useProfile, useStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { Button, IconButton, PageHeader, Progress, Section, Stat, Textarea } from "@/components/ui/kit";
import { Radar } from "@/components/charts/charts";
import { addDays, fmtLong, fmtShort, inRange, startOfWeek, todayISO, weekDays } from "@/lib/dates";
import { AREAS, agendaFor, goalProgress, habitScheduledOn, lifeBalance } from "@/lib/domain";
import { money, pct, plural, sum } from "@/lib/utils";

export function ReviewModule() {
  const { data, put } = useStore();
  const { profile, update } = useProfile();
  const { toast } = useToast();
  const router = useRouter();
  const today = todayISO();
  const [offset, setOffset] = useState(0);
  const [note, setNote] = useState("");
  const ws = startOfWeek(addDays(today, offset * 7), profile.weekStartsOn);
  const we = addDays(ws, 6);
  const end = we > today ? today : we;
  const isCurrent = ws === startOfWeek(today, profile.weekStartsOn);
  const days = weekDays(ws, profile.weekStartsOn);

  const done = data.tasks.filter((t) => t.completedAt && inRange(t.completedAt.slice(0, 10), ws, we));
  const unfinished = data.tasks.filter((t) => t.status !== "done" && !t.archived && t.due && t.due <= we);
  const nextStart = addDays(we, 1);
  const upcoming = Array.from({ length: 7 }, (_, i) => addDays(nextStart, i)).flatMap((d) => agendaFor(d, data).filter((a) => a.kind !== "routine" && a.kind !== "meal"));
  const focus = sum(data.focusSessions.filter((s) => inRange(s.date, ws, we)).map((s) => s.minutes));
  const workouts = data.workouts.filter((w) => w.status === "done" && inRange(w.date, ws, we));
  const spent = sum(data.transactions.filter((t) => t.type === "expense" && inRange(t.date, ws, we)).map((t) => t.amount));
  const habits = data.habits.filter((h) => !h.archived).map((h) => {
    const sched = days.filter((d) => d <= end && habitScheduledOn(h, d));
    const logs = data.habitLogs.filter((l) => l.habitId === h.id && inRange(l.date, ws, we)).length;
    const target = h.frequency === "weekly" ? h.targetPerWeek : sched.length;
    return { h, logs, target, p: pct(logs, target) };
  });
  const consistency = habits.length ? Math.round(sum(habits.map((x) => x.p)) / habits.length) : null;
  const balance = lifeBalance(data, profile, end);
  const reviewKey = ws;
  const reviewed = profile.lastReviewWeek === reviewKey;

  const moveAll = () => { unfinished.forEach((t) => put("tasks", { ...t, due: addDays(t.due! < today ? today : t.due!, 7) })); toast(`${plural(unfinished.length, "task")} moved forward a week`); };
  const complete = () => {
    if (note.trim()) put("notes", { title: `Weekly review · ${fmtShort(ws)} – ${fmtShort(we)}`, kind: "journal", date: today, folder: "", tags: ["review"], pinned: false, updatedAt: new Date().toISOString(), body: `<h2>Reflection</h2><p>${note.trim().replace(/</g, "&lt;").replace(/\n/g, "</p><p>")}</p><h2>Numbers</h2><ul><li>${done.length} tasks completed</li><li>${workouts.length} workouts</li><li>${focus} focus minutes</li><li>${consistency ?? 0}% habit consistency</li></ul>` });
    update({ lastReviewWeek: reviewKey });
    toast(note.trim() ? "Review complete and saved to your journal" : "Weekly review marked complete");
    setNote("");
  };

  return (<>
    <PageHeader eyebrow="Weekly review" title={isCurrent ? "This week so far" : "Week in review"} subtitle={`${fmtLong(ws)} to ${fmtLong(we)}. Everything below is calculated from what you recorded.`}
      actions={<div className="flex items-center rounded-md border border-line-strong bg-paper"><IconButton icon={ChevronLeft} label="Previous week" onClick={() => setOffset(offset - 1)} /><button className="px-2 text-sm font-semibold" onClick={() => setOffset(0)}>{isCurrent ? "This week" : "Jump to now"}</button><IconButton icon={ChevronRight} label="Next week" disabled={offset >= 0} onClick={() => setOffset(offset + 1)} /></div>} />
    <div className="mb-8 grid grid-cols-2 gap-4 border-y border-line py-5 sm:gap-6 md:grid-cols-5">
      <Stat label="Tasks done" value={done.length} sub={`${unfinished.length} unfinished`} /><Stat label="Focus time" value={`${focus}m`} /><Stat label="Workouts" value={workouts.length} sub={`${sum(workouts.map((w) => w.minutes))} minutes`} />
      <Stat label="Habit consistency" value={consistency === null ? "—" : `${consistency}%`} /><Stat label="Spent" value={money(spent, profile.currency)} />
    </div>
    <div className="grid gap-x-12 gap-y-10 lg:grid-cols-2">
      <Section title="Completed" note={plural(done.length, "task")}>{done.length === 0 ? <p className="py-4 text-sm text-muted">No tasks were completed this week.</p> : done.sort((a, b) => b.completedAt!.localeCompare(a.completedAt!)).map((t) => <p key={t.id} className="flex items-center gap-2 border-b border-line py-2 text-sm last:border-0"><Check size={14} className="text-forest" /><span className="flex-1 truncate">{t.title}</span><span className="text-xs text-muted">{fmtShort(t.completedAt!.slice(0, 10))}</span></p>)}</Section>
      <Section title="Unfinished" note={plural(unfinished.length, "task")} action={unfinished.length > 0 && <Button size="sm" variant="secondary" icon={ArrowRight} onClick={moveAll}>Move all forward a week</Button>}>{unfinished.length === 0 ? <p className="py-4 text-sm text-muted">Nothing left behind. Nicely done.</p> : unfinished.map((t) => <button key={t.id} onClick={() => router.push(`/work?open=${t.id}`)} className="flex w-full items-center gap-2 border-b border-line py-2 text-left text-sm last:border-0 hover:bg-sage-soft/60"><span className="flex-1 truncate">{t.title}</span><span className={`text-xs ${t.due! < today ? "font-semibold text-terracotta-deep" : "text-muted"}`}>{fmtShort(t.due!)}</span></button>)}</Section>
      <Section title="Habit consistency">{habits.length === 0 ? <p className="py-4 text-sm text-muted">No habits tracked.</p> : habits.map(({ h, logs, target, p }) => <div key={h.id} className="py-2"><div className="mb-1 flex justify-between text-sm"><span>{h.name}</span><span className="tnum text-muted">{logs}/{target}</span></div><Progress value={p} color={h.color} label={h.name} /></div>)}</Section>
      <Section title="Goal progress">{data.goals.filter((g) => !g.archived && !g.completedAt).length === 0 ? <p className="py-4 text-sm text-muted">No active goals.</p> : data.goals.filter((g) => !g.archived && !g.completedAt).map((g) => { const p = goalProgress(g, data.tasks); return <div key={g.id} className="py-2"><div className="mb-1 flex justify-between text-sm"><span className="truncate pr-2">{g.title}</span><span className="tnum text-muted">{p.pct}%</span></div><Progress value={p.pct} label={g.title} /></div>; })}</Section>
      <Section title="Coming up next week">{upcoming.length === 0 ? <p className="py-4 text-sm text-muted">Nothing scheduled yet.</p> : upcoming.slice(0, 10).map((a) => <p key={a.key} className="flex items-center gap-2 border-b border-line py-2 text-sm last:border-0"><i className="h-2 w-2 rounded-full" style={{ background: a.color }} /><span className="flex-1 truncate">{a.title}</span><span className="text-xs text-muted">{fmtShort(a.date)}</span></p>)}</Section>
      <Section title="Life balance" note="for this week"><div className="flex flex-wrap items-center gap-6"><div className="mx-auto w-full max-w-56 sm:mx-0"><Radar size={240} axes={balance.map((b) => ({ label: AREAS.find((a) => a.key === b.area)!.label, value: b.score, color: AREAS.find((a) => a.key === b.area)!.color }))} /></div><ul className="min-w-0 flex-1 space-y-1.5 text-sm sm:min-w-48">{balance.map((b) => <li key={b.area}><span className="font-medium">{AREAS.find((a) => a.key === b.area)!.label}</span> <span className="tnum text-muted">{b.score === null ? "no data" : `${b.score}%`}</span><p className="text-xs text-muted">{b.detail}</p></li>)}</ul></div></Section>
    </div>
    <section className="mt-12 max-w-2xl border-t border-line pt-6">
      <h2 className="text-lg font-bold">Reflect</h2>
      <p className="mb-3 text-sm text-muted">What went well, what slipped, and what will you focus on next? Your answer is saved to your journal.</p>
      <Textarea aria-label="Weekly reflection" rows={5} value={note} onChange={(e) => setNote(e.target.value)} placeholder="This week I…" />
      <div className="mt-3 flex flex-wrap items-center gap-3"><Button icon={NotebookPen} onClick={complete}>{reviewed ? "Save another reflection" : "Complete review"}</Button>{reviewed && <span className="flex items-center gap-1 text-sm font-medium text-forest"><Check size={14} />Review completed</span>}</div>
    </section>
  </>);
}
