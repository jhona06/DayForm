"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChefHat, ChevronLeft, ChevronRight, Pencil, Plus, ReceiptText, ShoppingBasket, Trash2, X } from "lucide-react";
import { useProfile, useStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { Badge, Button, Checkbox, ConfirmDialog, Dialog, Empty, Field, IconButton, Input, PageHeader, Progress, Select, Tabs, Textarea } from "@/components/ui/kit";
import { addDays, fmtShort, startOfWeek, todayISO, weekDays } from "@/lib/dates";
import { cn, money, sum } from "@/lib/utils";
import type { GroceryItem, GroceryList, MealSlot, Recipe } from "@/lib/types";

const SLOTS: MealSlot[] = ["breakfast", "lunch", "dinner", "snack"];
const UNITS = ["pc", "kg", "g", "l", "ml", "pack", "can", "bag", "bottle", "dozen", "tub", "jar"];

export function GroceriesModule() {
  const params = useSearchParams();
  const router = useRouter();
  const tab = (params.get("tab") ?? "lists") as "lists" | "recipes" | "meals";
  const { data } = useStore();
  const go = (t: string) => router.replace(`/groceries?tab=${t}`);
  return (
    <>
      <PageHeader eyebrow="Groceries & meal planning" title="Shop with a plan" subtitle="Lists with budgets, saved recipes and a weekly meal plan that feeds your shopping." />
      <Tabs value={tab} onChange={go} options={[{ value: "lists", label: "Shopping lists", count: data.groceryLists.filter((l) => !l.archived).length }, { value: "recipes", label: "Recipes", count: data.recipes.length }, { value: "meals", label: "Meal plan" }]} />
      <div className="mt-6">{tab === "lists" ? <Lists /> : tab === "recipes" ? <Recipes /> : <MealPlan />}</div>
    </>
  );
}

function ListDialog({ target, onClose, onSaved }: { target: GroceryList | "new" | null; onClose: () => void; onSaved: (id: string) => void }) {
  const { put, del, data } = useStore();
  const { toast } = useToast();
  const [l, setL] = useState<GroceryList>({ id: "", name: "", budget: 0 });
  const [err, setErr] = useState("");
  const [confirm, setConfirm] = useState(false);
  useEffect(() => { if (target) { setL(target === "new" ? { id: "", name: "", budget: 0 } : { ...target }); setErr(""); } }, [target]);
  const editing = target && target !== "new";
  const save = () => {
    if (!l.name.trim()) return setErr("Name the list.");
    if (l.budget < 0) return setErr("Budget cannot be negative.");
    const [saved] = put("groceryLists", { ...l, name: l.name.trim() });
    toast(editing ? "List updated" : "List created"); onSaved(saved.id); onClose();
  };
  return (<>
    <Dialog open={!!target} onClose={onClose} title={editing ? "Edit list" : "New shopping list"} footer={<>{editing && <IconButton icon={Trash2} label="Delete list" className="mr-auto" onClick={() => setConfirm(true)} />}<Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save}>Save</Button></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label="List name" error={err}>{(id) => <Input id={id} value={l.name} onChange={(e) => { setL({ ...l, name: e.target.value }); setErr(""); }} invalid={!!err} maxLength={60} />}</Field>
        <Field label="Budget" hint="Set 0 for no budget.">{(id) => <Input id={id} type="number" min="0" step="1" value={l.budget} onChange={(e) => setL({ ...l, budget: Number(e.target.value) })} />}</Field>
      </form>
    </Dialog>
    <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} title="Delete this list?" body="The list and all of its items will be removed." onConfirm={() => { del("groceryItems", data.groceryItems.filter((i) => i.listId === l.id).map((i) => i.id)); del("groceryLists", l.id); toast("List deleted"); onClose(); }} />
  </>);
}

function Lists() {
  const { data, put, del } = useStore();
  const { profile } = useProfile();
  const { toast } = useToast();
  const [sel, setSel] = useState<string>("");
  const [dlg, setDlg] = useState<GroceryList | "new" | null>(null);
  const [finish, setFinish] = useState(false);
  const lists = data.groceryLists.filter((l) => !l.archived);
  const current = lists.find((l) => l.id === sel) ?? lists[0];
  const items = data.groceryItems.filter((i) => i.listId === current?.id);
  const cur = profile.currency;
  const [form, setForm] = useState({ name: "", quantity: "1", unit: "pc", price: "", categoryId: "" });
  const [err, setErr] = useState("");
  const cats = data.categories.filter((c) => c.scope === "grocery");
  const est = sum(items.map((i) => i.quantity * i.price));
  const checked = items.filter((i) => i.checked);
  const spent = sum(checked.map((i) => i.quantity * i.price));

  const add = () => {
    const q = Number(form.quantity), p = form.price === "" ? 0 : Number(form.price);
    if (!form.name.trim()) return setErr("Enter an item name.");
    if (!(q > 0)) return setErr("Quantity must be above zero.");
    if (p < 0 || Number.isNaN(p)) return setErr("Price must be zero or more.");
    put("groceryItems", { listId: current!.id, name: form.name.trim(), quantity: q, unit: form.unit, price: p, categoryId: form.categoryId || undefined, checked: false });
    setForm({ ...form, name: "", price: "", quantity: "1" }); setErr("");
  };
  const groups = useMemo(() => {
    const m = new Map<string, GroceryItem[]>();
    items.forEach((i) => { const k = i.categoryId ?? ""; m.set(k, [...(m.get(k) ?? []), i]); });
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [items]);

  if (lists.length === 0)
    return (<><Empty icon={ShoppingBasket} title="No shopping lists" body="Create a list, set a budget and watch the estimate update as you add items." action={<Button icon={Plus} onClick={() => setDlg("new")}>New list</Button>} /><ListDialog target={dlg} onClose={() => setDlg(null)} onSaved={setSel} /></>);

  return (
    <div className="grid gap-10 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside>
        <div className="mb-2 flex items-center justify-between"><h2 className="eyebrow">Lists</h2><IconButton icon={Plus} label="New list" onClick={() => setDlg("new")} /></div>
        <ul>{lists.map((l) => {
          const li = data.groceryItems.filter((i) => i.listId === l.id);
          const t = sum(li.map((i) => i.quantity * i.price));
          const active = l.id === current?.id;
          return (<li key={l.id}><button onClick={() => setSel(l.id)} className={cn("w-full border-b border-line px-2 py-3 text-left", active && "bg-sage")}>
            <div className="flex justify-between text-sm font-semibold"><span className="truncate">{l.name}</span><span className="tnum text-xs font-normal text-muted">{li.filter((i) => i.checked).length}/{li.length}</span></div>
            {l.budget > 0 && <><Progress value={(t / l.budget) * 100} color={t > l.budget ? "var(--color-terracotta-deep)" : undefined} className="mt-2" label="Budget used" /><p className="tnum mt-1 text-xs text-muted">{money(t, cur)} of {money(l.budget, cur)}</p></>}
          </button></li>);
        })}</ul>
      </aside>
      <section>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="text-xl font-bold">{current.name}</h2>
            <p className="tnum mt-1 text-sm text-muted">Estimated <strong className="text-ink">{money(est, cur)}</strong>{current.budget > 0 && <> · {est > current.budget ? <span className="font-semibold text-terracotta-deep">{money(est - current.budget, cur)} over budget</span> : <>{money(current.budget - est, cur)} left of {money(current.budget, cur)}</>}</>}</p></div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto"><Button variant="secondary" icon={Pencil} onClick={() => setDlg(current)}>Edit</Button><Button icon={ReceiptText} disabled={checked.length === 0} onClick={() => setFinish(true)}>Record spending ({money(spent, cur)})</Button></div>
        </div>
        {current.budget > 0 && <Progress value={(est / current.budget) * 100} color={est > current.budget ? "var(--color-terracotta-deep)" : undefined} className="mb-5 !h-2" label="Budget" />}
        <form onSubmit={(e) => { e.preventDefault(); add(); }} className="mb-5 grid grid-cols-2 gap-2 border-y border-line py-3 sm:grid-cols-[1fr_72px_90px_100px_140px_auto]" noValidate>
          <Input aria-label="Item name" className="col-span-2 sm:col-span-1" placeholder="Add item" value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); setErr(""); }} invalid={!!err} />
          <Input aria-label="Quantity" type="number" min="0" step="any" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
          <Select aria-label="Unit" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>{UNITS.map((u) => <option key={u}>{u}</option>)}</Select>
          <Input aria-label="Price per unit" type="number" min="0" step="0.01" placeholder="Price" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
          <Select aria-label="Category" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}><option value="">No category</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
          <Button type="submit" icon={Plus}>Add</Button>
          {err && <p role="alert" className="col-span-full text-xs font-medium text-terracotta-deep">{err}</p>}
        </form>
        {items.length === 0 ? <Empty icon={ShoppingBasket} title="This list is empty" body="Add items above, or send ingredients from a recipe or your meal plan." /> : groups.map(([cid, list]) => (
          <div key={cid} className="mb-5"><h3 className="eyebrow mb-1">{cats.find((c) => c.id === cid)?.name ?? "Other"}</h3>
            {[...list].sort((a, b) => Number(a.checked) - Number(b.checked)).map((i) => (
              <div key={i.id} className="group flex items-center gap-3 border-b border-line py-2">
                <Checkbox checked={i.checked} onChange={(v) => put("groceryItems", { ...i, checked: v })} label={`Check off ${i.name}`} />
                <span className={cn("flex-1 text-sm font-medium", i.checked && "text-faint line-through")}>{i.name}</span>
                <span className="tnum text-xs text-muted">{i.quantity} {i.unit}</span>
                <span className="tnum w-16 text-right text-sm">{i.price ? money(i.quantity * i.price, cur) : "—"}</span>
                <IconButton icon={X} label={`Remove ${i.name}`} size={14} className="hover-reveal opacity-0 focus:opacity-100 group-hover:opacity-100" onClick={() => del("groceryItems", i.id)} />
              </div>))}
          </div>))}
        {checked.length > 0 && <button className="text-xs font-medium text-muted underline" onClick={() => items.filter((i) => i.checked).forEach((i) => put("groceryItems", { ...i, checked: false }))}>Uncheck all</button>}
      </section>
      <ListDialog target={dlg} onClose={() => setDlg(null)} onSaved={setSel} />
      <ConfirmDialog open={finish} onClose={() => setFinish(false)} confirmLabel="Record expense" title="Record this shop as an expense?" body={`Adds a ${money(spent, cur)} Groceries expense to Money for ${checked.length} checked items, then clears them from the list. Your budgets update immediately.`}
        onConfirm={() => { put("transactions", { type: "expense", amount: Math.round(spent * 100) / 100, categoryId: "cat-expense-groceries", date: todayISO(), note: `${current.name} shop` }); del("groceryItems", checked.map((i) => i.id)); toast("Expense recorded in Money"); }} />
    </div>
  );
}

function RecipeDialog({ target, onClose }: { target: Recipe | "new" | null; onClose: () => void }) {
  const { data, put, del } = useStore();
  const { profile } = useProfile();
  const { toast } = useToast();
  const blank: Recipe = { id: "", title: "", servings: 2, minutes: 30, ingredients: [], instructions: "", tags: [] };
  const [r, setR] = useState<Recipe>(blank);
  const [err, setErr] = useState("");
  const [tags, setTags] = useState("");
  const [listId, setListId] = useState("");
  const [confirm, setConfirm] = useState(false);
  useEffect(() => { if (target) { const v = target === "new" ? blank : { ...target, ingredients: target.ingredients.map((x) => ({ ...x })) }; setR(v); setTags(v.tags.join(", ")); setErr(""); setListId(data.groceryLists.find((l) => !l.archived)?.id ?? ""); } // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  const editing = target && target !== "new";
  const upIng = (i: number, p: Partial<Recipe["ingredients"][number]>) => setR({ ...r, ingredients: r.ingredients.map((x, k) => (k === i ? { ...x, ...p } : x)) });
  const save = () => {
    if (!r.title.trim()) return setErr("Name the recipe.");
    if (!(r.servings > 0) || !(r.minutes >= 0)) return setErr("Servings and time must be valid numbers.");
    put("recipes", { ...r, title: r.title.trim(), tags: tags.split(",").map((t) => t.trim()).filter(Boolean), ingredients: r.ingredients.filter((i) => i.name.trim()) });
    toast("Recipe saved"); onClose();
  };
  const toList = () => {
    if (!listId) return toast("Create a shopping list first", "err");
    const ing = r.ingredients.filter((i) => i.name.trim());
    ing.forEach((i) => put("groceryItems", { listId, name: i.name, quantity: i.quantity, unit: i.unit, price: i.price, checked: false }));
    toast(`${ing.length} ingredients added to your list`);
  };
  return (<>
    <Dialog open={!!target} onClose={onClose} wide title={editing ? "Edit recipe" : "New recipe"} footer={<>{editing && <IconButton icon={Trash2} label="Delete recipe" className="mr-auto" onClick={() => setConfirm(true)} />}<Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save}>Save recipe</Button></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label="Title" error={err}>{(id) => <Input id={id} value={r.title} onChange={(e) => { setR({ ...r, title: e.target.value }); setErr(""); }} invalid={!!err} />}</Field>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Field label="Servings">{(id) => <Input id={id} type="number" min="1" value={r.servings} onChange={(e) => setR({ ...r, servings: Number(e.target.value) })} />}</Field>
          <Field label="Minutes">{(id) => <Input id={id} type="number" min="0" value={r.minutes} onChange={(e) => setR({ ...r, minutes: Number(e.target.value) })} />}</Field>
          <Field label="Tags" className="col-span-2 sm:col-span-1">{(id) => <Input id={id} value={tags} onChange={(e) => setTags(e.target.value)} placeholder="quick, vegetarian" />}</Field>
        </div>
        <div><p className="mb-2 text-[13px] font-medium">Ingredients</p>
          {r.ingredients.map((i, k) => (
            <div key={k} className="mb-2 grid grid-cols-2 gap-1.5 sm:grid-cols-[1fr_64px_80px_80px_auto]">
              <Input aria-label="Ingredient" className="col-span-2 sm:col-span-1" value={i.name} onChange={(e) => upIng(k, { name: e.target.value })} /><Input aria-label="Quantity" type="number" step="any" min="0" value={i.quantity} onChange={(e) => upIng(k, { quantity: Number(e.target.value) })} />
              <Select aria-label="Unit" value={i.unit} onChange={(e) => upIng(k, { unit: e.target.value })}>{UNITS.map((u) => <option key={u}>{u}</option>)}</Select><Input aria-label="Price" type="number" step="0.01" min="0" value={i.price} onChange={(e) => upIng(k, { price: Number(e.target.value) })} />
              <IconButton icon={X} label="Remove ingredient" onClick={() => setR({ ...r, ingredients: r.ingredients.filter((_, n) => n !== k) })} />
            </div>))}
          <Button variant="secondary" size="sm" icon={Plus} onClick={() => setR({ ...r, ingredients: [...r.ingredients, { name: "", quantity: 1, unit: "pc", price: 0 }] })}>Add ingredient</Button>
          {r.ingredients.length > 0 && <p className="tnum mt-2 text-xs text-muted">Estimated cost {money(sum(r.ingredients.map((i) => i.quantity * i.price)), profile.currency)}</p>}
        </div>
        <Field label="Instructions">{(id) => <Textarea id={id} rows={4} value={r.instructions} onChange={(e) => setR({ ...r, instructions: e.target.value })} />}</Field>
        {editing && r.ingredients.length > 0 && <div className="flex items-end gap-2 border-t border-line pt-4"><Field label="Add ingredients to list" className="flex-1">{(id) => <Select id={id} value={listId} onChange={(e) => setListId(e.target.value)}>{data.groceryLists.filter((l) => !l.archived).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</Select>}</Field><Button variant="secondary" onClick={toList}>Add</Button></div>}
      </form>
    </Dialog>
    <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} title="Delete this recipe?" body="Meal plan entries that use it keep their title." onConfirm={() => { del("recipes", r.id); toast("Recipe deleted"); onClose(); }} />
  </>);
}

function Recipes() {
  const { data } = useStore();
  const { profile } = useProfile();
  const [dlg, setDlg] = useState<Recipe | "new" | null>(null);
  const [q, setQ] = useState("");
  const list = data.recipes.filter((r) => `${r.title} ${r.tags.join(" ")} ${r.ingredients.map((i) => i.name).join(" ")}`.toLowerCase().includes(q.toLowerCase()));
  return (<>
    <div className="mb-5 flex flex-wrap gap-2"><Input aria-label="Search recipes" placeholder="Search recipes or ingredients" className="w-full sm:max-w-xs" value={q} onChange={(e) => setQ(e.target.value)} /><Button className="sm:ml-auto" icon={Plus} onClick={() => setDlg("new")}>New recipe</Button></div>
    {list.length === 0 ? <Empty icon={ChefHat} title={data.recipes.length ? "No recipes match" : "No saved recipes"} body="Save the meals you cook often. Their ingredients can be sent to any shopping list and scheduled in your meal plan." action={!data.recipes.length && <Button icon={Plus} onClick={() => setDlg("new")}>New recipe</Button>} /> : (
      <div className="grid gap-x-8 md:grid-cols-2 xl:grid-cols-3">{list.map((r) => (
        <button key={r.id} onClick={() => setDlg(r)} className="border-b border-line py-4 text-left hover:bg-sage-soft/50">
          <h3 className="font-semibold">{r.title}</h3>
          <p className="tnum mt-1 text-xs text-muted">{r.minutes} min · serves {r.servings} · {money(sum(r.ingredients.map((i) => i.quantity * i.price)), profile.currency)}</p>
          <div className="mt-2 flex flex-wrap gap-1">{r.tags.map((t) => <Badge key={t}>{t}</Badge>)}</div>
        </button>))}</div>)}
    <RecipeDialog target={dlg} onClose={() => setDlg(null)} />
  </>);
}

function MealPlan() {
  const { data, put, del } = useStore();
  const { profile } = useProfile();
  const { toast } = useToast();
  const today = todayISO();
  const [anchor, setAnchor] = useState(today);
  const [cell, setCell] = useState<{ date: string; slot: MealSlot } | null>(null);
  const [recipeId, setRecipeId] = useState("");
  const [title, setTitle] = useState("");
  const [push, setPush] = useState(false);
  const [listId, setListId] = useState("");
  const days = weekDays(anchor, profile.weekStartsOn);
  const entries = data.mealPlan.filter((m) => days.includes(m.date));
  const lists = data.groceryLists.filter((l) => !l.archived);
  const open = (date: string, slot: MealSlot) => { setCell({ date, slot }); setRecipeId(""); setTitle(""); };
  const addEntry = () => {
    const rec = data.recipes.find((r) => r.id === recipeId);
    const t = rec?.title ?? title.trim();
    if (!t) return;
    put("mealPlan", { date: cell!.date, slot: cell!.slot, recipeId: rec?.id, title: t });
    setCell(null);
  };
  const sendWeek = () => {
    const ings = entries.flatMap((e) => data.recipes.find((r) => r.id === e.recipeId)?.ingredients ?? []);
    ings.forEach((i) => put("groceryItems", { listId, name: i.name, quantity: i.quantity, unit: i.unit, price: i.price, checked: false }));
    toast(`${ings.length} ingredients added to your list`); setPush(false);
  };
  const names = days;
  return (<>
    <div className="mb-4 flex flex-wrap items-center gap-2"><IconButton icon={ChevronLeft} label="Previous week" onClick={() => setAnchor(addDays(anchor, -7))} /><span className="min-w-0 flex-1 text-center font-semibold sm:min-w-40 sm:flex-none">{fmtShort(startOfWeek(anchor, profile.weekStartsOn))} – {fmtShort(addDays(startOfWeek(anchor, profile.weekStartsOn), 6))}</span><IconButton icon={ChevronRight} label="Next week" onClick={() => setAnchor(addDays(anchor, 7))} /><Button size="sm" variant="ghost" onClick={() => setAnchor(today)}>This week</Button>
      <Button className="w-full sm:ml-auto sm:w-auto" variant="secondary" icon={ShoppingBasket} disabled={!entries.some((e) => e.recipeId)} onClick={() => { setListId(lists[0]?.id ?? ""); setPush(true); }}>Add week&apos;s ingredients to a list</Button></div>
    <div className="space-y-4 md:hidden">
      {days.map((d) => (
        <section key={d} className={cn("rounded-lg border border-line p-3", d === today && "bg-sage-soft")}>
          <h3 className={cn("mb-2 text-sm font-semibold", d === today && "text-forest-deep")}>{new Intl.DateTimeFormat("en-US", { weekday: "long", month: "short", day: "numeric" }).format(new Date(d + "T00:00"))}</h3>
          {SLOTS.map((s) => {
            const es = entries.filter((e) => e.date === d && e.slot === s);
            return (
              <div key={s} className="border-t border-line py-2">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <p className="eyebrow capitalize">{s}</p>
                  <button aria-label={`Plan ${s} on ${d}`} onClick={() => open(d, s)} className="inline-flex h-9 items-center gap-1 rounded-md px-2 text-xs font-medium text-forest hover:bg-sage"><Plus size={13} />Add</button>
                </div>
                {es.length === 0 ? <p className="text-xs text-faint">Nothing planned</p> : es.map((e) => (
                  <div key={e.id} className="mb-1 flex items-start gap-1 rounded bg-sage px-2 py-1.5 text-sm font-medium text-forest-deep">
                    <span className="flex-1">{e.title}</span>
                    <button aria-label={`Remove ${e.title}`} onClick={() => del("mealPlan", e.id)} className="p-1"><X size={14} /></button>
                  </div>
                ))}
              </div>
            );
          })}
        </section>
      ))}
    </div>
    <div className="hidden overflow-x-auto md:block"><div className="grid min-w-[760px] grid-cols-[84px_repeat(7,minmax(0,1fr))] border-l border-t border-line">
      <div className="border-b border-r border-line" />
      {names.map((d) => <div key={d} className={cn("border-b border-r border-line px-2 py-1.5 text-xs font-semibold", d === today ? "bg-sage text-forest-deep" : "bg-paper text-muted")}>{new Intl.DateTimeFormat("en-US", { weekday: "short", day: "numeric" }).format(new Date(d + "T00:00"))}</div>)}
      {SLOTS.map((s) => (<div key={s} className="contents">
        <div className="eyebrow border-b border-r border-line bg-paper px-2 py-3 capitalize">{s}</div>
        {days.map((d) => { const es = entries.filter((e) => e.date === d && e.slot === s); return (
          <div key={d + s} className="group min-h-16 border-b border-r border-line p-1">
            {es.map((e) => <div key={e.id} className="mb-1 flex items-start gap-1 rounded bg-sage px-1.5 py-1 text-xs font-medium text-forest-deep"><span className="flex-1">{e.title}</span><button aria-label={`Remove ${e.title}`} onClick={() => del("mealPlan", e.id)} className="opacity-50 hover:opacity-100"><X size={12} /></button></div>)}
            <button aria-label={`Plan ${s} on ${d}`} onClick={() => open(d, s)} className="flex w-full justify-center rounded py-0.5 text-faint opacity-0 hover:bg-sage-soft group-hover:opacity-100 focus:opacity-100"><Plus size={13} /></button>
          </div>); })}
      </div>))}
    </div></div>
    <Dialog open={!!cell} onClose={() => setCell(null)} title={cell ? `Plan ${cell.slot}` : ""} description={cell ? fmtShort(cell.date) : ""} footer={<><Button variant="secondary" onClick={() => setCell(null)}>Cancel</Button><Button onClick={addEntry} disabled={!recipeId && !title.trim()}>Add to plan</Button></>}>
      <div className="space-y-4">
        <Field label="Saved recipe">{(id) => <Select id={id} value={recipeId} onChange={(e) => setRecipeId(e.target.value)}><option value="">Choose a recipe…</option>{data.recipes.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}</Select>}</Field>
        <Field label="Or a quick meal">{(id) => <Input id={id} value={title} disabled={!!recipeId} onChange={(e) => setTitle(e.target.value)} placeholder="Leftovers, takeaway, …" />}</Field>
      </div>
    </Dialog>
    <Dialog open={push} onClose={() => setPush(false)} title="Add ingredients to a list" footer={<><Button variant="secondary" onClick={() => setPush(false)}>Cancel</Button><Button disabled={!listId} onClick={sendWeek}>Add ingredients</Button></>}>
      {lists.length === 0 ? <p className="text-sm text-muted">Create a shopping list first.</p> : <Field label="Shopping list">{(id) => <Select id={id} value={listId} onChange={(e) => setListId(e.target.value)}>{lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</Select>}</Field>}
    </Dialog>
  </>);
}
