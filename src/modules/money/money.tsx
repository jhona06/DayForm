"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, Download, PiggyBank, Pencil, Plus, Receipt, Repeat, Trash2, Wallet, Check, Pause, Play } from "lucide-react";
import { useProfile, useStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { Badge, Button, ConfirmDialog, Dialog, Empty, Field, IconButton, Input, PageHeader, Progress, Section, Segmented, Select, Stat, Tabs } from "@/components/ui/kit";
import { BarChart, Donut, LineChart } from "@/components/charts/charts";
import { addMonths, diffDays, fmtMonth, fmtMonthShort, fmtShort, monthKey, monthRange, nextOccurrence, todayISO } from "@/lib/dates";
import { catColor, catName, monthSummary, recurringMonthly } from "@/lib/domain";
import { cn, money, pct, sum } from "@/lib/utils";
import type { Budget, Recurring, SavingsGoal, Transaction } from "@/lib/types";

type Tab = "overview" | "transactions" | "budgets" | "savings" | "recurring" | "reports";

export function MoneyModule() {
  const params = useSearchParams();
  const router = useRouter();
  const tab = (params.get("tab") ?? "overview") as Tab;
  const { data } = useStore();
  const [month, setMonth] = useState(monthKey(todayISO()));
  const [txDlg, setTxDlg] = useState<Transaction | "new" | null>(null);
  const shift = (n: number) => setMonth(monthKey(addMonths(`${month}-01`, n)));
  return (<>
    <PageHeader eyebrow="Money & finance" title="Where your money goes" subtitle="Every figure on this page is calculated from the transactions, budgets and bills you record."
      actions={<><div className="flex items-center rounded-md border border-line-strong bg-paper"><IconButton icon={ChevronLeft} label="Previous month" onClick={() => shift(-1)} /><span className="min-w-28 text-center text-sm font-semibold sm:min-w-32">{fmtMonth(`${month}-01`)}</span><IconButton icon={ChevronRight} label="Next month" onClick={() => shift(1)} /></div><Button icon={Plus} onClick={() => setTxDlg("new")}>Add transaction</Button></>} />
    <Tabs value={tab} onChange={(t) => router.replace(`/money?tab=${t}`)} options={[{ value: "overview", label: "Overview" }, { value: "transactions", label: "Transactions", count: data.transactions.length }, { value: "budgets", label: "Budgets", count: data.budgets.length }, { value: "savings", label: "Savings goals", count: data.savingsGoals.length }, { value: "recurring", label: "Bills & subscriptions", count: data.recurring.length }, { value: "reports", label: "Reports" }]} />
    <div className="mt-6">
      {tab === "overview" && <Overview month={month} onAdd={() => setTxDlg("new")} />}
      {tab === "transactions" && <Transactions month={month} onEdit={setTxDlg} />}
      {tab === "budgets" && <Budgets month={month} />}
      {tab === "savings" && <Savings />}
      {tab === "recurring" && <RecurringView />}
      {tab === "reports" && <Reports month={month} />}
    </div>
    <TxDialog target={txDlg} onClose={() => setTxDlg(null)} />
  </>);
}

function Overview({ month, onAdd }: { month: string; onAdd: () => void }) {
  const { data } = useStore();
  const { profile } = useProfile();
  const c = profile.currency;
  const s = monthSummary(data, month);
  const prev = monthSummary(data, monthKey(addMonths(`${month}-01`, -1)));
  const slices = Object.entries(s.byCat).map(([k, v]) => ({ label: catName(data.categories, k), value: v, color: catColor(data.categories, k) })).sort((a, b) => b.value - a.value);
  const [a, b] = monthRange(month);
  const days = Number(b.slice(8));
  let run = 0;
  const lastDay = month === monthKey(todayISO()) ? Number(todayISO().slice(8)) : days;
  const cum = Array.from({ length: lastDay }, (_, i) => { const d = `${month}-${String(i + 1).padStart(2, "0")}`; run += sum(s.tx.filter((t) => t.type === "expense" && t.date === d).map((t) => t.amount)); return { label: fmtShort(d), value: run }; });
  const upcoming = data.recurring.filter((r) => r.active && r.kind !== "income").sort((x, y) => x.nextDate.localeCompare(y.nextDate)).slice(0, 4);
  if (data.transactions.length === 0) return <Empty icon={Wallet} title="No transactions yet" body="Record your first income or expense and this page will build your monthly picture: balance, categories, budgets and trends." action={<Button icon={Plus} onClick={onAdd}>Add transaction</Button>} />;
  const delta = (cur: number, p: number) => p === 0 ? null : Math.round(((cur - p) / p) * 100);
  const dExp = delta(s.expense, prev.expense);
  return (<div className="space-y-10">
    <div className="grid grid-cols-2 gap-6 border-y border-line py-5 md:grid-cols-4">
      <Stat label="Income" value={money(s.income, c)} sub={delta(s.income, prev.income) === null ? "No prior month" : `${delta(s.income, prev.income)! >= 0 ? "+" : ""}${delta(s.income, prev.income)}% vs last month`} />
      <Stat label="Spent" value={money(s.expense, c)} sub={dExp === null ? "No prior month" : <span className="inline-flex items-center gap-1">{dExp >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}{Math.abs(dExp)}% vs last month</span>} />
      <Stat label="Net" value={money(s.net, c)} tone={s.net < 0 ? "warn" : undefined} sub={s.net >= 0 ? "Surplus" : "Deficit"} />
      <Stat label="Savings rate" value={s.income ? `${Math.round((s.net / s.income) * 100)}%` : "—"} sub="of income kept" />
    </div>
    <div className="grid gap-10 lg:grid-cols-2">
      <Section title="Spending by category">{slices.length === 0 ? <p className="py-6 text-sm text-muted">No expenses in {fmtMonth(a)}.</p> : <div className="flex flex-wrap items-center gap-6"><Donut data={slices} center={money(s.expense, c, true)} sub="spent" /><ul className="min-w-40 flex-1 space-y-1.5 text-sm">{slices.map((x) => <li key={x.label} className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: x.color }} /><span className="flex-1 truncate">{x.label}</span><span className="tnum text-muted">{money(x.value, c)}</span><span className="tnum w-9 text-right text-xs text-faint">{pct(x.value, s.expense)}%</span></li>)}</ul></div>}</Section>
      <Section title="Cumulative spending" note={fmtMonth(a)}>{s.expense === 0 || cum.length < 2 ? <p className="py-6 text-sm text-muted">Not enough spending yet to chart.</p> : <LineChart points={cum} format={(n) => money(n, c)} color="var(--color-terracotta-deep)" height={150} />}</Section>
      <Section title="Budgets">{s.budgets.length === 0 ? <p className="py-4 text-sm text-muted">Set category budgets in the Budgets tab to track them here.</p> : s.budgets.map((bd) => <BudgetRow key={bd.id} b={bd} />)}</Section>
      <Section title="Next bills & subscriptions">{upcoming.length === 0 ? <p className="py-4 text-sm text-muted">No bills or subscriptions tracked.</p> : upcoming.map((r) => <div key={r.id} className="flex items-center justify-between border-b border-line py-2.5 text-sm last:border-0"><span>{r.name}<span className="ml-2 text-xs text-muted">{diffDays(r.nextDate, todayISO()) < 0 ? <b className="text-terracotta-deep">overdue</b> : fmtShort(r.nextDate)}</span></span><span className="tnum">{money(r.amount, c)}</span></div>)}</Section>
    </div>
  </div>);
}

function BudgetRow({ b }: { b: Budget & { spent: number } }) {
  const { data } = useStore();
  const { profile } = useProfile();
  const p = pct(b.spent, b.limit);
  const over = b.spent > b.limit;
  return (<div className="py-2.5"><div className="mb-1 flex justify-between text-sm"><span className="font-medium">{catName(data.categories, b.categoryId)}</span><span className="tnum text-muted">{money(b.spent, profile.currency)} / {money(b.limit, profile.currency)}</span></div>
    <Progress value={p} color={over ? "var(--color-terracotta-deep)" : p >= 80 ? "var(--color-sand-deep)" : undefined} label={`${catName(data.categories, b.categoryId)} budget`} />
    <p className={cn("mt-0.5 text-xs", over ? "font-semibold text-terracotta-deep" : "text-muted")}>{over ? `${money(b.spent - b.limit, profile.currency)} over` : `${money(b.limit - b.spent, profile.currency)} left`}</p></div>);
}

function Transactions({ month, onEdit }: { month: string; onEdit: (t: Transaction) => void }) {
  const { data, del } = useStore();
  const { profile } = useProfile();
  const { toast } = useToast();
  const [type, setType] = useState("all");
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");
  const [scope, setScope] = useState<"month" | "all">("month");
  const [confirm, setConfirm] = useState<Transaction | null>(null);
  const list = data.transactions.filter((t) => (scope === "all" || t.date.startsWith(month)) && (type === "all" || t.type === type) && (!cat || t.categoryId === cat) && (!q || `${t.note} ${catName(data.categories, t.categoryId)}`.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => b.date.localeCompare(a.date));
  return (<>
    <div className="mb-4 flex flex-wrap items-center gap-2"><Input aria-label="Search transactions" placeholder="Search" className="w-full sm:max-w-52" value={q} onChange={(e) => setQ(e.target.value)} />
      <Select aria-label="Type" className="w-full sm:w-auto" value={type} onChange={(e) => setType(e.target.value)}><option value="all">Income & expenses</option><option value="expense">Expenses</option><option value="income">Income</option></Select>
      <Select aria-label="Category" className="w-full sm:w-auto" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{data.categories.filter((c) => c.scope === "expense" || c.scope === "income").map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
      <Segmented label="Range" value={scope} onChange={setScope} options={[{ value: "month", label: fmtMonthShort(`${month}-01`) }, { value: "all", label: "All time" }]} />
      <span className="tnum w-full text-sm text-muted sm:ml-auto sm:w-auto">{list.length} shown · net {money(sum(list.map((t) => (t.type === "income" ? t.amount : -t.amount))), profile.currency)}</span></div>
    {list.length === 0 ? <Empty icon={Receipt} title="No transactions" body="Nothing matches these filters for the selected period." /> : (<>
      <ul className="md:hidden">{list.map((t) => (
        <li key={t.id} className="flex items-start gap-3 border-b border-line py-3">
          <button className="min-w-0 flex-1 text-left" onClick={() => onEdit(t)}>
            <p className="truncate text-sm font-medium">{t.note || catName(data.categories, t.categoryId)}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted"><span className="tnum">{fmtShort(t.date)}</span><span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full" style={{ background: catColor(data.categories, t.categoryId) }} />{catName(data.categories, t.categoryId)}</span></p>
          </button>
          <span className={cn("tnum shrink-0 text-sm font-medium", t.type === "income" && "text-forest")}>{t.type === "income" ? "+" : "−"}{money(t.amount, profile.currency)}</span>
          <IconButton icon={Trash2} label="Delete transaction" size={14} onClick={() => setConfirm(t)} />
        </li>
      ))}</ul>
      <div className="hidden overflow-x-auto md:block"><table className="w-full min-w-[520px] text-sm"><thead><tr className="eyebrow border-b border-line text-left"><th className="py-2 pr-3 font-semibold">Date</th><th className="pr-3 font-semibold">Description</th><th className="pr-3 font-semibold">Category</th><th className="pr-3 text-right font-semibold">Amount</th><th /></tr></thead>
        <tbody>{list.map((t) => <tr key={t.id} className="group border-b border-line hover:bg-sage-soft/50"><td className="tnum py-2.5 pr-3 text-muted">{fmtShort(t.date)}</td><td className="pr-3"><button className="text-left font-medium hover:underline" onClick={() => onEdit(t)}>{t.note || catName(data.categories, t.categoryId)}</button></td><td className="pr-3"><span className="flex items-center gap-1.5 text-muted"><i className="h-2 w-2 rounded-full" style={{ background: catColor(data.categories, t.categoryId) }} />{catName(data.categories, t.categoryId)}</span></td><td className={cn("tnum pr-3 text-right font-medium", t.type === "income" && "text-forest")}>{t.type === "income" ? "+" : "−"}{money(t.amount, profile.currency)}</td><td className="text-right"><IconButton icon={Trash2} label="Delete transaction" size={14} className="hover-reveal opacity-0 focus:opacity-100 group-hover:opacity-100" onClick={() => setConfirm(t)} /></td></tr>)}</tbody></table></div>
    </>)}
    <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} title="Delete this transaction?" body="Budgets and reports will update." onConfirm={() => { del("transactions", confirm!.id); toast("Transaction deleted"); }} />
  </>);
}

function TxDialog({ target, onClose }: { target: Transaction | "new" | null; onClose: () => void }) {
  const { data, put } = useStore();
  const { toast } = useToast();
  const blank = (): Transaction => ({ id: "", type: "expense", amount: 0, date: todayISO(), note: "", categoryId: "cat-expense-groceries" });
  const [t, setT] = useState<Transaction>(blank());
  const [amt, setAmt] = useState("");
  const [err, setErr] = useState<Record<string, string>>({});
  useEffect(() => { if (target) { const v = target === "new" ? blank() : { ...target }; setT(v); setAmt(v.amount ? String(v.amount) : ""); setErr({}); } }, [target]);
  const cats = data.categories.filter((c) => c.scope === t.type);
  const save = () => {
    const e: Record<string, string> = {};
    const n = Number(amt);
    if (!amt || !(n > 0)) e.amount = "Enter an amount greater than zero.";
    if (!t.date) e.date = "Pick a date.";
    setErr(e); if (Object.keys(e).length) return;
    put("transactions", { ...t, amount: Math.round(n * 100) / 100, note: t.note.trim(), categoryId: t.categoryId && cats.some((c) => c.id === t.categoryId) ? t.categoryId : cats[0]?.id });
    toast(target === "new" ? "Transaction recorded" : "Transaction updated"); onClose();
  };
  return (<Dialog open={!!target} onClose={onClose} title={target === "new" ? "Add transaction" : "Edit transaction"} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save}>Save</Button></>}>
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }} noValidate>
      <Segmented label="Type" value={t.type} onChange={(v) => setT({ ...t, type: v, categoryId: data.categories.find((c) => c.scope === v)?.id })} options={[{ value: "expense", label: "Expense" }, { value: "income", label: "Income" }]} />
      <div className="grid grid-cols-2 gap-3"><Field label="Amount" error={err.amount}>{(id) => <Input id={id} type="number" step="0.01" min="0" inputMode="decimal" value={amt} onChange={(e) => { setAmt(e.target.value); setErr({ ...err, amount: "" }); }} invalid={!!err.amount} />}</Field><Field label="Date" error={err.date}>{(id) => <Input id={id} type="date" value={t.date} onChange={(e) => setT({ ...t, date: e.target.value })} />}</Field></div>
      <Field label="Category">{(id) => <Select id={id} value={t.categoryId ?? ""} onChange={(e) => setT({ ...t, categoryId: e.target.value })}>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>}</Field>
      <Field label="Description">{(id) => <Input id={id} value={t.note} onChange={(e) => setT({ ...t, note: e.target.value })} maxLength={100} />}</Field>
    </form></Dialog>);
}

function Budgets({ month }: { month: string }) {
  const { data, put, del } = useStore();
  const { profile } = useProfile();
  const { toast } = useToast();
  const s = monthSummary(data, month);
  const [dlg, setDlg] = useState<Budget | "new" | null>(null);
  const [b, setB] = useState<Budget>({ id: "", categoryId: "", limit: 0 });
  const [err, setErr] = useState("");
  const free = data.categories.filter((c) => c.scope === "expense" && !data.budgets.some((x) => x.categoryId === c.id && x.id !== b.id));
  useEffect(() => { if (dlg) { setB(dlg === "new" ? { id: "", categoryId: data.categories.find((c) => c.scope === "expense" && !data.budgets.some((x) => x.categoryId === c.id))?.id ?? "", limit: 0 } : { ...dlg }); setErr(""); } // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dlg]);
  const save = () => { if (!b.categoryId) return setErr("Choose a category."); if (!(b.limit > 0)) return setErr("Limit must be greater than zero."); put("budgets", b); toast("Budget saved"); setDlg(null); };
  const totalLimit = sum(s.budgets.map((x) => x.limit)), totalSpent = sum(s.budgets.map((x) => x.spent));
  return (<>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><p className="tnum text-sm text-muted">{s.budgets.length ? <>Budgeted <strong className="text-ink">{money(totalLimit, profile.currency)}</strong> · spent <strong className={totalSpent > totalLimit ? "text-terracotta-deep" : "text-ink"}>{money(totalSpent, profile.currency)}</strong> in {fmtMonth(`${month}-01`)}</> : "Monthly limits per spending category."}</p><Button icon={Plus} onClick={() => setDlg("new")} disabled={free.length === 0 && dlg !== "new" && data.categories.filter((c) => c.scope === "expense").length === data.budgets.length}>New budget</Button></div>
    {s.budgets.length === 0 ? <Empty icon={Wallet} title="No budgets" body="Set a monthly limit for a category like groceries or dining out. Recording expenses updates progress instantly." action={<Button icon={Plus} onClick={() => setDlg("new")}>New budget</Button>} /> : (
      <div className="grid gap-x-10 md:grid-cols-2">{s.budgets.map((x) => <div key={x.id} className="group flex items-start gap-2 border-b border-line"><div className="flex-1"><BudgetRow b={x} /></div><div className="hover-reveal flex pt-2 opacity-0 group-hover:opacity-100"><IconButton icon={Pencil} label="Edit budget" size={14} onClick={() => setDlg(x)} /><IconButton icon={Trash2} label="Delete budget" size={14} onClick={() => { del("budgets", x.id); toast("Budget deleted"); }} /></div></div>)}</div>)}
    <Dialog open={!!dlg} onClose={() => setDlg(null)} title={dlg === "new" ? "New budget" : "Edit budget"} footer={<><Button variant="secondary" onClick={() => setDlg(null)}>Cancel</Button><Button onClick={save}>Save budget</Button></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}><Field label="Category">{(id) => <Select id={id} value={b.categoryId} onChange={(e) => setB({ ...b, categoryId: e.target.value })}>{free.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>}</Field><Field label="Monthly limit" error={err}>{(id) => <Input id={id} type="number" min="0" step="1" value={b.limit || ""} onChange={(e) => { setB({ ...b, limit: Number(e.target.value) }); setErr(""); }} invalid={!!err} />}</Field></form>
    </Dialog></>);
}

function Savings() {
  const { data, put, del } = useStore();
  const { profile } = useProfile();
  const { toast } = useToast();
  const c = profile.currency;
  const [dlg, setDlg] = useState<SavingsGoal | "new" | null>(null);
  const [g, setG] = useState<SavingsGoal>({ id: "", name: "", target: 0, saved: 0 });
  const [err, setErr] = useState("");
  const [add, setAdd] = useState<SavingsGoal | null>(null);
  const [amt, setAmt] = useState("");
  useEffect(() => { if (dlg) { setG(dlg === "new" ? { id: "", name: "", target: 0, saved: 0 } : { ...dlg }); setErr(""); } }, [dlg]);
  const save = () => { if (!g.name.trim()) return setErr("Name the goal."); if (!(g.target > 0)) return setErr("Target must be above zero."); if (g.saved < 0) return setErr("Saved cannot be negative."); put("savingsGoals", { ...g, name: g.name.trim(), deadline: g.deadline || undefined }); toast("Goal saved"); setDlg(null); };
  return (<>
    <div className="mb-5 flex justify-between"><p className="tnum text-sm text-muted">Total saved <strong className="text-ink">{money(sum(data.savingsGoals.map((x) => x.saved)), c)}</strong></p><Button icon={Plus} onClick={() => setDlg("new")}>New goal</Button></div>
    {data.savingsGoals.length === 0 ? <Empty icon={PiggyBank} title="No savings goals" body="Name something you are saving for, set a target and an optional deadline." action={<Button icon={Plus} onClick={() => setDlg("new")}>New goal</Button>} /> : (
      <div className="grid gap-x-10 md:grid-cols-2">{data.savingsGoals.map((x) => { const left = Math.max(0, x.target - x.saved); const months = x.deadline ? Math.max(1, Math.ceil(diffDays(x.deadline, todayISO()) / 30)) : 0; return (
        <article key={x.id} className="border-b border-line py-4"><div className="flex items-start justify-between"><div><h3 className="font-semibold">{x.name}</h3><p className="tnum text-xs text-muted">{money(x.saved, c)} of {money(x.target, c)}{x.deadline ? ` · by ${fmtShort(x.deadline)}` : ""}</p></div><div className="flex"><IconButton icon={Pencil} label="Edit goal" size={14} onClick={() => setDlg(x)} /><IconButton icon={Trash2} label="Delete goal" size={14} onClick={() => { del("savingsGoals", x.id); toast("Goal deleted"); }} /></div></div>
          <div className="mt-3 flex items-center gap-3"><Progress value={pct(x.saved, x.target)} className="flex-1" label={x.name} /><span className="tnum text-xs font-semibold">{pct(x.saved, x.target)}%</span></div>
          <div className="mt-2 flex items-center justify-between text-xs text-muted"><span>{left === 0 ? <Badge tone="green">Goal reached</Badge> : x.deadline ? `${money(left / months, c)} / month needed` : `${money(left, c)} to go`}</span><Button size="sm" variant="secondary" icon={Plus} onClick={() => { setAdd(x); setAmt(""); }}>Add funds</Button></div></article>); })}</div>)}
    <Dialog open={!!dlg} onClose={() => setDlg(null)} title={dlg === "new" ? "New savings goal" : "Edit goal"} footer={<><Button variant="secondary" onClick={() => setDlg(null)}>Cancel</Button><Button onClick={save}>Save goal</Button></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}><Field label="Name" error={err}>{(id) => <Input id={id} value={g.name} onChange={(e) => { setG({ ...g, name: e.target.value }); setErr(""); }} invalid={!!err} />}</Field>
        <div className="grid grid-cols-2 gap-3"><Field label="Target">{(id) => <Input id={id} type="number" min="0" value={g.target || ""} onChange={(e) => setG({ ...g, target: Number(e.target.value) })} />}</Field><Field label="Saved so far">{(id) => <Input id={id} type="number" min="0" value={g.saved} onChange={(e) => setG({ ...g, saved: Number(e.target.value) })} />}</Field></div>
        <Field label="Deadline (optional)">{(id) => <Input id={id} type="date" value={g.deadline ?? ""} onChange={(e) => setG({ ...g, deadline: e.target.value })} />}</Field></form></Dialog>
    <Dialog open={!!add} onClose={() => setAdd(null)} title={`Add funds to ${add?.name ?? ""}`} footer={<><Button variant="secondary" onClick={() => setAdd(null)}>Cancel</Button><Button disabled={!(Number(amt) > 0)} onClick={() => { put("savingsGoals", { ...add!, saved: Math.round((add!.saved + Number(amt)) * 100) / 100 }); toast("Funds added"); setAdd(null); }}>Add funds</Button></>}>
      <Field label="Amount">{(id) => <Input id={id} type="number" min="0" step="0.01" value={amt} onChange={(e) => setAmt(e.target.value)} />}</Field></Dialog></>);
}

function RecurringView() {
  const { data, put, del } = useStore();
  const { profile } = useProfile();
  const { toast } = useToast();
  const c = profile.currency;
  const today = todayISO();
  const [dlg, setDlg] = useState<Recurring | "new" | null>(null);
  const blank = (): Recurring => ({ id: "", kind: "bill", name: "", amount: 0, frequency: "monthly", nextDate: today, active: true, categoryId: "cat-expense-housing" });
  const [r, setR] = useState<Recurring>(blank());
  const [err, setErr] = useState<Record<string, string>>({});
  useEffect(() => { if (dlg) { setR(dlg === "new" ? blank() : { ...dlg }); setErr({}); } // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dlg]);
  const list = [...data.recurring].sort((a, b) => Number(b.active) - Number(a.active) || a.nextDate.localeCompare(b.nextDate));
  const monthlyOut = sum(data.recurring.filter((x) => x.active && x.kind !== "income").map(recurringMonthly));
  const monthlyIn = sum(data.recurring.filter((x) => x.active && x.kind === "income").map(recurringMonthly));
  const post = (x: Recurring) => {
    put("transactions", { type: x.kind === "income" ? "income" : "expense", amount: x.amount, categoryId: x.categoryId, date: today, note: x.name, recurringId: x.id });
    let next = nextOccurrence(x.nextDate, x.frequency === "weekly" ? "weekly" : x.frequency === "yearly" ? "yearly" : "monthly");
    while (next <= today) next = nextOccurrence(next, x.frequency === "weekly" ? "weekly" : x.frequency === "yearly" ? "yearly" : "monthly");
    put("recurring", { ...x, nextDate: next });
    toast(`${x.kind === "income" ? "Income received" : "Marked paid"}. Next on ${fmtShort(next)}.`);
  };
  const save = () => { const e: Record<string, string> = {}; if (!r.name.trim()) e.name = "Enter a name."; if (!(r.amount > 0)) e.amount = "Amount must be above zero."; if (!r.nextDate) e.nextDate = "Pick the next due date."; setErr(e); if (Object.keys(e).length) return; put("recurring", { ...r, name: r.name.trim() }); toast("Saved"); setDlg(null); };
  const cats = data.categories.filter((x) => x.scope === (r.kind === "income" ? "income" : "expense"));
  return (<>
    <div className="mb-5 grid grid-cols-1 gap-4 border-y border-line py-4 sm:grid-cols-3 sm:gap-6"><Stat label="Monthly commitments" value={money(monthlyOut, c)} sub="bills + subscriptions" /><Stat label="Monthly recurring income" value={money(monthlyIn, c)} /><div className="flex items-end sm:justify-end"><Button icon={Plus} onClick={() => setDlg("new")}>Add</Button></div></div>
    {list.length === 0 ? <Empty icon={Repeat} title="No recurring items" body="Add subscriptions, bills and regular income. You will get reminders before bills are due." action={<Button icon={Plus} onClick={() => setDlg("new")}>Add item</Button>} /> : list.map((x) => { const d = diffDays(x.nextDate, today); return (
      <div key={x.id} className={cn("group flex flex-wrap items-center gap-3 border-b border-line py-3", !x.active && "opacity-55")}>
        <div className="min-w-40 flex-1"><button className="font-medium hover:underline" onClick={() => setDlg(x)}>{x.name}</button><p className="text-xs capitalize text-muted">{x.kind} · {x.frequency}</p></div>
        <span className={cn("tnum text-xs", d < 0 && x.active ? "font-semibold text-terracotta-deep" : d <= 3 && x.active ? "font-semibold text-sand-deep" : "text-muted")}>{x.active ? d < 0 ? `Overdue ${-d}d` : d === 0 ? "Due today" : `${fmtShort(x.nextDate)} · in ${d}d` : "Paused"}</span>
        <span className="tnum w-20 text-right font-medium">{money(x.amount, c)}</span>
        <Button size="sm" variant="secondary" icon={Check} disabled={!x.active} onClick={() => post(x)}>{x.kind === "income" ? "Received" : "Mark paid"}</Button>
        <IconButton icon={x.active ? Pause : Play} label={x.active ? "Pause" : "Resume"} size={14} onClick={() => put("recurring", { ...x, active: !x.active })} />
        <IconButton icon={Trash2} label="Delete" size={14} onClick={() => { del("recurring", x.id); toast("Deleted"); }} />
      </div>); })}
    <Dialog open={!!dlg} onClose={() => setDlg(null)} title={dlg === "new" ? "Add recurring item" : "Edit recurring item"} footer={<><Button variant="secondary" onClick={() => setDlg(null)}>Cancel</Button><Button onClick={save}>Save</Button></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }} noValidate>
        <Segmented label="Kind" value={r.kind} onChange={(k) => setR({ ...r, kind: k, categoryId: data.categories.find((x) => x.scope === (k === "income" ? "income" : "expense"))?.id })} options={[{ value: "bill", label: "Bill" }, { value: "subscription", label: "Subscription" }, { value: "income", label: "Income" }]} />
        <Field label="Name" error={err.name}>{(id) => <Input id={id} value={r.name} onChange={(e) => { setR({ ...r, name: e.target.value }); setErr({ ...err, name: "" }); }} invalid={!!err.name} />}</Field>
        <div className="grid grid-cols-2 gap-3"><Field label="Amount" error={err.amount}>{(id) => <Input id={id} type="number" step="0.01" min="0" value={r.amount || ""} onChange={(e) => { setR({ ...r, amount: Number(e.target.value) }); setErr({ ...err, amount: "" }); }} invalid={!!err.amount} />}</Field><Field label="Repeats">{(id) => <Select id={id} value={r.frequency} onChange={(e) => setR({ ...r, frequency: e.target.value as Recurring["frequency"] })}><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="yearly">Yearly</option></Select>}</Field>
          <Field label="Next due" error={err.nextDate}>{(id) => <Input id={id} type="date" value={r.nextDate} onChange={(e) => setR({ ...r, nextDate: e.target.value })} />}</Field><Field label="Category">{(id) => <Select id={id} value={r.categoryId ?? ""} onChange={(e) => setR({ ...r, categoryId: e.target.value })}>{cats.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select>}</Field></div>
      </form></Dialog></>);
}

function Reports({ month }: { month: string }) {
  const { data } = useStore();
  const { profile } = useProfile();
  const { toast } = useToast();
  const c = profile.currency;
  const months = Array.from({ length: 6 }, (_, i) => monthKey(addMonths(`${month}-01`, i - 5)));
  const sums = months.map((m) => ({ m, ...monthSummary(data, m) }));
  const cur = sums[5], prev = sums[4];
  const cats = Object.keys({ ...cur.byCat, ...prev.byCat }).map((k) => ({ k, cur: cur.byCat[k] ?? 0, prev: prev.byCat[k] ?? 0 })).sort((a, b) => b.cur - a.cur);
  const top = [...cur.tx].filter((t) => t.type === "expense").sort((a, b) => b.amount - a.amount).slice(0, 5);
  const exportCsv = () => {
    const rows = [["Date", "Type", "Category", "Description", "Amount"], ...cur.tx.map((t) => [t.date, t.type, catName(data.categories, t.categoryId), t.note, t.amount.toFixed(2)])];
    const csv = rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = `dayform-${month}.csv`; a.click(); toast("Report exported");
  };
  if (data.transactions.length === 0) return <Empty icon={Wallet} title="No data for reports" body="Reports are generated from your transactions. Add some to see monthly trends." />;
  return (<div className="space-y-10"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold">{fmtMonth(`${month}-01`)} report</h2><Button variant="secondary" icon={Download} onClick={exportCsv} disabled={cur.tx.length === 0}>Export month (CSV)</Button></div>
    <div className="grid gap-10 lg:grid-cols-2">
      <Section title="Income vs spending" note="last 6 months"><BarChart data={sums.map((s) => ({ label: fmtMonthShort(`${s.m}-01`), highlight: s.m === month, values: [{ name: "Income", value: s.income, color: "#7C3336" }] }))} height={150} format={(n) => money(n, c)} />
        <div className="mt-6"><BarChart data={sums.map((s) => ({ label: fmtMonthShort(`${s.m}-01`), highlight: s.m === month, values: [{ name: "Spent", value: s.expense, color: "#D68C70" }] }))} height={150} format={(n) => money(n, c)} /></div></Section>
      <Section title="Category change vs last month">{cats.length === 0 ? <p className="text-sm text-muted">No spending this month.</p> : cats.map((x) => { const d = x.prev ? Math.round(((x.cur - x.prev) / x.prev) * 100) : null; return <div key={x.k} className="flex items-center gap-3 border-b border-line py-2 text-sm last:border-0"><span className="flex-1">{catName(data.categories, x.k)}</span><span className="tnum">{money(x.cur, c)}</span><span className={cn("tnum w-16 text-right text-xs", d !== null && d > 0 ? "text-terracotta-deep" : "text-forest")}>{d === null ? "new" : `${d > 0 ? "+" : ""}${d}%`}</span></div>; })}</Section>
      <Section title="Largest expenses">{top.length === 0 ? <p className="text-sm text-muted">No expenses this month.</p> : top.map((t) => <div key={t.id} className="flex justify-between border-b border-line py-2 text-sm last:border-0"><span>{t.note || catName(data.categories, t.categoryId)}<span className="ml-2 text-xs text-muted">{fmtShort(t.date)}</span></span><span className="tnum">{money(t.amount, c)}</span></div>)}</Section>
      <Section title="Summary"><dl className="grid grid-cols-2 gap-y-3 text-sm"><dt className="text-muted">Income</dt><dd className="tnum text-right">{money(cur.income, c)}</dd><dt className="text-muted">Spending</dt><dd className="tnum text-right">{money(cur.expense, c)}</dd><dt className="font-semibold">Net</dt><dd className="tnum text-right font-semibold">{money(cur.net, c)}</dd><dt className="text-muted">6-month average spend</dt><dd className="tnum text-right">{money(sum(sums.map((s) => s.expense)) / 6, c)}</dd><dt className="text-muted">Transactions</dt><dd className="tnum text-right">{cur.tx.length}</dd></dl></Section>
    </div></div>);
}
