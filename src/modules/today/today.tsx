"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, Flame, Plus, Sparkles, Timer } from "lucide-react";
import { useProfile, useStore } from "@/lib/store";
import { useApp } from "@/components/shell/app-context";
import { Badge, Button, Checkbox, Empty, Input, Progress, Section } from "@/components/ui/kit";
import { Radar, Ring } from "@/components/charts/charts";
import { AgendaList } from "@/modules/shared/agenda";
import { TaskRow } from "@/modules/work/work";
import { TaskDialog } from "@/modules/work/task-dialog";
import { useActions } from "@/modules/shared/hooks";
import { addDays, diffDays, fmtLong, fmtShort, fmtTime, greeting, nowTime, todayISO } from "@/lib/dates";
import { AREAS, agendaFor, habitScheduledOn, habitStats, isOverdue, lifeBalance, monthSummary, notifications } from "@/lib/domain";
import { monthKey } from "@/lib/dates";
import { catName } from "@/lib/domain";
import { cn, money, plural } from "@/lib/utils";
import type { Task } from "@/lib/types";

export function TodayModule() {
  const { data, put, del } = useStore();
  const { profile } = useProfile();
  const { openCapture, startFocus } = useApp();
  const { toggleHabit } = useActions();
  const router = useRouter();
  const today = todayISO();
  const [editing, setEditing] = useState<Task | null>(null);
  const [rem, setRem] = useState("");

  const agenda = useMemo(() => agendaFor(today, data), [data, today]);
  const habits = data.habits.filter((h) => !h.archived && habitScheduledOn(h, today));
  const habitState = habits.map((h) => ({ h, s: habitStats(h, data.habitLogs, today, profile.weekStartsOn) }));
  const tasksToday = data.tasks.filter((t) => !t.archived && t.due === today);
  const overdue = data.tasks.filter((t) => isOverdue(t, today));
  const priority = [...overdue, ...tasksToday.filter((t) => t.status !== "done"), ...data.tasks.filter((t) => !t.archived && t.status !== "done" && t.priority === "high" && t.due && t.due > today && t.due <= addDays(today, 3))]
    .filter((t, i, a) => a.findIndex((x) => x.id === t.id) === i).slice(0, 6);
  const doneToday = tasksToday.filter((t) => t.status === "done");
  const routinesToday = agenda.filter((a) => a.kind === "routine");
  const workoutsToday = agenda.filter((a) => a.kind === "workout");
  const remindersToday = data.reminders.filter((r) => r.date <= today && (!r.done || r.date === today)).sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? ""));

  const parts = [
    { label: "Tasks", done: doneToday.length, total: tasksToday.length },
    { label: "Habits", done: habitState.filter((x) => x.s.doneToday).length, total: habits.length },
    { label: "Routines", done: routinesToday.filter((r) => r.done).length, total: routinesToday.length },
    { label: "Workouts", done: workoutsToday.filter((r) => r.done).length, total: workoutsToday.length },
  ];
  const total = parts.reduce((a, p) => a + p.total, 0);
  const done = parts.reduce((a, p) => a + p.done, 0);
  const progress = total ? Math.round((done / total) * 100) : 0;

  const balance = useMemo(() => lifeBalance(data, profile, today), [data, profile, today]);
  const attention = useMemo(() => notifications(data, today).filter((n) => n.tone === "alert" || n.kind === "bill" || n.kind === "product" || n.kind === "budget").slice(0, 5), [data, today]);

  const now = nowTime();
  const nextEvent = agenda.find((a) => a.kind === "event" && a.time && a.time >= now && !a.allDay);
  const monthSpent = monthSummary(data, monthKey(today));
  const upcomingBill = data.recurring.filter((r) => r.active && r.kind !== "income" && diffDays(r.nextDate, today) >= 0).sort((a, b) => a.nextDate.localeCompare(b.nextDate))[0];

  const briefing: string[] = [];
  if (total === 0 && priority.length === 0) briefing.push("Your day is open. A good moment to plan something, or enjoy the space.");
  else {
    if (tasksToday.length) briefing.push(`${plural(tasksToday.length, "task")} due today${tasksToday.some((t) => t.priority === "high" && t.status !== "done") ? `, ${tasksToday.filter((t) => t.priority === "high" && t.status !== "done").length} of them high priority` : ""}.`);
    if (overdue.length) briefing.push(`${plural(overdue.length, "task")} overdue. Start with "${overdue[0].title}".`);
    if (nextEvent) briefing.push(`Next up: ${nextEvent.title} at ${fmtTime(nextEvent.time)}.`);
    else if (agenda.some((a) => a.kind === "event")) briefing.push("Your scheduled events for today are behind you.");
    if (workoutsToday.some((w) => !w.done)) briefing.push(`${workoutsToday.find((w) => !w.done)!.title} is planned${workoutsToday.find((w) => !w.done)!.time ? ` for ${fmtTime(workoutsToday.find((w) => !w.done)!.time)}` : ""}.`);
    const atRisk = habitState.filter((x) => !x.s.doneToday && x.s.streak >= 3);
    if (atRisk.length) briefing.push(`Keep your ${atRisk[0].s.streak}-day streak alive: ${atRisk[0].h.name}.`);
    if (upcomingBill && diffDays(upcomingBill.nextDate, today) <= 3) briefing.push(`${upcomingBill.name} (${money(upcomingBill.amount, profile.currency)}) is due ${diffDays(upcomingBill.nextDate, today) === 0 ? "today" : "in " + plural(diffDays(upcomingBill.nextDate, today), "day")}.`);
  }

  const upcoming = Array.from({ length: 6 }, (_, i) => addDays(today, i + 1)).map((d) => ({ d, items: agendaFor(d, data).filter((a) => a.kind === "event" || a.kind === "task" || a.kind === "workout" || a.kind === "bill") })).filter((x) => x.items.length);

  const addReminder = () => {
    if (!rem.trim()) return;
    put("reminders", { title: rem.trim(), date: today, done: false });
    setRem("");
  };

  return (
    <>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-1.5">{fmtLong(today)}</p>
          <h1 className="font-serif text-[30px] leading-tight sm:text-[42px]">{greeting()}, <span className="text-forest">{profile.name}</span></h1>
        </div>
        <div className="flex gap-2"><Button variant="secondary" icon={Timer} onClick={() => startFocus()}>Start focus</Button><Button icon={Plus} onClick={() => openCapture("task")}>Add task</Button></div>
      </header>

      <div className="grid gap-x-10 gap-y-9 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-9">
          <section className="grid gap-6 border-y border-line py-6 sm:grid-cols-[auto_1fr]">
            <div className="flex items-center gap-4">
              <Ring value={progress} size={92} stroke={9} />
              <div className="sm:hidden"><p className="eyebrow">Today&apos;s progress</p><p className="tnum font-display text-lg font-bold">{done}/{total}</p></div>
            </div>
            <div>
              <div className="mb-2 flex items-center gap-2"><Sparkles size={15} className="text-terracotta-deep" /><h2 className="text-[15px] font-semibold">Daily briefing</h2></div>
              <ul className="space-y-1 text-[14.5px] leading-relaxed">{briefing.map((b, i) => <li key={i}>{b}</li>)}</ul>
              <p className="tnum mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">{total === 0 ? <span>Nothing to track yet today.</span> : parts.filter((p) => p.total).map((p) => <span key={p.label}><strong className="text-ink">{p.done}/{p.total}</strong> {p.label.toLowerCase()}</span>)}</p>
            </div>
          </section>

          {attention.length > 0 && (
            <Section title="Needs attention" action={<span className="text-xs text-muted">{attention.length} items</span>}>
              <ul className="divide-y divide-line">{attention.map((n) => (
                <li key={n.id}><button onClick={() => router.push(n.href)} className="flex w-full items-start gap-3 py-2.5 text-left hover:bg-sage-soft/60 sm:items-center"><AlertTriangle size={15} className={cn("mt-0.5 shrink-0 sm:mt-0", n.tone === "alert" ? "text-terracotta-deep" : "text-sand-deep")} /><span className="min-w-0 flex-1 text-sm font-medium sm:truncate">{n.title}</span><span className="max-w-[40%] shrink-0 text-right text-xs text-muted sm:max-w-none">{n.detail}</span></button></li>
              ))}</ul>
            </Section>
          )}

          <div className="grid gap-9 2xl:grid-cols-2">
            <Section title="Priority tasks" action={<Link href="/work" className="flex items-center gap-1 text-xs font-medium text-forest hover:underline">All tasks <ArrowRight size={12} /></Link>}>
              {priority.length === 0 ? <p className="py-6 text-sm text-muted">{doneToday.length ? "Everything due today is done. Well played." : "No urgent tasks. Add one with Quick capture."}</p> : priority.map((t) => <TaskRow key={t.id} t={t} onOpen={setEditing} compact />)}
              {doneToday.length > 0 && priority.length > 0 && <p className="mt-2 text-xs text-muted">{plural(doneToday.length, "task")} already completed today.</p>}
            </Section>
            <Section title="Today's schedule" note={agenda.length ? plural(agenda.length, "item") : undefined} action={<Link href="/calendar" className="flex items-center gap-1 text-xs font-medium text-forest hover:underline">Calendar <ArrowRight size={12} /></Link>}>
              <AgendaList items={agenda.filter((a) => a.kind !== "task")} date={today} emptyText="No events, workouts or routines scheduled today." />
            </Section>
          </div>

          <Section title="Coming up" note="next 6 days">
            {upcoming.length === 0 ? <p className="py-4 text-sm text-muted">Nothing on the horizon. Tasks with deadlines and events will show here.</p> : (
              <div className="grid gap-x-10 gap-y-4 md:grid-cols-2">{upcoming.map(({ d, items }) => (
                <div key={d}><p className="eyebrow mb-1">{diffDays(d, today) === 1 ? "Tomorrow" : fmtLong(d)}</p>
                  {items.slice(0, 4).map((it) => <p key={it.key} className="flex items-center gap-2 py-0.5 text-sm"><i className="h-2 w-2 shrink-0 rounded-full" style={{ background: it.color }} /><span className="truncate">{it.title}</span>{it.time && <span className="tnum ml-auto shrink-0 text-xs text-muted">{fmtTime(it.time)}</span>}</p>)}
                  {items.length > 4 && <p className="text-xs text-muted">+{items.length - 4} more</p>}
                </div>))}</div>
            )}
          </Section>
        </div>

        <aside className="space-y-9">
          <Section title="Habits" action={<Link href="/habits" className="text-xs font-medium text-forest hover:underline">Manage</Link>}>
            {habitState.length === 0 ? <Empty icon={Flame} title="No habits scheduled today" body="Create a habit to start building a streak." action={<Button size="sm" variant="secondary" onClick={() => openCapture("habit")}>New habit</Button>} /> : (
              <ul>{habitState.map(({ h, s }) => (
                <li key={h.id} className="flex items-center gap-3 border-b border-line py-2.5 last:border-0">
                  <Checkbox checked={s.doneToday} onChange={() => toggleHabit(h)} label={`Mark ${h.name} ${s.doneToday ? "not done" : "done"} today`} color={h.color} />
                  <span className={`flex-1 text-sm ${s.doneToday ? "text-faint line-through" : "font-medium"}`}>{h.name}</span>
                  {s.streak > 0 && <Badge tone={s.streak >= 7 ? "terracotta" : "neutral"}><Flame size={10} />{s.streak}</Badge>}
                  {h.frequency === "weekly" && <span className="tnum text-xs text-muted">{s.weekDone}/{h.targetPerWeek}</span>}
                </li>))}</ul>
            )}
          </Section>

          {(() => {
            const rules = data.rules.filter((r) => r.active && r.days.includes(new Date().getDay()));
            if (!rules.length) return null;
            return (
              <Section title="Personal system" action={<Link href="/rules" className="text-xs font-medium text-forest hover:underline">Rules</Link>}>
                <ul>{rules.map((r) => {
                  const log = data.ruleLogs.find((l) => l.ruleId === r.id && l.date === today);
                  return (
                    <li key={r.id} className="flex items-center gap-3 border-b border-line py-2.5 last:border-0">
                      <Checkbox checked={!!log} onChange={() => (log ? del("ruleLogs", log.id) : put("ruleLogs", { ruleId: r.id, date: today }))} label={`Mark "${r.title}" kept today`} />
                      <span className={`flex-1 text-sm ${log ? "text-faint line-through" : ""}`}>{r.title}</span>
                      {r.time && <span className="tnum text-xs text-muted">{fmtTime(r.time)}</span>}
                    </li>
                  );
                })}</ul>
              </Section>
            );
          })()}

          <Section title="Reminders">
            <ul>{remindersToday.map((r) => (
              <li key={r.id} className="flex items-center gap-3 border-b border-line py-2 last:border-0">
                <Checkbox checked={r.done} onChange={(v) => put("reminders", { ...r, done: v })} label={`Mark ${r.title} done`} />
                <span className={`flex-1 text-sm ${r.done ? "text-faint line-through" : ""}`}>{r.title}</span>
                <span className={`tnum text-xs ${r.date < today && !r.done ? "font-semibold text-terracotta-deep" : "text-muted"}`}>{r.date < today ? fmtShort(r.date) : r.time ? fmtTime(r.time) : ""}</span>
              </li>))}</ul>
            <form className="mt-2 flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); addReminder(); }}><Input aria-label="New reminder for today" value={rem} onChange={(e) => setRem(e.target.value)} placeholder="Remind me today to…" /><Button variant="secondary" type="submit" aria-label="Add reminder" icon={Plus} className="sm:shrink-0" /></form>
          </Section>

          <Section title="Life balance" note="last 7 days" action={<Link href="/review" className="text-xs font-medium text-forest hover:underline">Weekly review</Link>}>
            <div className="flex justify-center"><Radar axes={balance.map((b) => ({ label: AREAS.find((a) => a.key === b.area)!.label, value: b.score, color: AREAS.find((a) => a.key === b.area)!.color }))} size={250} /></div>
            <ul className="mt-2 space-y-2.5">{balance.map((b) => { const a = AREAS.find((x) => x.key === b.area)!; return (
              <li key={b.area}><div className="mb-1 flex items-baseline justify-between text-sm"><span className="font-medium">{a.label}</span><span className="tnum text-xs text-muted">{b.score === null ? "No data" : `${b.score}%`}</span></div><Progress value={b.score ?? 0} color={a.color} label={`${a.label} balance`} /><p className="mt-0.5 text-xs text-muted">{b.detail}</p></li>); })}</ul>
          </Section>

          <Section title="This month" action={<Link href="/money" className="text-xs font-medium text-forest hover:underline">Money</Link>}>
            {data.transactions.length === 0 ? <p className="text-sm text-muted">Record an expense to see your month take shape.</p> : (
              <div className="grid grid-cols-2 gap-4"><div><p className="eyebrow">Spent</p><p className="tnum font-display text-xl font-bold">{money(monthSpent.expense, profile.currency)}</p></div><div><p className="eyebrow">Income</p><p className="tnum font-display text-xl font-bold">{money(monthSpent.income, profile.currency)}</p></div>
                {monthSpent.budgets.length > 0 && <p className="col-span-2 text-xs text-muted">{monthSpent.budgets.filter((b) => b.spent > b.limit).length === 0 ? "All budgets on track." : `Over budget: ${monthSpent.budgets.filter((b) => b.spent > b.limit).map((b) => catName(data.categories, b.categoryId)).join(", ")}.`}</p>}</div>
            )}
          </Section>
        </aside>
      </div>
      <TaskDialog open={!!editing} onClose={() => setEditing(null)} task={editing} />
    </>
  );
}
