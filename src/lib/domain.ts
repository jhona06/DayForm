import type { CalEvent, Category, Collections, Goal, Habit, HabitLog, LifeArea, Profile, Task } from "./types";
import { addDays, diffDays, dow, fmtShort, inRange, monthKey, monthRange, nextOccurrence, nowTime, occursOn, startOfWeek, timeToMin, todayISO, weekDays } from "./dates";
import { PALETTE, pct, recolorLegacy, sum } from "./utils";

export const DEFAULT_ACTIVITY_TYPES = ["Gym", "Yoga", "Cardio", "Walking", "Running", "Cycling", "Swimming", "Stretching"];

export const defaultProfile = (name: string): Profile => ({
  id: "me",
  name,
  onboarded: true,
  currency: "USD",
  weekStartsOn: 1,
  focusMinutes: 25,
  breakMinutes: 5,
  weeklyWorkoutGoalMin: 150,
  activityTypes: DEFAULT_ACTIVITY_TYPES,
  dismissedNotifications: [],
});

const cat = (name: string, scope: Category["scope"], color: string): Omit<Category, "id"> & { id: string } => ({
  id: `cat-${scope}-${name.toLowerCase().replace(/[^a-z]+/g, "-")}`,
  name,
  scope,
  color,
});
export const defaultCategories = (): Category[] => [
  cat("Work", "task", PALETTE[0]), cat("Personal", "task", PALETTE[1]), cat("Errands", "task", PALETTE[2]), cat("Learning", "task", PALETTE[3]),
  cat("Housing", "expense", PALETTE[0]), cat("Groceries", "expense", PALETTE[3]), cat("Transport", "expense", PALETTE[5]), cat("Dining out", "expense", PALETTE[1]),
  cat("Health", "expense", PALETTE[4]), cat("Entertainment", "expense", PALETTE[2]), cat("Subscriptions", "expense", PALETTE[6]), cat("Other", "expense", PALETTE[7]),
  cat("Salary", "income", PALETTE[0]), cat("Freelance", "income", PALETTE[3]), cat("Other income", "income", PALETTE[2]),
  cat("Produce", "grocery", PALETTE[3]), cat("Dairy & eggs", "grocery", PALETTE[2]), cat("Pantry", "grocery", PALETTE[7]), cat("Meat & fish", "grocery", PALETTE[1]), cat("Household", "grocery", PALETTE[6]),
  cat("Health", "rule", PALETTE[0]), cat("Focus", "rule", PALETTE[6]), cat("Relationships", "rule", PALETTE[1]), cat("Money", "rule", PALETTE[2]),
];

export const AREAS: { key: LifeArea; label: string; color: string }[] = [
  { key: "work", label: "Work", color: "#7C3336" },
  { key: "fitness", label: "Fitness", color: "#D68C70" },
  { key: "selfcare", label: "Self-care", color: "#C47A72" },
  { key: "finance", label: "Finances", color: "#C9A55F" },
  { key: "growth", label: "Growth", color: "#4F7A8A" },
];

/* ---------- agenda ---------- */
export type AgendaKind = "event" | "task" | "workout" | "routine" | "bill" | "reminder" | "meal";
export interface AgendaItem {
  key: string;
  kind: AgendaKind;
  id: string;
  title: string;
  date: string;
  time?: string;
  endTime?: string;
  allDay?: boolean;
  color: string;
  done?: boolean;
  sub?: string;
}

export function eventOccurs(e: CalEvent, day: string) {
  if (e.exceptions?.includes(day)) return false;
  return occursOn(e.date, e.recurrence, day);
}

export function agendaFor(day: string, d: Collections): AgendaItem[] {
  const out: AgendaItem[] = [];
  const dowN = dow(day);
  for (const e of d.events) {
    if (eventOccurs(e, day))
      out.push({ key: `e-${e.id}-${day}`, kind: "event", id: e.id, title: e.title, date: day, time: e.allDay ? undefined : e.startTime, endTime: e.allDay ? undefined : e.endTime, allDay: e.allDay, color: recolorLegacy(e.color), sub: e.location });
  }
  for (const t of d.tasks) {
    if (t.archived || !t.due || t.due !== day) continue;
    out.push({ key: `t-${t.id}`, kind: "task", id: t.id, title: t.title, date: day, time: t.dueTime, color: t.priority === "high" ? "#D68C70" : "#7C3336", done: t.status === "done", sub: t.priority + " priority" });
  }
  for (const w of d.workouts) {
    if (w.date === day) out.push({ key: `w-${w.id}`, kind: "workout", id: w.id, title: w.title, date: day, time: w.time, color: "#B5683F", done: w.status === "done", sub: `${w.type} · ${w.minutes} min` });
  }
  for (const r of d.routines) {
    if (r.archived || !r.days.includes(dowN)) continue;
    const log = d.routineLogs.find((l) => l.routineId === r.id && l.date === day);
    out.push({ key: `r-${r.id}-${day}`, kind: "routine", id: r.id, title: r.name, date: day, time: r.time, color: "#C47A72", done: !!log && r.steps.length > 0 && r.steps.every((s) => log.stepIds.includes(s.id)), sub: `${r.steps.length} steps` });
  }
  for (const b of d.recurring) {
    if (b.active && b.nextDate === day && b.kind !== "income")
      out.push({ key: `b-${b.id}`, kind: "bill", id: b.id, title: b.name, date: day, allDay: true, color: "#C9A55F", sub: `${b.kind} due` });
  }
  for (const r of d.reminders) {
    if (r.date === day) out.push({ key: `rm-${r.id}`, kind: "reminder", id: r.id, title: r.title, date: day, time: r.time, color: "#4F7A8A", done: r.done });
  }
  for (const m of d.mealPlan) {
    if (m.date === day) out.push({ key: `m-${m.id}`, kind: "meal", id: m.id, title: m.title, date: day, allDay: true, color: "#8B8A6B", sub: m.slot });
  }
  return out.sort((a, b) => (a.time ?? (a.allDay ? "00:00" : "99:99")).localeCompare(b.time ?? (b.allDay ? "00:00" : "99:99")));
}

/* ---------- tasks ---------- */
export function completeTask(t: Task): { updated: Task; spawned?: Task } {
  const done: Task = { ...t, status: "done", completedAt: new Date().toISOString(), subtasks: t.subtasks.map((s) => ({ ...s, done: true })) };
  if (t.recurrence !== "none" && t.due) {
    const next = nextOccurrence(t.due, t.recurrence);
    return {
      updated: done,
      spawned: { ...t, id: "", status: "todo", completedAt: undefined, due: next, subtasks: t.subtasks.map((s) => ({ ...s, done: false })), demo: false },
    };
  }
  return { updated: done };
}
export const isOverdue = (t: Task, today = todayISO()) => t.status !== "done" && !t.archived && !!t.due && t.due < today;
export const taskProgress = (t: Task) => (t.status === "done" ? 100 : t.subtasks.length ? pct(t.subtasks.filter((s) => s.done).length, t.subtasks.length) : 0);

/* ---------- habits ---------- */
export function habitScheduledOn(h: Habit, day: string) {
  if (h.frequency === "weekly") return true;
  return h.days.length === 0 || h.days.includes(dow(day));
}
export function habitStats(h: Habit, logs: HabitLog[], today = todayISO(), weekStartsOn: 0 | 1 = 1) {
  const mine = new Set(logs.filter((l) => l.habitId === h.id).map((l) => l.date));
  const created = h.createdAt ? h.createdAt.slice(0, 10) : addDays(today, -365);
  let streak = 0;
  let best = 0;
  if (h.frequency === "daily") {
    let run = 0;
    let cursor = addDays(today, -400);
    for (; cursor <= today; cursor = addDays(cursor, 1)) {
      if (!habitScheduledOn(h, cursor)) continue;
      if (mine.has(cursor)) { run++; best = Math.max(best, run); }
      else if (cursor !== today) run = 0;
    }
    streak = run;
  } else {
    let run = 0;
    let w = startOfWeek(addDays(today, -7 * 60), weekStartsOn);
    const curW = startOfWeek(today, weekStartsOn);
    for (; w <= curW; w = addDays(w, 7)) {
      const n = weekDays(w, weekStartsOn).filter((d) => mine.has(d)).length;
      if (n >= h.targetPerWeek) { run++; best = Math.max(best, run); }
      else if (w !== curW) run = 0;
    }
    streak = run;
  }
  const wkDays = weekDays(today, weekStartsOn);
  const weekDone = wkDays.filter((d) => mine.has(d)).length;
  const weekTarget = h.frequency === "weekly" ? h.targetPerWeek : wkDays.filter((d) => habitScheduledOn(h, d)).length;
  const start = created > addDays(today, -29) ? created : addDays(today, -29);
  let sched = 0, did = 0;
  for (let d = start; d <= today; d = addDays(d, 1)) {
    if (h.frequency === "daily") { if (habitScheduledOn(h, d)) { sched++; if (mine.has(d)) did++; } }
    else if (mine.has(d)) did++;
  }
  const rate30 = h.frequency === "daily" ? pct(did, sched) : pct(did, Math.max(1, Math.ceil(((diffDays(today, start) + 1) / 7) * h.targetPerWeek)));
  return { streak, best, weekDone, weekTarget, rate30, total: mine.size, doneToday: mine.has(today), logs: mine };
}

export function goalProgress(g: Goal, tasks: Task[]) {
  const linked = tasks.filter((t) => t.goalId === g.id && !t.archived);
  const items = g.milestones.length + linked.length;
  const done = g.milestones.filter((m) => m.done).length + linked.filter((t) => t.status === "done").length;
  return { done, items, pct: g.completedAt ? 100 : pct(done, items), linked };
}

/* ---------- money ---------- */
export function monthSummary(d: Collections, key: string) {
  const [a, b] = monthRange(key);
  const tx = d.transactions.filter((t) => inRange(t.date, a, b));
  const income = sum(tx.filter((t) => t.type === "income").map((t) => t.amount));
  const expense = sum(tx.filter((t) => t.type === "expense").map((t) => t.amount));
  const byCat: Record<string, number> = {};
  tx.filter((t) => t.type === "expense").forEach((t) => (byCat[t.categoryId ?? "none"] = (byCat[t.categoryId ?? "none"] ?? 0) + t.amount));
  const budgets = d.budgets.map((bd) => ({ ...bd, spent: byCat[bd.categoryId] ?? 0 }));
  return { tx, income, expense, net: income - expense, byCat, budgets };
}
export function recurringMonthly(r: { amount: number; frequency: string }) {
  return r.frequency === "weekly" ? (r.amount * 52) / 12 : r.frequency === "yearly" ? r.amount / 12 : r.amount;
}

/* ---------- balance ---------- */
export interface AreaScore { area: LifeArea; score: number | null; detail: string }
export function lifeBalance(d: Collections, profile: Profile, today = todayISO()): AreaScore[] {
  const from = addDays(today, -6);
  const win = (s?: string) => !!s && inRange(s, from, today);
  const done = d.tasks.filter((t) => t.status === "done" && win(t.completedAt?.slice(0, 10))).length;
  const missed = d.tasks.filter((t) => t.status !== "done" && !t.archived && t.due && inRange(t.due, from, today)).length;
  const work = done + missed === 0 ? null : pct(done, done + missed);

  const mins = sum(d.workouts.filter((w) => w.status === "done" && win(w.date)).map((w) => w.minutes));
  const fitness = d.workouts.length === 0 && d.fitnessGoals.length === 0 ? null : pct(mins, profile.weeklyWorkoutGoalMin);

  let sched = 0, stepsDone = 0;
  for (let day = from; day <= today; day = addDays(day, 1)) {
    for (const r of d.routines) {
      if (r.archived || !r.days.includes(dow(day))) continue;
      sched += r.steps.length;
      const log = d.routineLogs.find((l) => l.routineId === r.id && l.date === day);
      stepsDone += log ? log.stepIds.filter((id) => r.steps.some((s) => s.id === id)).length : 0;
    }
  }
  const selfcare = sched === 0 ? null : pct(stepsDone, sched);

  const ms = monthSummary(d, monthKey(today));
  let finance: number | null = null;
  if (ms.budgets.length) finance = pct(ms.budgets.filter((b) => b.spent <= b.limit).length, ms.budgets.length);
  else if (ms.income > 0) finance = pct(ms.net, ms.income * 0.2 || 1);

  const parts: number[] = [];
  const hs = d.habits.filter((h) => !h.archived).map((h) => habitStats(h, d.habitLogs, today, profile.weekStartsOn).rate30);
  if (hs.length) parts.push(Math.round(sum(hs) / hs.length));
  const gs = d.goals.filter((g) => !g.archived);
  if (gs.length) parts.push(Math.round(sum(gs.map((g) => goalProgress(g, d.tasks).pct)) / gs.length));
  const growth = parts.length ? Math.round(sum(parts) / parts.length) : null;

  return [
    { area: "work", score: work, detail: work === null ? "No tasks due this week" : `${done} done, ${missed} still open from the last 7 days` },
    { area: "fitness", score: fitness, detail: fitness === null ? "No workouts logged yet" : `${mins} of ${profile.weeklyWorkoutGoalMin} active minutes` },
    { area: "selfcare", score: selfcare, detail: selfcare === null ? "No routines scheduled" : `${stepsDone} of ${sched} routine steps` },
    { area: "finance", score: finance, detail: finance === null ? "Add budgets or income" : ms.budgets.length ? `${ms.budgets.filter((b) => b.spent <= b.limit).length} of ${ms.budgets.length} budgets on track` : "Savings rate this month" },
    { area: "growth", score: growth, detail: growth === null ? "Add habits or goals" : `Habit consistency and goal progress` },
  ];
}

/* ---------- notifications ---------- */
export interface Notice { id: string; kind: "task" | "reminder" | "event" | "bill" | "product" | "budget"; title: string; detail: string; href: string; tone: "alert" | "info" }
export function notifications(d: Collections, today = todayISO(), time = nowTime()): Notice[] {
  const out: Notice[] = [];
  for (const t of d.tasks) {
    if (t.archived || t.status === "done" || !t.due) continue;
    if (t.due < today) out.push({ id: `task-over-${t.id}-${today}`, kind: "task", title: t.title, detail: `Overdue since ${fmtShort(t.due)}`, href: `/work?open=${t.id}`, tone: "alert" });
    else if (t.due === today) out.push({ id: `task-due-${t.id}-${today}`, kind: "task", title: t.title, detail: "Due today", href: `/work?open=${t.id}`, tone: "info" });
  }
  for (const r of d.reminders) {
    if (r.done) continue;
    if (r.date < today || (r.date === today && (!r.time || r.time <= time)))
      out.push({ id: `rem-${r.id}-${today}`, kind: "reminder", title: r.title, detail: r.date < today ? `Was due ${fmtShort(r.date)}` : r.time ? `Reminder for ${r.time}` : "Reminder today", href: "/", tone: "info" });
  }
  for (const e of d.events) {
    if (e.reminder < 0 || e.allDay || !eventOccurs(e, today)) continue;
    const start = timeToMin(e.startTime), now = timeToMin(time);
    if (now >= start - e.reminder && now < start)
      out.push({ id: `ev-${e.id}-${today}`, kind: "event", title: e.title, detail: `Starts in ${start - now} min`, href: "/calendar", tone: "info" });
  }
  for (const b of d.recurring) {
    if (!b.active || b.kind === "income") continue;
    const days = diffDays(b.nextDate, today);
    if (days <= 3) out.push({ id: `bill-${b.id}-${b.nextDate}`, kind: "bill", title: b.name, detail: days < 0 ? `Overdue by ${-days}d` : days === 0 ? "Due today" : `Due in ${days}d`, href: "/money", tone: days <= 0 ? "alert" : "info" });
  }
  for (const p of d.products) {
    if (!p.expiresOn) continue;
    const days = diffDays(p.expiresOn, today);
    if (days <= 30) out.push({ id: `prod-${p.id}-${p.expiresOn}`, kind: "product", title: p.name, detail: days < 0 ? "Expired" : `Expires in ${days}d`, href: "/self-care", tone: days < 0 ? "alert" : "info" });
  }
  const ms = monthSummary(d, monthKey(today));
  const cats = new Map(d.categories.map((c) => [c.id, c.name]));
  for (const b of ms.budgets) {
    if (b.limit > 0 && b.spent / b.limit >= 0.9)
      out.push({ id: `bud-${b.id}-${monthKey(today)}-${b.spent >= b.limit ? "over" : "near"}`, kind: "budget", title: `${cats.get(b.categoryId) ?? "Budget"} budget`, detail: b.spent >= b.limit ? "Over budget this month" : "90% of budget used", href: "/money", tone: b.spent >= b.limit ? "alert" : "info" });
  }
  const dismissed = new Set(d.profile[0]?.dismissedNotifications ?? []);
  return out.filter((n) => !dismissed.has(n.id));
}

export const catName = (cats: Category[], id?: string) => cats.find((c) => c.id === id)?.name ?? "Uncategorised";
export const catColor = (cats: Category[], id?: string) => recolorLegacy(cats.find((c) => c.id === id)?.color ?? "#8B8A6B");
