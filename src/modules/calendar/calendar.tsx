"use client";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { useProfile, useStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { Button, ColorPicker, ConfirmDialog, Dialog, Field, IconButton, Input, PageHeader, Segmented, Select, Textarea } from "@/components/ui/kit";
import { AgendaList } from "@/modules/shared/agenda";
import { addDays, addMonths, diffDays, fmtFull, fmtLong, fmtMonth, fmtShort, fmtTime, minToTime, monthGrid, startOfWeek, timeToMin, todayISO, weekDays } from "@/lib/dates";
import { agendaFor, type AgendaItem } from "@/lib/domain";
import { cn, PALETTE } from "@/lib/utils";
import type { CalEvent, Recurrence } from "@/lib/types";

const HOUR_PX = 52;
const START_H = 6, END_H = 23;
type View = "month" | "week" | "day";

const blank = (date: string, over: Partial<CalEvent> = {}): CalEvent => ({ id: "", title: "", date, startTime: "09:00", endTime: "10:00", allDay: false, recurrence: "none", reminder: 15, color: PALETTE[0], ...over });

export function CalendarModule() {
  const { data, put } = useStore();
  const { profile } = useProfile();
  const { toast } = useToast();
  const params = useSearchParams();
  const today = todayISO();
  const [view, setView] = useState<View>("month");
  const [anchor, setAnchor] = useState(params.get("date") ?? today);
  const [dlg, setDlg] = useState<CalEvent | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [selected, setSelected] = useState(params.get("date") ?? today);
  useEffect(() => { const d = params.get("date"); if (d) { setAnchor(d); setSelected(d); } }, [params]);

  const ws = profile.weekStartsOn;
  const nav = (n: number) => setAnchor(view === "month" ? addMonths(anchor, n) : addDays(anchor, view === "week" ? 7 * n : n));
  const title = view === "month" ? fmtMonth(anchor) : view === "week" ? `${fmtShort(startOfWeek(anchor, ws))} – ${fmtShort(addDays(startOfWeek(anchor, ws), 6))}` : fmtFull(anchor);

  const openNew = (date: string, time?: string) => { setIsNew(true); setDlg(blank(date, time ? { startTime: time, endTime: minToTime(timeToMin(time) + 60) } : {})); };
  const openEvent = (id: string, date?: string) => { const e = data.events.find((x) => x.id === id); if (e) { setIsNew(false); setDlg({ ...e, date: e.recurrence === "none" ? e.date : e.date }); void date; } };

  const moveEvent = (id: string, toDate: string, toTime?: string) => {
    const e = data.events.find((x) => x.id === id);
    if (!e) return;
    const delta = diffDays(toDate, e.date);
    const dur = timeToMin(e.endTime) - timeToMin(e.startTime);
    const upd: CalEvent = { ...e };
    if (e.recurrence === "none") upd.date = toDate;
    else if (view === "month" || delta !== 0) upd.date = addDays(e.date, delta);
    if (toTime && !e.allDay) { upd.startTime = toTime; upd.endTime = minToTime(Math.min(1439, timeToMin(toTime) + dur)); }
    put("events", upd);
    toast(`Moved to ${fmtShort(toDate)}${toTime ? " at " + fmtTime(toTime) : ""}`);
  };

  const dragProps = (it: AgendaItem) => it.kind === "event" ? { draggable: true, onDragStart: (e: React.DragEvent) => { e.dataTransfer.setData("text/event", it.id); } } : {};
  const dropId = (e: React.DragEvent) => e.dataTransfer.getData("text/event");

  return (
    <>
      <PageHeader eyebrow="Calendar" title={title} subtitle="Events, task deadlines, workouts, routines and bills in one timeline."
        actions={<>
          <Segmented label="Calendar view" value={view} onChange={setView} options={[{ value: "month", label: "Month" }, { value: "week", label: "Week" }, { value: "day", label: "Day" }]} />
          <div className="flex items-center"><IconButton icon={ChevronLeft} label="Previous" onClick={() => nav(-1)} /><Button variant="secondary" size="sm" onClick={() => { setAnchor(today); setSelected(today); }}>Today</Button><IconButton icon={ChevronRight} label="Next" onClick={() => nav(1)} /></div>
          <Button icon={Plus} onClick={() => openNew(view === "month" ? selected : anchor)}>New event</Button>
        </>} />

      {view === "month" && (
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
          <MonthView anchor={anchor} ws={ws} today={today} selected={selected} onSelect={setSelected} onNew={openNew} onOpen={openEvent} onDrop={(e, d) => { const id = dropId(e); if (id) moveEvent(id, d); }} dragProps={dragProps} />
          <aside><div className="mb-2 flex items-center justify-between border-b border-line pb-2"><h2 className="text-[15px] font-semibold">{fmtLong(selected)}</h2><Button size="sm" variant="ghost" icon={Plus} onClick={() => openNew(selected)}>Add</Button></div>
            <AgendaList items={agendaFor(selected, data)} date={selected} onOpenEvent={(id) => openEvent(id)} emptyText="Nothing planned. Add an event or give a task a due date." /></aside>
        </div>
      )}
      {(view === "week" || view === "day") && (
        <TimeGrid days={view === "week" ? weekDays(anchor, ws) : [anchor]} today={today} onNew={openNew} onOpen={openEvent} onDropAt={(e, d, t) => { const id = dropId(e); if (id) moveEvent(id, d, t); }} dragProps={dragProps} />
      )}
      <EventDialog event={dlg} isNew={isNew} onClose={() => setDlg(null)} />
    </>
  );
}

function MonthView({ anchor, ws, today, selected, onSelect, onNew, onOpen, onDrop, dragProps }: { anchor: string; ws: 0 | 1; today: string; selected: string; onSelect: (d: string) => void; onNew: (d: string) => void; onOpen: (id: string) => void; onDrop: (e: React.DragEvent, d: string) => void; dragProps: (it: AgendaItem) => object }) {
  const { data } = useStore();
  const days = monthGrid(anchor, ws);
  const names = ws === 1 ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const items = useMemo(() => Object.fromEntries(days.map((d) => [d, agendaFor(d, data).filter((a) => a.kind !== "routine" && a.kind !== "meal")])), [days, data]);
  return (
    <div className="grid grid-cols-7 border-l border-t border-line" role="grid" aria-label="Month">
      {names.map((n) => <div key={n} role="columnheader" className="border-b border-r border-line bg-paper px-1 py-1.5 text-center text-xs font-semibold text-muted sm:px-2 sm:text-left"><span className="sm:hidden">{n[0]}</span><span className="hidden sm:inline">{n}</span></div>)}
      {days.map((d) => {
        const list = items[d];
        const inMonth = d.slice(0, 7) === anchor.slice(0, 7);
        return (
          <div key={d} role="gridcell" onClick={() => onSelect(d)} onDoubleClick={() => onNew(d)} onDragOver={(e) => e.preventDefault()} onDrop={(e) => onDrop(e, d)}
            className={cn("min-h-[64px] cursor-pointer border-b border-r border-line p-1 sm:min-h-28", !inMonth && "bg-paper/60", selected === d && "bg-sage-soft ring-1 ring-inset ring-forest")}>
            <span className={cn("tnum flex h-6 w-6 items-center justify-center rounded-full text-xs", d === today ? "bg-forest font-bold text-ivory" : inMonth ? "font-medium" : "text-faint")}>{Number(d.slice(8))}</span>
            <div className="mt-1 flex flex-wrap gap-0.5 sm:hidden">
              {list.slice(0, 4).map((it) => <i key={it.key} className="h-1.5 w-1.5 rounded-full" style={{ background: it.color }} />)}
            </div>
            <div className="mt-0.5 hidden space-y-0.5 sm:block">
              {list.slice(0, 3).map((it) => (
                <button key={it.key} {...dragProps(it)} onClick={(e) => { e.stopPropagation(); onSelect(d); if (it.kind === "event") onOpen(it.id); }}
                  className={cn("flex w-full items-center gap-1 truncate rounded px-1 py-px text-left text-[11px] font-medium", it.done && "opacity-50 line-through")} style={{ background: it.color + "26", color: "#202923", borderLeft: `2px solid ${it.color}` }}>
                  <span className="truncate">{it.title}</span>
                </button>
              ))}
              {list.length > 3 && <p className="px-1 text-[11px] font-medium text-muted">+{list.length - 3} more</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function TimeGrid({ days, today, onNew, onOpen, onDropAt, dragProps }: { days: string[]; today: string; onNew: (d: string, t?: string) => void; onOpen: (id: string) => void; onDropAt: (e: React.DragEvent, d: string, t: string) => void; dragProps: (it: AgendaItem) => object }) {
  const { data } = useStore();
  const hours = Array.from({ length: END_H - START_H }, (_, i) => START_H + i);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(t); }, []);
  const cols = days.map((d) => {
    const all = agendaFor(d, data);
    return { d, untimed: all.filter((a) => !a.time), timed: all.filter((a) => a.time) };
  });
  const nowTop = ((now.getHours() * 60 + now.getMinutes()) / 60 - START_H) * HOUR_PX;
  const gridCols = { gridTemplateColumns: `68px repeat(${days.length}, minmax(0, 1fr))` };
  return (
    <div className="overflow-x-auto"><div className={cn("border border-line bg-paper/50", days.length > 1 && "min-w-[640px]")}>
      <div className="grid border-b border-line" style={gridCols}>
        <div />{cols.map(({ d }) => <div key={d} className="border-l border-line px-2 py-2 text-center"><p className="eyebrow">{new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(new Date(d + "T00:00"))}</p><p className={cn("tnum mx-auto mt-0.5 flex h-7 w-7 items-center justify-center rounded-full font-display text-sm font-bold", d === today && "bg-forest text-ivory")}>{Number(d.slice(8))}</p></div>)}
      </div>
      <div className="grid border-b border-line" style={gridCols}>
        <div className="whitespace-nowrap px-1.5 py-1.5 text-right text-[10px] leading-tight text-faint">All day</div>
        {cols.map(({ d, untimed }) => <div key={d} className="min-h-8 space-y-0.5 border-l border-line p-1" onDragOver={(e) => e.preventDefault()}>{untimed.map((it) => <button key={it.key} {...dragProps(it)} onClick={() => it.kind === "event" && onOpen(it.id)} className={cn("block w-full truncate rounded px-1.5 py-0.5 text-left text-[11px] font-medium", it.done && "line-through opacity-50")} style={{ background: it.color + "30" }}>{it.title}</button>)}</div>)}
      </div>
      <div className="scroll-thin relative max-h-[620px] overflow-y-auto">
        <div className="relative grid" style={{ ...gridCols, height: hours.length * HOUR_PX }}>
          <div>{hours.map((h) => <div key={h} className="tnum whitespace-nowrap pr-1.5 text-right text-[10px] text-faint" style={{ height: HOUR_PX }}><span className="relative -top-1.5">{fmtTime(`${h}:00`)}</span></div>)}</div>
          {cols.map(({ d, timed }) => (
            <div key={d} className="relative border-l border-line">
              {hours.map((h) => (
                <div key={h} style={{ height: HOUR_PX }} className="border-t border-line/70 hover:bg-sage-soft/50" onClick={() => onNew(d, `${String(h).padStart(2, "0")}:00`)}
                  onDragOver={(e) => e.preventDefault()} onDrop={(e) => onDropAt(e, d, `${String(h).padStart(2, "0")}:00`)} role="button" tabIndex={-1} aria-label={`Add event ${d} ${h}:00`} />
              ))}
              {layoutLanes(timed).map(({ it, lane, lanes }) => {
                const s = timeToMin(it.time!), e = it.endTime ? timeToMin(it.endTime) : s + 45;
                const top = Math.max(0, ((s / 60 - START_H) * HOUR_PX));
                const h = Math.max(22, ((e - s) / 60) * HOUR_PX - 2);
                return (
                  <button key={it.key} {...dragProps(it)} onClick={(ev) => { ev.stopPropagation(); if (it.kind === "event") onOpen(it.id); }}
                    className={cn("absolute overflow-hidden rounded border-l-[3px] px-1.5 py-0.5 text-left text-[11px] leading-tight", it.done && "line-through opacity-50")} style={{ top, height: h, left: `calc(${(lane / lanes) * 100}% + 2px)`, width: `calc(${100 / lanes}% - 4px)`, background: it.color + "2e", borderColor: it.color }}>
                    <span className="block truncate font-semibold">{it.title}</span><span className="block truncate text-muted">{fmtTime(it.time)}</span>
                  </button>
                );
              })}
              {d === today && nowTop > 0 && nowTop < hours.length * HOUR_PX && <div className="pointer-events-none absolute left-0 right-0 z-10 border-t-2 border-terracotta-deep" style={{ top: nowTop }}><i className="absolute -left-1 -top-[5px] h-2 w-2 rounded-full bg-terracotta-deep" /></div>}
            </div>
          ))}
        </div>
      </div>
    </div></div>
  );
}

function EventDialog({ event, isNew, onClose }: { event: CalEvent | null; isNew: boolean; onClose: () => void }) {
  const { data, put, del } = useStore();
  const { toast } = useToast();
  const [e, setE] = useState<CalEvent>(blank(todayISO()));
  const [err, setErr] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  useEffect(() => { if (event) { setE(event); setErr({}); } }, [event]);
  const set = <K extends keyof CalEvent>(k: K, v: CalEvent[K]) => { setE((x) => ({ ...x, [k]: v })); setErr((x) => ({ ...x, [k]: "" })); };
  const save = () => {
    const er: Record<string, string> = {};
    if (!e.title.trim()) er.title = "Give the event a title.";
    if (!e.date) er.date = "Pick a date.";
    if (!e.allDay && e.endTime <= e.startTime) er.endTime = "End must be after the start.";
    setErr(er);
    if (Object.keys(er).length) return;
    put("events", { ...e, title: e.title.trim(), taskId: e.taskId || undefined });
    toast(isNew ? "Event added" : "Event updated"); onClose();
  };
  return (
    <>
      <Dialog open={!!event} onClose={onClose} title={isNew ? "New event" : "Edit event"}
        footer={<>{!isNew && <IconButton icon={Trash2} label="Delete event" className="mr-auto" onClick={() => setConfirm(true)} />}<Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save}>{isNew ? "Add event" : "Save changes"}</Button></>}>
        <form className="space-y-4" onSubmit={(ev) => { ev.preventDefault(); save(); }} noValidate>
          <Field label="Title" error={err.title}>{(id) => <Input id={id} value={e.title} onChange={(x) => set("title", x.target.value)} invalid={!!err.title} maxLength={120} />}</Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={e.recurrence === "none" ? "Date" : "Starts on"} error={err.date}>{(id) => <Input id={id} type="date" value={e.date} onChange={(x) => set("date", x.target.value)} />}</Field>
            <Field label="Repeats">{(id) => <Select id={id} value={e.recurrence} onChange={(x) => set("recurrence", x.target.value as Recurrence)}><option value="none">Does not repeat</option><option value="daily">Daily</option><option value="weekdays">Weekdays</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="yearly">Yearly</option></Select>}</Field>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={e.allDay} onChange={(x) => set("allDay", x.target.checked)} className="accent-[#7C3336]" />All-day event</label>
          {!e.allDay && <div className="grid grid-cols-2 gap-3"><Field label="Starts">{(id) => <Input id={id} type="time" value={e.startTime} onChange={(x) => set("startTime", x.target.value)} />}</Field><Field label="Ends" error={err.endTime}>{(id) => <Input id={id} type="time" value={e.endTime} onChange={(x) => set("endTime", x.target.value)} invalid={!!err.endTime} />}</Field></div>}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Reminder">{(id) => <Select id={id} value={e.reminder} onChange={(x) => set("reminder", Number(x.target.value))}><option value={-1}>None</option><option value={0}>At start</option><option value={10}>10 minutes before</option><option value={15}>15 minutes before</option><option value={30}>30 minutes before</option><option value={60}>1 hour before</option><option value={1440}>1 day before</option></Select>}</Field>
            <Field label="Location">{(id) => <Input id={id} value={e.location ?? ""} onChange={(x) => set("location", x.target.value)} />}</Field>
          </div>
          <Field label="Linked task" hint="Shows the task alongside this event.">{(id) => <Select id={id} value={e.taskId ?? ""} onChange={(x) => set("taskId", x.target.value || undefined)}><option value="">None</option>{data.tasks.filter((t) => t.status !== "done" && !t.archived).map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</Select>}</Field>
          <Field label="Notes">{(id) => <Textarea id={id} value={e.notes ?? ""} onChange={(x) => set("notes", x.target.value)} rows={2} />}</Field>
          <Field label="Colour">{() => <ColorPicker value={e.color} onChange={(c) => set("color", c)} colors={PALETTE} />}</Field>
        </form>
      </Dialog>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} title="Delete this event?" body={e.recurrence !== "none" ? "This removes every occurrence of the repeating event." : "This event will be permanently removed."} onConfirm={() => { del("events", e.id); toast("Event deleted"); onClose(); }} />
    </>
  );
}

function layoutLanes(items: AgendaItem[]) {
  const span = (it: AgendaItem) => { const s = timeToMin(it.time!); return [s, it.endTime ? Math.max(s + 20, timeToMin(it.endTime)) : s + 45] as const; };
  const sorted = [...items].sort((a, b) => span(a)[0] - span(b)[0]);
  const out: { it: AgendaItem; lane: number; lanes: number }[] = [];
  let cluster: typeof out = [];
  let clusterEnd = -1;
  const laneEnds: number[] = [];
  const close = () => { cluster.forEach((c) => (c.lanes = laneEnds.length)); out.push(...cluster); cluster = []; laneEnds.length = 0; };
  for (const it of sorted) {
    const [s, e] = span(it);
    if (cluster.length && s >= clusterEnd) close();
    let lane = laneEnds.findIndex((end) => end <= s);
    if (lane === -1) { lane = laneEnds.length; laneEnds.push(e); } else laneEnds[lane] = e;
    cluster.push({ it, lane, lanes: 1 });
    clusterEnd = Math.max(cluster.length === 1 ? 0 : clusterEnd, e);
  }
  close();
  return out;
}
