"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowDown, ArrowUp, Flower2, Moon, Pencil, Plus, Sparkles, Sun, Trash2, X, Droplets } from "lucide-react";
import { useProfile, useStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { Badge, Button, Checkbox, ConfirmDialog, DayPicker, Dialog, Empty, Field, IconButton, Input, PageHeader, Progress, Segmented, Select, Tabs, Textarea } from "@/components/ui/kit";
import { useActions } from "@/modules/shared/hooks";
import { addDays, diffDays, dow, fmtShort, fmtTime, todayISO } from "@/lib/dates";
import { cn, uid } from "@/lib/utils";
import type { Product, Routine, RoutineKind } from "@/lib/types";

const KIND_ICON = { morning: Sun, evening: Moon, skincare: Droplets, custom: Sparkles };
const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function SelfCareModule() {
  const params = useSearchParams();
  const router = useRouter();
  const tab = (params.get("tab") ?? "routines") as "routines" | "products";
  const { data } = useStore();
  const expiring = data.products.filter((p) => p.expiresOn && diffDays(p.expiresOn, todayISO()) <= 30).length;
  return (<>
    <PageHeader eyebrow="Self-care" title="Routines and products" subtitle="Build routines by day and time, and keep an eye on what is on your shelf." />
    <Tabs value={tab} onChange={(t) => router.replace(`/self-care?tab=${t}`)} options={[{ value: "routines", label: "Routines", count: data.routines.filter((r) => !r.archived).length }, { value: "products", label: "Product shelf", count: data.products.length }]} />
    {expiring > 0 && tab === "routines" && <p className="mt-4 rounded-md bg-sand/50 px-3 py-2 text-sm">{expiring} product{expiring > 1 ? "s are" : " is"} expired or expiring within 30 days. <button className="font-semibold underline" onClick={() => router.replace("/self-care?tab=products")}>Review shelf</button></p>}
    <div className="mt-6">{tab === "routines" ? <Routines /> : <Products />}</div>
  </>);
}

function Routines() {
  const { data } = useStore();
  const { toggleRoutineStep, completeRoutine } = useActions();
  const [dlg, setDlg] = useState<Routine | "new" | null>(null);
  const [day, setDay] = useState(todayISO());
  const [kind, setKind] = useState<RoutineKind | "all">("all");
  const today = todayISO();
  const list = data.routines.filter((r) => !r.archived && (kind === "all" || r.kind === kind)).sort((a, b) => a.time.localeCompare(b.time));
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  return (<>
    <div className="mb-5 flex flex-wrap items-center gap-3">
      <Segmented label="Routine type" value={kind} onChange={setKind} options={[{ value: "all", label: "All" }, { value: "morning", label: "Morning" }, { value: "evening", label: "Evening" }, { value: "skincare", label: "Skincare" }, { value: "custom", label: "Custom" }]} />
      <div className="flex flex-wrap items-center gap-1 text-sm text-muted">Checking off for <input type="date" aria-label="Routine date" value={day} max={today} onChange={(e) => setDay(e.target.value || today)} className="h-10 rounded-md border border-line-strong bg-paper px-2 text-sm text-ink sm:h-8" /></div>
      <Button className="w-full sm:ml-auto sm:w-auto" icon={Plus} onClick={() => setDlg("new")}>New routine</Button>
    </div>
    {list.length === 0 ? <Empty icon={Flower2} title="No routines yet" body="Create a morning or evening routine, or a skincare schedule with steps you can check off each day." action={<Button icon={Plus} onClick={() => setDlg("new")}>New routine</Button>} /> : (
      <div className="grid gap-x-10 gap-y-2 lg:grid-cols-2">{list.map((r) => {
        const Icon = KIND_ICON[r.kind];
        const scheduled = r.days.includes(dow(day));
        const log = data.routineLogs.find((l) => l.routineId === r.id && l.date === day);
        const done = r.steps.filter((s) => log?.stepIds.includes(s.id)).length;
        const hist = week.map((d) => { const l = data.routineLogs.find((x) => x.routineId === r.id && x.date === d); return { d, sched: r.days.includes(dow(d)), full: !!l && r.steps.length > 0 && r.steps.every((s) => l.stepIds.includes(s.id)), part: !!l?.stepIds.length }; });
        return (
          <article key={r.id} className="border-b border-line py-5">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sage text-forest"><Icon size={17} /></span>
              <div className="min-w-0 flex-1"><h3 className="font-semibold">{r.name}</h3><p className="text-xs text-muted">{fmtTime(r.time)} · {r.days.length === 7 ? "Every day" : r.days.map((d) => DAY[d]).join(", ")}</p></div>
              <IconButton icon={Pencil} label={`Edit ${r.name}`} onClick={() => setDlg(r)} />
            </div>
            {scheduled ? (<>
              <div className="mt-3 flex items-center gap-3"><Progress value={r.steps.length ? (done / r.steps.length) * 100 : 0} className="flex-1" label="Routine progress" /><span className="tnum text-xs font-semibold">{done}/{r.steps.length}</span></div>
              <ul className="mt-2">{r.steps.map((s) => { const prod = data.products.find((p) => p.id === s.productId); const ck = !!log?.stepIds.includes(s.id); return (
                <li key={s.id} className="flex items-center gap-3 py-1.5"><Checkbox checked={ck} onChange={() => toggleRoutineStep(r, s.id, day)} label={`${s.title}`} /><span className={cn("flex-1 text-sm", ck && "text-faint line-through")}>{s.title}{prod && <span className="ml-2 text-xs text-muted">{prod.name}</span>}</span>{s.minutes ? <span className="tnum text-xs text-faint">{s.minutes}m</span> : null}</li>); })}</ul>
              {r.steps.length > 0 && <Button size="sm" variant="ghost" className="mt-1" onClick={() => completeRoutine(r, day)}>{done === r.steps.length ? "Reset all" : "Complete all steps"}</Button>}
            </>) : <p className="mt-3 text-sm text-muted">Not scheduled on {fmtShort(day)}.</p>}
            <div className="mt-3 flex items-center gap-1" aria-label="Last 7 days">{hist.map((h) => <span key={h.d} title={`${h.d}: ${h.full ? "complete" : h.part ? "partial" : h.sched ? "missed" : "not scheduled"}`} className={cn("h-2.5 w-2.5 rounded-full", h.full ? "bg-forest" : h.part ? "bg-sand" : h.sched ? "bg-sage" : "border border-dashed border-line-strong")} />)}<span className="ml-2 text-xs text-muted">last 7 days</span></div>
          </article>);
      })}</div>)}
    <RoutineDialog target={dlg} onClose={() => setDlg(null)} />
  </>);
}

function RoutineDialog({ target, onClose }: { target: Routine | "new" | null; onClose: () => void }) {
  const { data, put, del } = useStore();
  const { profile } = useProfile();
  const { toast } = useToast();
  const blank: Routine = { id: "", name: "", kind: "morning", days: [1, 2, 3, 4, 5], time: "07:00", steps: [] };
  const [r, setR] = useState<Routine>(blank);
  const [err, setErr] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  const [step, setStep] = useState("");
  useEffect(() => { if (target) { setR(target === "new" ? blank : { ...target, steps: target.steps.map((s) => ({ ...s })) }); setErr({}); setStep(""); } // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  const editing = target && target !== "new";
  const addStep = () => { if (step.trim()) { setR({ ...r, steps: [...r.steps, { id: uid(), title: step.trim() }] }); setStep(""); } };
  const move = (i: number, d: number) => { const s = [...r.steps]; const j = i + d; if (j < 0 || j >= s.length) return; [s[i], s[j]] = [s[j], s[i]]; setR({ ...r, steps: s }); };
  const save = () => {
    const e: Record<string, string> = {};
    if (!r.name.trim()) e.name = "Name your routine.";
    if (r.days.length === 0) e.days = "Choose at least one day.";
    if (r.steps.length === 0) e.steps = "Add at least one step.";
    setErr(e); if (Object.keys(e).length) return;
    put("routines", { ...r, name: r.name.trim() }); toast("Routine saved"); onClose();
  };
  return (<>
    <Dialog open={!!target} onClose={onClose} wide title={editing ? "Edit routine" : "New routine"} footer={<>{editing && <div className="mr-auto flex gap-1"><IconButton icon={Trash2} label="Delete routine" onClick={() => setConfirm(true)} /></div>}<Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save}>Save routine</Button></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }} noValidate>
        <div className="grid gap-3 sm:grid-cols-[1fr_150px]"><Field label="Name" error={err.name}>{(id) => <Input id={id} value={r.name} onChange={(e) => { setR({ ...r, name: e.target.value }); setErr({ ...err, name: "" }); }} invalid={!!err.name} />}</Field>
          <Field label="Type">{(id) => <Select id={id} value={r.kind} onChange={(e) => setR({ ...r, kind: e.target.value as RoutineKind })}><option value="morning">Morning</option><option value="evening">Evening</option><option value="skincare">Skincare</option><option value="custom">Custom</option></Select>}</Field></div>
        <div className="grid items-start gap-3 sm:grid-cols-[130px_1fr]"><Field label="Time">{(id) => <Input id={id} type="time" value={r.time} onChange={(e) => setR({ ...r, time: e.target.value })} />}</Field>
          <Field label="Days" error={err.days}>{() => <DayPicker value={r.days} onChange={(d) => { setR({ ...r, days: d }); setErr({ ...err, days: "" }); }} weekStartsOn={profile.weekStartsOn} />}</Field></div>
        <div><p className="mb-2 text-[13px] font-medium">Steps</p>
          <ul className="space-y-1.5">{r.steps.map((s, i) => (
            <li key={s.id} className="grid grid-cols-2 items-center gap-1.5 sm:grid-cols-[1fr_130px_56px_auto]">
              <Input aria-label="Step" className="col-span-2 sm:col-span-1" value={s.title} onChange={(e) => setR({ ...r, steps: r.steps.map((x) => (x.id === s.id ? { ...x, title: e.target.value } : x)) })} />
              <Select aria-label="Product" value={s.productId ?? ""} onChange={(e) => setR({ ...r, steps: r.steps.map((x) => (x.id === s.id ? { ...x, productId: e.target.value || undefined } : x)) })}><option value="">No product</option>{data.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>
              <Input aria-label="Minutes" type="number" min="0" placeholder="min" value={s.minutes ?? ""} onChange={(e) => setR({ ...r, steps: r.steps.map((x) => (x.id === s.id ? { ...x, minutes: e.target.value ? Number(e.target.value) : undefined } : x)) })} />
              <div className="col-span-2 flex sm:col-span-1"><IconButton icon={ArrowUp} label="Move up" size={14} disabled={i === 0} onClick={() => move(i, -1)} /><IconButton icon={ArrowDown} label="Move down" size={14} disabled={i === r.steps.length - 1} onClick={() => move(i, 1)} /><IconButton icon={X} label="Remove step" size={14} onClick={() => setR({ ...r, steps: r.steps.filter((x) => x.id !== s.id) })} /></div>
            </li>))}</ul>
          <div className="mt-2 flex gap-2"><Input aria-label="New step" value={step} onChange={(e) => setStep(e.target.value)} placeholder="Add a step" onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addStep(); setErr({ ...err, steps: "" }); } }} /><Button variant="secondary" icon={Plus} onClick={() => { addStep(); setErr({ ...err, steps: "" }); }}>Add</Button></div>
          {err.steps && <p role="alert" className="mt-1 text-xs font-medium text-terracotta-deep">{err.steps}</p>}
        </div>
      </form>
    </Dialog>
    <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} title="Delete this routine?" body="Its completion history is removed too." onConfirm={() => { del("routineLogs", data.routineLogs.filter((l) => l.routineId === r.id).map((l) => l.id)); del("routines", r.id); toast("Routine deleted"); onClose(); }} />
  </>);
}

const CATS = ["Cleanser", "Toner", "Serum", "Moisturiser", "Sunscreen", "Mask", "Hair", "Body", "Fragrance", "Other"];
function Products() {
  const { data, put, del } = useStore();
  const { toast } = useToast();
  const today = todayISO();
  const [dlg, setDlg] = useState<Product | "new" | null>(null);
  const [f, setF] = useState<Product>({ id: "", name: "", brand: "", category: "Cleanser", quantity: 1 });
  const [err, setErr] = useState("");
  const [confirm, setConfirm] = useState<Product | null>(null);
  const [filter, setFilter] = useState("all");
  useEffect(() => { if (dlg) { setF(dlg === "new" ? { id: "", name: "", brand: "", category: "Cleanser", quantity: 1 } : { ...dlg }); setErr(""); } }, [dlg]);
  const status = (p: Product) => { if (!p.expiresOn) return { l: "No expiry", t: "neutral" as const, k: "none" }; const d = diffDays(p.expiresOn, today); return d < 0 ? { l: "Expired", t: "terracotta" as const, k: "expired" } : d <= 30 ? { l: `${d}d left`, t: "sand" as const, k: "soon" } : { l: `${fmtShort(p.expiresOn)}`, t: "green" as const, k: "ok" }; };
  const list = data.products.filter((p) => filter === "all" || status(p).k === filter).sort((a, b) => (a.expiresOn ?? "9999").localeCompare(b.expiresOn ?? "9999"));
  const save = () => {
    if (!f.name.trim()) return setErr("Product name is required.");
    if (!(f.quantity >= 0)) return setErr("Quantity must be zero or more.");
    if (f.openedOn && f.expiresOn && f.expiresOn < f.openedOn) return setErr("Expiry cannot be before the opened date.");
    put("products", { ...f, name: f.name.trim(), openedOn: f.openedOn || undefined, expiresOn: f.expiresOn || undefined }); toast("Product saved"); setDlg(null);
  };
  return (<>
    <div className="mb-4 flex flex-wrap items-center gap-3"><Segmented label="Filter products" value={filter} onChange={setFilter} options={[{ value: "all", label: "All" }, { value: "soon", label: "Expiring soon" }, { value: "expired", label: "Expired" }]} /><Button className="w-full sm:ml-auto sm:w-auto" icon={Plus} onClick={() => setDlg("new")}>Add product</Button></div>
    {list.length === 0 ? <Empty icon={Droplets} title={data.products.length ? "Nothing in this filter" : "Your shelf is empty"} body="Track products with opened and expiry dates. Dayform will remind you before they expire and you can attach them to routine steps." action={!data.products.length && <Button icon={Plus} onClick={() => setDlg("new")}>Add product</Button>} /> : (<>
      <ul className="md:hidden">{list.map((p) => { const s = status(p); const used = data.routines.filter((r) => r.steps.some((x) => x.productId === p.id)).length; return (
        <li key={p.id} className="flex items-start gap-3 border-b border-line py-3">
          <button className="min-w-0 flex-1 text-left" onClick={() => setDlg(p)}>
            <p className="font-medium">{p.name}</p>
            <p className="text-xs text-muted">{p.brand} · {p.category} · qty {p.quantity}{used ? ` · ${used} routine${used > 1 ? "s" : ""}` : ""}</p>
            <div className="mt-1"><Badge tone={s.t}>{s.l}</Badge></div>
          </button>
          <IconButton icon={Trash2} label={`Delete ${p.name}`} size={14} onClick={() => setConfirm(p)} />
        </li>); })}</ul>
      <div className="hidden overflow-x-auto md:block"><table className="w-full min-w-[560px] text-sm"><thead><tr className="eyebrow border-b border-line text-left"><th className="py-2 pr-3 font-semibold">Product</th><th className="py-2 pr-3 font-semibold">Category</th><th className="py-2 pr-3 font-semibold">Qty</th><th className="py-2 pr-3 font-semibold">Used in</th><th className="py-2 pr-3 font-semibold">Expiry</th><th /></tr></thead>
        <tbody>{list.map((p) => { const s = status(p); const used = data.routines.filter((r) => r.steps.some((x) => x.productId === p.id)).length; return (
          <tr key={p.id} className="border-b border-line hover:bg-sage-soft/50"><td className="py-2.5 pr-3"><button className="text-left font-medium hover:underline" onClick={() => setDlg(p)}>{p.name}</button><p className="text-xs text-muted">{p.brand}</p></td><td className="pr-3 text-muted">{p.category}</td><td className="tnum pr-3">{p.quantity}</td><td className="tnum pr-3 text-muted">{used ? `${used} routine${used > 1 ? "s" : ""}` : "—"}</td><td className="pr-3"><Badge tone={s.t}>{s.l}</Badge></td><td className="text-right"><IconButton icon={Trash2} label={`Delete ${p.name}`} size={14} onClick={() => setConfirm(p)} /></td></tr>); })}</tbody></table></div>
    </>)}
    <Dialog open={!!dlg} onClose={() => setDlg(null)} title={dlg === "new" ? "Add product" : "Edit product"} footer={<><Button variant="secondary" onClick={() => setDlg(null)}>Cancel</Button><Button onClick={save}>Save</Button></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label="Name" error={err}>{(id) => <Input id={id} value={f.name} onChange={(e) => { setF({ ...f, name: e.target.value }); setErr(""); }} invalid={!!err} />}</Field>
        <div className="grid grid-cols-2 gap-3"><Field label="Brand">{(id) => <Input id={id} value={f.brand} onChange={(e) => setF({ ...f, brand: e.target.value })} />}</Field><Field label="Category">{(id) => <Select id={id} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{CATS.map((c) => <option key={c}>{c}</option>)}</Select>}</Field>
          <Field label="Opened on">{(id) => <Input id={id} type="date" value={f.openedOn ?? ""} onChange={(e) => setF({ ...f, openedOn: e.target.value })} />}</Field><Field label="Expires on">{(id) => <Input id={id} type="date" value={f.expiresOn ?? ""} onChange={(e) => setF({ ...f, expiresOn: e.target.value })} />}</Field>
          <Field label="Quantity in stock">{(id) => <Input id={id} type="number" min="0" value={f.quantity} onChange={(e) => setF({ ...f, quantity: Number(e.target.value) })} />}</Field></div>
        <Field label="Notes">{(id) => <Textarea id={id} rows={2} value={f.notes ?? ""} onChange={(e) => setF({ ...f, notes: e.target.value })} />}</Field>
      </form>
    </Dialog>
    <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} title="Delete this product?" body="It is removed from your shelf and detached from any routine steps." onConfirm={() => { data.routines.forEach((r) => r.steps.some((s) => s.productId === confirm!.id) && put("routines", { ...r, steps: r.steps.map((s) => (s.productId === confirm!.id ? { ...s, productId: undefined } : s)) })); del("products", confirm!.id); toast("Product deleted"); }} />
  </>);
}
