"use client";
import { useEffect, useState } from "react";
import { Download, Pencil, Plus, Trash2 } from "lucide-react";
import { useProfile, useStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { Button, ColorPicker, Dialog, Field, IconButton, Input, PageHeader, Section, Select, Segmented } from "@/components/ui/kit";
import { PALETTE } from "@/lib/utils";
import { COLLECTION_NAMES, type Category, type CategoryScope } from "@/lib/types";

const SCOPES: { value: CategoryScope; label: string }[] = [{ value: "task", label: "Tasks" }, { value: "expense", label: "Expenses" }, { value: "income", label: "Income" }, { value: "grocery", label: "Groceries" }, { value: "rule", label: "Rules" }];

export function SettingsModule() {
  const { data, put, del, resetAll } = useStore();
  const { profile, update } = useProfile();
  const { toast } = useToast();
  const [name, setName] = useState(profile.name);
  const [nameErr, setNameErr] = useState("");
  const [scope, setScope] = useState<CategoryScope>("task");
  const [cat, setCat] = useState<Category | "new" | null>(null);
  const [c, setC] = useState<Category>({ id: "", name: "", scope: "task", color: PALETTE[0] });
  const [cerr, setCerr] = useState("");
  const [wipe, setWipe] = useState(false);
  const [wipeText, setWipeText] = useState("");
  useEffect(() => { if (cat) { setC(cat === "new" ? { id: "", name: "", scope, color: PALETTE[data.categories.length % PALETTE.length] } : { ...cat }); setCerr(""); } // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat]);
  const demoCount = COLLECTION_NAMES.reduce((a, k) => a + (data[k] as { demo?: boolean }[]).filter((x) => x.demo).length, 0);

  const saveCat = () => {
    if (!c.name.trim()) return setCerr("Give the category a name.");
    if (data.categories.some((x) => x.scope === c.scope && x.id !== c.id && x.name.toLowerCase() === c.name.trim().toLowerCase())) return setCerr("That name already exists in this group.");
    put("categories", { ...c, name: c.name.trim() }); toast("Category saved"); setCat(null);
  };
  const exportJson = () => {
    const out = Object.fromEntries(COLLECTION_NAMES.map((k) => [k, data[k]]));
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), app: "dayform", data: out }, null, 2)], { type: "application/json" })); a.download = `dayform-export-${new Date().toISOString().slice(0, 10)}.json`; a.click(); toast("Export downloaded");
  };
  const removeDemo = () => {
    COLLECTION_NAMES.forEach((k) => { const ids = (data[k] as { id: string; demo?: boolean }[]).filter((x) => x.demo).map((x) => x.id); if (ids.length) del(k, ids); });
    update({ hasDemo: false }); toast("Demonstration data removed");
  };
  const inUse = (id: string) => data.tasks.some((t) => t.categoryId === id) || data.transactions.some((t) => t.categoryId === id) || data.budgets.some((b) => b.categoryId === id) || data.groceryItems.some((g) => g.categoryId === id) || data.rules.some((r) => r.categoryId === id);

  return (<>
    <PageHeader eyebrow="Preferences" title="Settings" subtitle="Personalise Dayform and manage your data." />
    <div className="grid gap-12 lg:grid-cols-2">
      <Section title="Profile & preferences">
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return setNameErr("Name cannot be empty."); update({ name: name.trim() }); setNameErr(""); toast("Preferences saved"); }}>
          <Field label="Your name" error={nameErr}>{(id) => <Input id={id} value={name} onChange={(e) => { setName(e.target.value); setNameErr(""); }} invalid={!!nameErr} maxLength={40} />}</Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Currency">{(id) => <Select id={id} value={profile.currency} onChange={(e) => update({ currency: e.target.value })}>{["USD", "EUR", "GBP", "PHP", "CAD", "AUD", "JPY", "INR", "SGD"].map((x) => <option key={x}>{x}</option>)}</Select>}</Field>
            <Field label="Week starts on">{(id) => <Select id={id} value={profile.weekStartsOn} onChange={(e) => update({ weekStartsOn: Number(e.target.value) as 0 | 1 })}><option value={1}>Monday</option><option value={0}>Sunday</option></Select>}</Field>
            <Field label="Focus session (min)">{(id) => <Input id={id} type="number" min="5" max="120" value={profile.focusMinutes} onChange={(e) => update({ focusMinutes: Math.min(120, Math.max(5, Number(e.target.value) || 25)) })} />}</Field>
            <Field label="Break (min)">{(id) => <Input id={id} type="number" min="1" max="30" value={profile.breakMinutes} onChange={(e) => update({ breakMinutes: Math.min(30, Math.max(1, Number(e.target.value) || 5)) })} />}</Field>
            <Field label="Weekly active minutes goal" className="col-span-2">{(id) => <Input id={id} type="number" min="10" value={profile.weeklyWorkoutGoalMin} onChange={(e) => update({ weeklyWorkoutGoalMin: Math.max(10, Number(e.target.value) || 150) })} />}</Field></div>
          <Button type="submit">Save name</Button>
          <p className="text-xs text-muted">Other preferences apply as soon as you change them.</p>
        </form>
        <div className="mt-8"><h3 className="mb-2 text-sm font-semibold">Notifications</h3><p className="mb-3 text-sm text-muted">Alerts come from your own data: due and overdue tasks, event reminders, bills, expiring products and budgets near their limit.</p><Button variant="secondary" onClick={() => { update({ dismissedNotifications: [] }); toast("Notifications restored"); }}>Restore dismissed notifications</Button></div>
      </Section>
      <Section title="Categories" action={<Button size="sm" icon={Plus} onClick={() => setCat("new")}>New</Button>}>
        <div className="mb-3 overflow-x-auto"><Segmented label="Category group" value={scope} onChange={setScope} options={SCOPES} /></div>
        {data.categories.filter((x) => x.scope === scope).map((x) => <div key={x.id} className="flex items-center gap-3 border-b border-line py-2"><i className="h-3 w-3 rounded-sm" style={{ background: x.color }} /><span className="flex-1 text-sm">{x.name}</span><IconButton icon={Pencil} label={`Edit ${x.name}`} size={14} onClick={() => setCat(x)} /><IconButton icon={Trash2} label={`Delete ${x.name}`} size={14} onClick={() => { if (inUse(x.id)) return toast("This category is in use. Reassign its items first.", "err"); del("categories", x.id); toast("Category deleted"); }} /></div>)}
      </Section>
      <Section title="Your data" className="lg:col-span-2"><div id="data" className="grid gap-6 md:grid-cols-3">
        <div><h3 className="text-sm font-semibold">Export</h3><p className="mb-3 mt-1 text-sm text-muted">Download everything as a JSON file. Monthly money reports can be exported from Money &rarr; Reports.</p><Button variant="secondary" icon={Download} onClick={exportJson}>Export all data</Button></div>
        <div><h3 className="text-sm font-semibold">Demonstration data</h3><p className="mb-3 mt-1 text-sm text-muted">{demoCount ? `${demoCount} sample records are mixed into your workspace. Records you created yourself are kept.` : "No demonstration data in your workspace."}</p><Button variant="secondary" disabled={!demoCount} onClick={removeDemo}>Remove demo data</Button></div>
        <div><h3 className="text-sm font-semibold text-terracotta-deep">Reset workspace</h3><p className="mb-3 mt-1 text-sm text-muted">Permanently deletes all data and returns to onboarding.</p><Button variant="danger" onClick={() => { setWipe(true); setWipeText(""); }}>Delete everything</Button></div></div></Section>
    </div>
    <Dialog open={!!cat} onClose={() => setCat(null)} title={cat === "new" ? "New category" : "Edit category"} footer={<><Button variant="secondary" onClick={() => setCat(null)}>Cancel</Button><Button onClick={saveCat}>Save</Button></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); saveCat(); }}>
        <Field label="Name" error={cerr}>{(id) => <Input id={id} value={c.name} onChange={(e) => { setC({ ...c, name: e.target.value }); setCerr(""); }} invalid={!!cerr} maxLength={30} />}</Field>
        {cat === "new" && <Field label="Group">{(id) => <Select id={id} value={c.scope} onChange={(e) => setC({ ...c, scope: e.target.value as CategoryScope })}>{SCOPES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</Select>}</Field>}
        <Field label="Colour">{() => <ColorPicker value={c.color} onChange={(x) => setC({ ...c, color: x })} colors={PALETTE} />}</Field>
      </form>
    </Dialog>
    <Dialog open={wipe} onClose={() => setWipe(false)} title="Delete all data?" footer={<><Button variant="secondary" onClick={() => setWipe(false)}>Cancel</Button><Button variant="danger" disabled={wipeText !== "DELETE"} onClick={async () => { try { await resetAll(); location.href = "/"; } catch { toast("Could not reset. Try again.", "err"); } }}>Delete everything</Button></>}>
      <p className="mb-4 text-sm text-muted">This cannot be undone. Export your data first if you may want it back.</p>
      <Field label="Type DELETE to confirm">{(id) => <Input id={id} value={wipeText} onChange={(e) => setWipeText(e.target.value)} />}</Field>
    </Dialog>
  </>);
}
