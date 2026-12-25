"use client";
import { useEffect, useState } from "react";
import { Pause, Pencil, Play, Plus, ScrollText, Trash2 } from "lucide-react";
import { useProfile, useStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { Badge, Button, Checkbox, ConfirmDialog, DayPicker, Dialog, Empty, Field, IconButton, Input, PageHeader, Select, Textarea } from "@/components/ui/kit";
import { addDays, dow, fmtTime, todayISO } from "@/lib/dates";
import { catColor, catName } from "@/lib/domain";
import { cn, pct } from "@/lib/utils";
import type { Rule } from "@/lib/types";

const DAYN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function RulesModule() {
  const { data, put, del } = useStore();
  const { profile } = useProfile();
  const { toast } = useToast();
  const today = todayISO();
  const [dlg, setDlg] = useState<Rule | "new" | null>(null);
  const [cat, setCat] = useState("");
  const [confirm, setConfirm] = useState(false);
  const blank = (): Rule => ({ id: "", title: "", description: "", days: [0, 1, 2, 3, 4, 5, 6], active: true, categoryId: data.categories.find((c) => c.scope === "rule")?.id });
  const [r, setR] = useState<Rule>(blank());
  const [err, setErr] = useState("");
  useEffect(() => { if (dlg) { setR(dlg === "new" ? blank() : { ...dlg }); setErr(""); } // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dlg]);
  const cats = data.categories.filter((c) => c.scope === "rule");
  const list = data.rules.filter((x) => !cat || x.categoryId === cat).sort((a, b) => Number(b.active) - Number(a.active) || (a.time ?? "99").localeCompare(b.time ?? "99"));
  const toggle = (x: Rule, date = today) => { const l = data.ruleLogs.find((y) => y.ruleId === x.id && y.date === date); if (l) del("ruleLogs", l.id); else put("ruleLogs", { ruleId: x.id, date }); };
  const save = () => { if (!r.title.trim()) return setErr("Write the rule or routine."); if (r.days.length === 0) return setErr("Choose at least one day."); put("rules", { ...r, title: r.title.trim(), time: r.time || undefined }); toast("Saved"); setDlg(null); };
  const last14 = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const todays = data.rules.filter((x) => x.active && x.days.includes(dow(today)));
  const doneToday = todays.filter((x) => data.ruleLogs.some((l) => l.ruleId === x.id && l.date === today)).length;
  return (<>
    <PageHeader eyebrow="Rules & personal system" title="Your operating principles" subtitle="Write down the guidelines and recurring commitments you want to live by, schedule them, and track whether you keep them."
      actions={<Button icon={Plus} onClick={() => setDlg("new")}>New rule</Button>} />
    {data.rules.length > 0 && <p className="mb-5 border-y border-line py-3 text-sm"><strong className="tnum">{doneToday}/{todays.length}</strong> kept today.</p>}
    {data.rules.length > 0 && <div className="mb-5 flex gap-2 overflow-x-auto"><Button size="sm" variant={!cat ? "primary" : "secondary"} onClick={() => setCat("")}>All</Button>{cats.map((c) => <Button key={c.id} size="sm" variant={cat === c.id ? "primary" : "secondary"} onClick={() => setCat(c.id)}>{c.name}</Button>)}</div>}
    {list.length === 0 ? <Empty icon={ScrollText} title={data.rules.length ? "No rules in this category" : "No rules yet"} body="Examples: a weekly money check-in, no screens after 10pm, a monthly review. Schedule them by day and time and check them off." action={<Button icon={Plus} onClick={() => setDlg("new")}>New rule</Button>} /> : (
      <div className="grid gap-x-10 lg:grid-cols-2">{list.map((x) => {
        const sched = x.days.includes(dow(today));
        const done = data.ruleLogs.some((l) => l.ruleId === x.id && l.date === today);
        const sd = last14.filter((d) => x.days.includes(dow(d)));
        const kept = sd.filter((d) => data.ruleLogs.some((l) => l.ruleId === x.id && l.date === d)).length;
        return (<article key={x.id} className={cn("border-b border-line py-4", !x.active && "opacity-55")}>
          <div className="flex items-start gap-3">
            {x.active && sched ? <Checkbox checked={done} onChange={() => toggle(x)} label={`Mark "${x.title}" kept today`} /> : <span className="w-[18px]" />}
            <div className="min-w-0 flex-1"><h3 className={cn("font-semibold leading-snug", done && "text-faint line-through")}>{x.title}</h3>{x.description && <p className="mt-0.5 text-sm text-muted">{x.description}</p>}
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted"><span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full" style={{ background: catColor(data.categories, x.categoryId) }} />{catName(data.categories, x.categoryId)}</span><span>{x.days.length === 7 ? "Every day" : x.days.map((d) => DAYN[d]).join(", ")}{x.time ? ` · ${fmtTime(x.time)}` : ""}</span>{!x.active && <Badge>Paused</Badge>}</p></div>
            <div className="flex"><IconButton icon={x.active ? Pause : Play} label={x.active ? "Pause rule" : "Resume rule"} size={14} onClick={() => put("rules", { ...x, active: !x.active })} /><IconButton icon={Pencil} label="Edit rule" size={14} onClick={() => setDlg(x)} /></div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-1.5 sm:pl-[30px]">{last14.map((d) => { const s = x.days.includes(dow(d)); const k = data.ruleLogs.some((l) => l.ruleId === x.id && l.date === d); return <button key={d} disabled={!s || d > today} onClick={() => toggle(x, d)} title={d} aria-label={`${d} ${k ? "kept" : "not kept"}`} className={cn("h-4 w-4 rounded-full transition-colors disabled:cursor-default sm:h-3 sm:w-3", k ? "bg-forest" : s ? "bg-sage hover:bg-forest/40" : "border border-dashed border-line-strong")} />; })}
            <span className="tnum ml-2 text-xs text-muted">{sd.length ? `${pct(kept, sd.length)}% kept (14 days)` : ""}</span></div>
        </article>);
      })}</div>)}
    <Dialog open={!!dlg} onClose={() => setDlg(null)} wide title={dlg === "new" ? "New rule" : "Edit rule"} footer={<>{dlg !== "new" && <IconButton icon={Trash2} label="Delete rule" className="mr-auto" onClick={() => setConfirm(true)} />}<Button variant="secondary" onClick={() => setDlg(null)}>Cancel</Button><Button onClick={save}>Save</Button></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label="Rule or routine" error={err}>{(id) => <Input id={id} value={r.title} onChange={(e) => { setR({ ...r, title: e.target.value }); setErr(""); }} invalid={!!err} placeholder="e.g. Plan tomorrow before 9pm" />}</Field>
        <Field label="Why / how">{(id) => <Textarea id={id} rows={2} value={r.description} onChange={(e) => setR({ ...r, description: e.target.value })} />}</Field>
        <div className="grid grid-cols-2 gap-3"><Field label="Category">{(id) => <Select id={id} value={r.categoryId ?? ""} onChange={(e) => setR({ ...r, categoryId: e.target.value || undefined })}><option value="">Uncategorised</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>}</Field><Field label="Reminder time">{(id) => <Input id={id} type="time" value={r.time ?? ""} onChange={(e) => setR({ ...r, time: e.target.value })} />}</Field></div>
        <Field label="Days">{() => <DayPicker value={r.days} onChange={(d) => setR({ ...r, days: d })} weekStartsOn={profile.weekStartsOn} />}</Field>
      </form>
    </Dialog>
    <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} title="Delete this rule?" body="The rule and its tracking history are removed." onConfirm={() => { del("ruleLogs", data.ruleLogs.filter((l) => l.ruleId === r.id).map((l) => l.id)); del("rules", r.id); toast("Rule deleted"); setDlg(null); }} />
  </>);
}
