"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Archive, CalendarDays, ChevronLeft, ChevronRight, Columns3, FolderKanban, List, ListTodo, Pencil, Plus, Repeat, Search, Timer, Trash2 } from "lucide-react";
import { useStore, useProfile } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { useApp } from "@/components/shell/app-context";
import { Badge, Button, Checkbox, ColorPicker, ConfirmDialog, Dialog, Empty, Field, IconButton, Input, PageHeader, Progress, Section, Segmented, Select, Stat, Tabs, Textarea } from "@/components/ui/kit";
import { BarChart, Donut } from "@/components/charts/charts";
import { TaskDialog } from "./task-dialog";
import { useActions } from "@/modules/shared/hooks";
import { addDays, addMonths, fmtMonth, fmtShort, monthGrid, relativeDay, startOfWeek, todayISO } from "@/lib/dates";
import { catColor, catName, isOverdue, taskProgress } from "@/lib/domain";
import { cn, PALETTE, pct, plural, sum } from "@/lib/utils";
import type { Priority, Project, Task, TaskStatus } from "@/lib/types";

const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
const STATUS: { key: TaskStatus; label: string }[] = [{ key: "todo", label: "To do" }, { key: "doing", label: "In progress" }, { key: "done", label: "Done" }];

export function PriorityDot({ p }: { p: Priority }) {
  return <span title={`${p} priority`} className={cn("inline-block h-2 w-2 rounded-full", p === "high" ? "bg-terracotta-deep" : p === "medium" ? "bg-sand-deep" : "bg-faint")} />;
}

export function TaskRow({ t, onOpen, compact }: { t: Task; onOpen: (t: Task) => void; compact?: boolean }) {
  const { data } = useStore();
  const { startFocus } = useApp();
  const { setTaskDone } = useActions();
  const project = data.projects.find((p) => p.id === t.projectId);
  const over = isOverdue(t);
  return (
    <div className="group flex items-center gap-3 border-b border-line px-1 py-2.5 last:border-0 hover:bg-sage-soft/60">
      <Checkbox checked={t.status === "done"} onChange={(v) => setTaskDone(t, v)} label={`Mark ${t.title} ${t.status === "done" ? "not done" : "done"}`} />
      <button className="min-w-0 flex-1 text-left" onClick={() => onOpen(t)}>
        <span className={cn("block truncate text-sm font-medium", t.status === "done" && "text-faint line-through")}>{t.title}</span>
        {!compact && (
          <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted">
            {project && <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm" style={{ background: project.color }} />{project.name}</span>}
            {t.categoryId && <span>{catName(data.categories, t.categoryId)}</span>}
            {t.subtasks.length > 0 && <span className="tnum">{t.subtasks.filter((s) => s.done).length}/{t.subtasks.length} subtasks</span>}
            {t.recurrence !== "none" && <span className="flex items-center gap-1"><Repeat size={11} />{t.recurrence}</span>}
            {t.status === "doing" && <Badge tone="sand">In progress</Badge>}
          </span>
        )}
      </button>
      <PriorityDot p={t.priority} />
      {t.due && <span className={cn("tnum max-w-[4.75rem] shrink-0 text-right text-xs sm:w-20", over ? "font-semibold text-terracotta-deep" : "text-muted")}>{over && <AlertCircle size={11} className="mr-1 inline -mt-0.5" />}{relativeDay(t.due)}</span>}
      {t.status !== "done" && <IconButton icon={Timer} label={`Focus on ${t.title}`} size={15} className="hover-reveal opacity-0 focus:opacity-100 group-hover:opacity-100" onClick={() => startFocus(t.id)} />}
    </div>
  );
}

type Filters = { q: string; project: string; priority: string; category: string; status: string; sort: string; archived: boolean };

export function WorkModule() {
  const { data } = useStore();
  const { profile } = useProfile();
  const router = useRouter();
  const params = useSearchParams();
  const { setTaskStatus } = useActions();
  const [tab, setTab] = useState<"tasks" | "projects" | "focus">("tasks");
  const [view, setView] = useState<"list" | "board" | "calendar">("list");
  const [editing, setEditing] = useState<Task | null>(null);
  const [creating, setCreating] = useState<Partial<Task> | null>(null);
  const [projectDlg, setProjectDlg] = useState<Project | "new" | null>(null);
  const [f, setF] = useState<Filters>({ q: "", project: "", priority: "", category: "", status: "open", sort: "due", archived: false });

  useEffect(() => {
    const id = params.get("open");
    if (id) { const t = data.tasks.find((x) => x.id === id); if (t) { setEditing(t); router.replace("/work"); } }
  }, [params, data.tasks, router]);

  const filtered = useMemo(() => {
    const q = f.q.toLowerCase();
    const list = data.tasks.filter((t) =>
      !!t.archived === f.archived &&
      (!q || t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)) &&
      (!f.project || (f.project === "none" ? !t.projectId : t.projectId === f.project)) &&
      (!f.priority || t.priority === f.priority) && (!f.category || t.categoryId === f.category) &&
      (f.status === "all" || (f.status === "open" ? t.status !== "done" : t.status === f.status)));
    const cmp: Record<string, (a: Task, b: Task) => number> = {
      due: (a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999") || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority],
      priority: (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || (a.due ?? "9999").localeCompare(b.due ?? "9999"),
      title: (a, b) => a.title.localeCompare(b.title),
      created: (a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""),
    };
    return [...list].sort(cmp[f.sort]);
  }, [data.tasks, f]);

  const today = todayISO();
  const open = data.tasks.filter((t) => t.status !== "done" && !t.archived);
  const filterActive = f.q || f.project || f.priority || f.category || f.status !== "open" || f.archived;

  return (
    <>
      <PageHeader eyebrow="Work & productivity" title="Projects and tasks" subtitle="Plan the work, see what is slipping, and protect time to finish it."
        actions={<><Button variant="secondary" icon={FolderKanban} onClick={() => setProjectDlg("new")}>New project</Button><Button icon={Plus} onClick={() => setCreating({})}>New task</Button></>} />
      <div className="mb-6 grid grid-cols-2 gap-6 border-y border-line py-4 sm:grid-cols-4">
        <Stat label="Open tasks" value={open.length} sub={`${open.filter((t) => t.due === today).length} due today`} />
        <Stat label="Overdue" value={open.filter((t) => isOverdue(t)).length} tone={open.some((t) => isOverdue(t)) ? "warn" : undefined} sub="need attention" />
        <Stat label="Done this week" value={data.tasks.filter((t) => t.completedAt && t.completedAt.slice(0, 10) >= startOfWeek(today, profile.weekStartsOn)).length} sub="since week start" />
        <Stat label="Focus this week" value={`${sum(data.focusSessions.filter((s) => s.date >= startOfWeek(today, profile.weekStartsOn)).map((s) => s.minutes))}m`} sub={plural(data.focusSessions.length, "session") + " all time"} />
      </div>
      <Tabs value={tab} onChange={setTab} options={[{ value: "tasks", label: "Tasks", count: open.length }, { value: "projects", label: "Projects", count: data.projects.filter((p) => !p.archived).length }, { value: "focus", label: "Focus & analytics" }]} />

      {tab === "tasks" && (
        <div className="mt-5">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative w-full sm:min-w-48 sm:max-w-xs sm:flex-1">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
              <Input aria-label="Filter tasks" placeholder="Filter tasks" className="pl-8" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:contents">
            <Select aria-label="Project filter" className="w-full sm:w-auto" value={f.project} onChange={(e) => setF({ ...f, project: e.target.value })}><option value="">All projects</option><option value="none">No project</option>{data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>
            <Select aria-label="Priority filter" className="w-full sm:w-auto" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}><option value="">Any priority</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></Select>
            <Select aria-label="Category filter" className="w-full sm:w-auto" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}><option value="">All categories</option>{data.categories.filter((c) => c.scope === "task").map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
            <Select aria-label="Status filter" className="w-full sm:w-auto" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}><option value="open">Open</option><option value="all">All</option><option value="todo">To do</option><option value="doing">In progress</option><option value="done">Done</option></Select>
            <Select aria-label="Sort tasks" className="w-full sm:w-auto" value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value })}><option value="due">Sort: due date</option><option value="priority">Sort: priority</option><option value="title">Sort: title</option><option value="created">Sort: newest</option></Select>
            </div>
            <div className="flex flex-wrap items-center gap-2">
            <Button variant={f.archived ? "primary" : "ghost"} size="sm" icon={Archive} onClick={() => setF({ ...f, archived: !f.archived })}>Archived</Button>
            {filterActive && <Button variant="ghost" size="sm" onClick={() => setF({ q: "", project: "", priority: "", category: "", status: "open", sort: f.sort, archived: false })}>Clear filters</Button>}
            <div className="sm:ml-auto"><Segmented label="View" value={view} onChange={setView} options={[{ value: "list", label: "List", icon: List }, { value: "board", label: "Board", icon: Columns3 }, { value: "calendar", label: "Calendar", icon: CalendarDays }]} /></div>
            </div>
          </div>
          {view === "list" && (
            filtered.length === 0 ? (
              <Empty icon={ListTodo} title={data.tasks.length === 0 ? "No tasks yet" : "No tasks match"} body={data.tasks.length === 0 ? "Capture the first thing on your mind. Add a due date and it appears on your calendar and Today view." : "Try clearing a filter or searching for something else."} action={<Button icon={Plus} onClick={() => setCreating({})}>New task</Button>} />
            ) : <ListView tasks={filtered} onOpen={setEditing} grouped={f.sort === "due" && !f.archived} />
          )}
          {view === "board" && <Board tasks={filtered.filter((t) => !t.archived)} onOpen={setEditing} onMove={setTaskStatus} onAdd={(s) => setCreating({ status: s })} />}
          {view === "calendar" && <TaskCalendar tasks={filtered} onOpen={setEditing} onAdd={(d) => setCreating({ due: d })} weekStartsOn={profile.weekStartsOn} />}
        </div>
      )}
      {tab === "projects" && (
        <ProjectsView onEdit={(p) => setProjectDlg(p)} onNew={() => setProjectDlg("new")} onFilter={(id) => { setF({ ...f, project: id }); setTab("tasks"); }} />
      )}
      {tab === "focus" && <Analytics />}

      <TaskDialog open={!!editing || !!creating} onClose={() => { setEditing(null); setCreating(null); }} task={editing} defaults={creating ?? undefined} />
      <ProjectDialog target={projectDlg} onClose={() => setProjectDlg(null)} />
    </>
  );
}

function ListView({ tasks, onOpen, grouped }: { tasks: Task[]; onOpen: (t: Task) => void; grouped: boolean }) {
  const today = todayISO();
  if (!grouped) return <div>{tasks.map((t) => <TaskRow key={t.id} t={t} onOpen={onOpen} />)}</div>;
  const groups: { label: string; tone?: boolean; items: Task[] }[] = [
    { label: "Overdue", tone: true, items: tasks.filter((t) => t.status !== "done" && t.due && t.due < today) },
    { label: "Today", items: tasks.filter((t) => t.status !== "done" && t.due === today) },
    { label: "Next 7 days", items: tasks.filter((t) => t.status !== "done" && t.due && t.due > today && t.due <= addDays(today, 7)) },
    { label: "Later", items: tasks.filter((t) => t.status !== "done" && t.due && t.due > addDays(today, 7)) },
    { label: "No date", items: tasks.filter((t) => t.status !== "done" && !t.due) },
    { label: "Completed", items: tasks.filter((t) => t.status === "done") },
  ].filter((g) => g.items.length);
  return (
    <div className="space-y-6">
      {groups.map((g) => (
        <section key={g.label}>
          <h3 className={cn("eyebrow mb-1 flex items-center gap-2", g.tone && "!text-terracotta-deep")}>{g.label}<span className="tnum font-normal text-faint">{g.items.length}</span></h3>
          {g.items.map((t) => <TaskRow key={t.id} t={t} onOpen={onOpen} />)}
        </section>
      ))}
    </div>
  );
}

function Board({ tasks, onOpen, onMove, onAdd }: { tasks: Task[]; onOpen: (t: Task) => void; onMove: (t: Task, s: TaskStatus) => void; onAdd: (s: TaskStatus) => void }) {
  const { data } = useStore();
  const [over, setOver] = useState<TaskStatus | null>(null);
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {STATUS.map((col) => {
        const items = tasks.filter((t) => t.status === col.key);
        return (
          <div key={col.key} onDragOver={(e) => { e.preventDefault(); setOver(col.key); }} onDragLeave={() => setOver(null)}
            onDrop={(e) => { e.preventDefault(); setOver(null); const t = data.tasks.find((x) => x.id === e.dataTransfer.getData("text/plain")); if (t && t.status !== col.key) onMove(t, col.key); }}
            className={cn("min-h-64 rounded-lg border p-3 transition-colors", over === col.key ? "border-forest bg-sage-soft" : "border-line bg-paper/60")} aria-label={`${col.label} column`}>
            <div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-semibold">{col.label} <span className="tnum ml-1 text-xs font-normal text-faint">{items.length}</span></h3><IconButton icon={Plus} label={`Add task to ${col.label}`} size={15} onClick={() => onAdd(col.key)} /></div>
            <div className="space-y-2">
              {items.map((t) => {
                const proj = data.projects.find((p) => p.id === t.projectId);
                return (
                  <div key={t.id} draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", t.id)} onClick={() => onOpen(t)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onOpen(t)}
                    className="cursor-grab rounded-md border border-line bg-ivory p-3 hover:border-forest active:cursor-grabbing" style={{ borderLeft: `3px solid ${proj?.color ?? "var(--color-line-strong)"}` }}>
                    <p className={cn("text-sm font-medium", t.status === "done" && "text-faint line-through")}>{t.title}</p>
                    <div className="mt-2 flex items-center gap-2 text-xs text-muted"><PriorityDot p={t.priority} />{t.due && <span className={cn(isOverdue(t) && "font-semibold text-terracotta-deep")}>{relativeDay(t.due)}</span>}{t.subtasks.length > 0 && <span className="tnum ml-auto">{t.subtasks.filter((s) => s.done).length}/{t.subtasks.length}</span>}</div>
                  </div>
                );
              })}
              {items.length === 0 && <p className="py-6 text-center text-xs text-faint">Drop tasks here</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function TaskCalendar({ tasks, onOpen, onAdd, weekStartsOn }: { tasks: Task[]; onOpen: (t: Task) => void; onAdd: (d: string) => void; weekStartsOn: 0 | 1 }) {
  const { data, put } = useStore();
  const { toast } = useToast();
  const [anchor, setAnchor] = useState(todayISO());
  const days = monthGrid(anchor, weekStartsOn);
  const today = todayISO();
  const names = weekStartsOn === 1 ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const undated = tasks.filter((t) => !t.due && t.status !== "done").length;
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2"><IconButton icon={ChevronLeft} label="Previous month" onClick={() => setAnchor(addMonths(anchor, -1))} /><h3 className="min-w-0 flex-1 text-center text-base font-semibold sm:min-w-36 sm:flex-none">{fmtMonth(anchor)}</h3><IconButton icon={ChevronRight} label="Next month" onClick={() => setAnchor(addMonths(anchor, 1))} /><Button variant="ghost" size="sm" onClick={() => setAnchor(today)}>Today</Button>
        <span className="w-full text-xs text-muted sm:ml-auto sm:w-auto">Tap a day to add a task{undated ? ` · ${undated} without a date` : ""}</span></div>
      <div className="grid grid-cols-7 border-l border-t border-line text-xs">
        {names.map((n) => <div key={n} className="border-b border-r border-line bg-paper px-1 py-1.5 text-center font-semibold text-muted sm:px-2 sm:text-left"><span className="sm:hidden">{n[0]}</span><span className="hidden sm:inline">{n}</span></div>)}
        {days.map((d) => {
          const items = tasks.filter((t) => t.due === d);
          const inMonth = d.slice(0, 7) === anchor.slice(0, 7);
          return (
            <div key={d} onClick={() => onAdd(d)} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const t = data.tasks.find((x) => x.id === e.dataTransfer.getData("text/plain")); if (t && t.due !== d) { put("tasks", { ...t, due: d }); toast(`Moved to ${fmtShort(d)}`); } }}
              className={cn("group min-h-24 cursor-pointer border-b border-r border-line p-1", !inMonth && "bg-paper/50 text-faint", d === today && "bg-sage-soft")}>
              <div className="flex items-center justify-between"><span className={cn("tnum flex h-5 w-5 items-center justify-center rounded-full text-[11px]", d === today && "bg-forest font-bold text-ivory")}>{Number(d.slice(8))}</span>
                <button aria-label={`Add task on ${d}`} className="hover-reveal rounded p-1 text-faint opacity-0 hover:bg-sage group-hover:opacity-100 focus:opacity-100 sm:opacity-0" onClick={(e) => { e.stopPropagation(); onAdd(d); }}><Plus size={12} /></button></div>
              <div className="mt-0.5 space-y-0.5">
                {items.slice(0, 3).map((t) => <button key={t.id} draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", t.id)} onClick={(e) => { e.stopPropagation(); onOpen(t); }} className={cn("block w-full truncate rounded px-1.5 py-0.5 text-left text-[11px] font-medium", t.status === "done" ? "bg-line text-muted line-through" : t.priority === "high" ? "bg-[#f6ddd2] text-terracotta-deep" : "bg-sage text-forest-deep")}>{t.title}</button>)}
                {items.length > 3 && <p className="px-1 text-[11px] text-muted">+{items.length - 3} more</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ProjectsView({ onEdit, onNew, onFilter }: { onEdit: (p: Project) => void; onNew: () => void; onFilter: (id: string) => void }) {
  const { data } = useStore();
  const [showArchived, setShowArchived] = useState(false);
  const list = data.projects.filter((p) => !!p.archived === showArchived);
  return (
    <div className="mt-5">
      <div className="mb-4 flex justify-end"><Button variant="ghost" size="sm" icon={Archive} onClick={() => setShowArchived(!showArchived)}>{showArchived ? "Show active" : "Show archived"}</Button></div>
      {list.length === 0 ? <Empty icon={FolderKanban} title={showArchived ? "No archived projects" : "No projects yet"} body="Projects group tasks toward an outcome and track progress against a deadline." action={!showArchived && <Button icon={Plus} onClick={onNew}>New project</Button>} /> : (
        <div className="grid gap-x-8 gap-y-2 md:grid-cols-2">
          {list.map((p) => {
            const ts = data.tasks.filter((t) => t.projectId === p.id && !t.archived);
            const done = ts.filter((t) => t.status === "done").length;
            const overdue = ts.filter((t) => isOverdue(t)).length;
            const focus = sum(ts.map((t) => t.focusMinutes ?? 0));
            return (
              <article key={p.id} className="border-b border-line py-4">
                <div className="flex items-start gap-3">
                  <span className="mt-1.5 h-3 w-3 shrink-0 rounded-sm" style={{ background: p.color }} />
                  <div className="min-w-0 flex-1">
                    <button className="text-left text-base font-semibold hover:underline" onClick={() => onFilter(p.id)}>{p.name}</button>
                    {p.description && <p className="mt-0.5 line-clamp-2 text-sm text-muted">{p.description}</p>}
                  </div>
                  <IconButton icon={Pencil} label={`Edit ${p.name}`} onClick={() => onEdit(p)} />
                </div>
                <div className="mt-3 flex items-center gap-3"><Progress value={pct(done, ts.length)} color={p.color} className="flex-1" label={`${p.name} progress`} /><span className="tnum text-xs font-semibold">{pct(done, ts.length)}%</span></div>
                <p className="tnum mt-2 flex flex-wrap gap-x-4 text-xs text-muted"><span>{done}/{ts.length} tasks done</span>{overdue > 0 && <span className="font-semibold text-terracotta-deep">{overdue} overdue</span>}{p.deadline && <span>Deadline {fmtShort(p.deadline)}</span>}{focus > 0 && <span>{focus}m focused</span>}</p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ProjectDialog({ target, onClose }: { target: Project | "new" | null; onClose: () => void }) {
  const { data, put, del } = useStore();
  const { toast } = useToast();
  const [p, setP] = useState<Project>({ id: "", name: "", description: "", color: PALETTE[0] });
  const [err, setErr] = useState("");
  const [confirm, setConfirm] = useState(false);
  useEffect(() => { if (target) { setP(target === "new" ? { id: "", name: "", description: "", color: PALETTE[data.projects.length % PALETTE.length] } : { ...target }); setErr(""); } }, [target, data.projects.length]);
  const editing = target && target !== "new";
  const save = () => {
    if (!p.name.trim()) { setErr("Name your project."); return; }
    put("projects", { ...p, name: p.name.trim(), deadline: p.deadline || undefined });
    toast(editing ? "Project updated" : "Project created"); onClose();
  };
  return (
    <>
      <Dialog open={!!target} onClose={onClose} title={editing ? "Edit project" : "New project"}
        footer={<>{editing && <div className="mr-auto flex gap-1"><IconButton icon={Trash2} label="Delete project" onClick={() => setConfirm(true)} /><IconButton icon={Archive} label={p.archived ? "Restore project" : "Archive project"} onClick={() => { put("projects", { ...p, archived: !p.archived }); toast(p.archived ? "Project restored" : "Project archived"); onClose(); }} /></div>}<Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save}>Save project</Button></>}>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
          <Field label="Name" error={err}>{(id) => <Input id={id} value={p.name} onChange={(e) => { setP({ ...p, name: e.target.value }); setErr(""); }} invalid={!!err} maxLength={80} />}</Field>
          <Field label="Description">{(id) => <Textarea id={id} value={p.description} onChange={(e) => setP({ ...p, description: e.target.value })} rows={3} />}</Field>
          <Field label="Deadline">{(id) => <Input id={id} type="date" value={p.deadline ?? ""} onChange={(e) => setP({ ...p, deadline: e.target.value || undefined })} />}</Field>
          <Field label="Colour">{() => <ColorPicker value={p.color} onChange={(c) => setP({ ...p, color: c })} colors={PALETTE} />}</Field>
        </form>
      </Dialog>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} title="Delete this project?" body="The project is removed. Its tasks are kept and become unassigned." onConfirm={() => { data.tasks.filter((t) => t.projectId === p.id).forEach((t) => put("tasks", { ...t, projectId: undefined })); del("projects", p.id); toast("Project deleted"); onClose(); }} />
    </>
  );
}

function Analytics() {
  const { data } = useStore();
  const { profile } = useProfile();
  const { startFocus } = useApp();
  const today = todayISO();
  const weeks = Array.from({ length: 8 }, (_, i) => startOfWeek(addDays(today, -7 * (7 - i)), profile.weekStartsOn));
  const weekly = weeks.map((w) => {
    const e = addDays(w, 6);
    return { label: fmtShort(w), highlight: w === startOfWeek(today, profile.weekStartsOn), values: [{ name: "Completed", value: data.tasks.filter((t) => t.completedAt && t.completedAt.slice(0, 10) >= w && t.completedAt.slice(0, 10) <= e).length, color: "#7C3336" }] };
  });
  const focusDays = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((d) => ({ label: fmtShort(d).split(" ")[1], highlight: d === today, values: [{ name: "Minutes", value: sum(data.focusSessions.filter((s) => s.date === d).map((s) => s.minutes)), color: "#D68C70" }] }));
  const active = data.tasks.filter((t) => !t.archived);
  const status = STATUS.map((s, i) => ({ label: s.label, value: active.filter((t) => t.status === s.key).length, color: ["#E9CFA0", "#D68C70", "#7C3336"][i] }));
  const byCat = Object.entries(active.reduce<Record<string, number>>((m, t) => ((m[t.categoryId ?? ""] = (m[t.categoryId ?? ""] ?? 0) + 1), m), {})).map(([k, v]) => ({ label: k ? catName(data.categories, k) : "Uncategorised", value: v, color: k ? catColor(data.categories, k) : "#8B8A6B" }));
  const topFocus = [...data.tasks].filter((t) => (t.focusMinutes ?? 0) > 0).sort((a, b) => (b.focusMinutes ?? 0) - (a.focusMinutes ?? 0)).slice(0, 5);
  return (
    <div className="mt-6 grid gap-10 lg:grid-cols-2">
      <Section title="Tasks completed per week" note="last 8 weeks">{active.length === 0 ? <p className="py-8 text-sm text-muted">Complete a few tasks to see your rhythm.</p> : <BarChart data={weekly} />}</Section>
      <Section title="Focus minutes" note="last 7 days" action={<Button size="sm" icon={Timer} onClick={() => startFocus()}>Start session</Button>}>
        <BarChart data={focusDays} format={(n) => `${n} min`} />
        <p className="mt-3 text-sm text-muted">{data.focusSessions.length === 0 ? "No sessions yet. Start a timer from any task to track focused time." : `${sum(data.focusSessions.map((s) => s.minutes))} minutes across ${plural(data.focusSessions.length, "session")}.`}</p>
      </Section>
      <Section title="Task status"><div className="flex flex-wrap items-center gap-6"><Donut data={status} center={String(active.length)} sub="tasks" /><ul className="space-y-1.5 text-sm">{status.map((s) => <li key={s.label} className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />{s.label}<span className="tnum ml-2 text-muted">{s.value}</span></li>)}</ul></div></Section>
      <Section title="By category"><div className="flex flex-wrap items-center gap-6"><Donut data={byCat} center={String(byCat.length)} sub="categories" /><ul className="space-y-1.5 text-sm">{byCat.map((s) => <li key={s.label} className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />{s.label}<span className="tnum ml-2 text-muted">{s.value}</span></li>)}</ul></div></Section>
      <Section title="Most focused tasks">{topFocus.length === 0 ? <p className="text-sm text-muted">Focus time logged against tasks will appear here.</p> : topFocus.map((t) => <div key={t.id} className="flex justify-between border-b border-line py-2 text-sm last:border-0"><span className="truncate">{t.title}</span><span className="tnum text-muted">{t.focusMinutes}m</span></div>)}</Section>
      <Section title="Subtask completion">{(() => { const withSubs = active.filter((t) => t.subtasks.length); return withSubs.length === 0 ? <p className="text-sm text-muted">Break tasks into subtasks to track finer progress.</p> : withSubs.slice(0, 6).map((t) => <div key={t.id} className="py-2"><div className="mb-1 flex justify-between text-sm"><span className="truncate">{t.title}</span><span className="tnum text-muted">{taskProgress(t)}%</span></div><Progress value={taskProgress(t)} /></div>); })()}</Section>
    </div>
  );
}
