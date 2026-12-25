"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, CheckSquare, ClipboardList, Dumbbell, Flower2, NotebookPen, Search, ShoppingBasket, Target, Wallet, ScrollText, type LucideIcon } from "lucide-react";
import { Dialog } from "@/components/ui/kit";
import { useStore } from "@/lib/store";
import { useApp } from "./app-context";
import { stripHtml } from "@/lib/utils";
import { fmtShort } from "@/lib/dates";
import { catName } from "@/lib/domain";

interface Hit { key: string; group: string; title: string; sub?: string; href: string; icon: LucideIcon }

export function SearchDialog() {
  const { searchOpen, setSearchOpen } = useApp();
  const { data } = useStore();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!searchOpen) { setQ(""); setIdx(0); } }, [searchOpen]);

  const index = useMemo<(Hit & { text: string })[]>(() => {
    const h: (Hit & { text: string })[] = [];
    const add = (group: string, icon: LucideIcon, key: string, title: string, href: string, sub = "", extra = "") => h.push({ key, group, icon, title, sub, href, text: `${title} ${sub} ${extra}`.toLowerCase() });
    data.tasks.forEach((t) => add("Tasks", CheckSquare, t.id, t.title, `/work?open=${t.id}`, `${t.status}${t.due ? " · due " + fmtShort(t.due) : ""}`, t.description));
    data.projects.forEach((p) => add("Projects", CheckSquare, p.id, p.name, "/work", "Project", p.description));
    data.events.forEach((e) => add("Events", CalendarDays, e.id, e.title, `/calendar?date=${e.date}`, fmtShort(e.date), `${e.location ?? ""} ${e.notes ?? ""}`));
    data.reminders.forEach((r) => add("Reminders", ClipboardList, r.id, r.title, "/", fmtShort(r.date)));
    data.groceryItems.forEach((g) => add("Groceries", ShoppingBasket, g.id, g.name, "/groceries", data.groceryLists.find((l) => l.id === g.listId)?.name));
    data.recipes.forEach((r) => add("Recipes", ShoppingBasket, r.id, r.title, "/groceries?tab=recipes", `${r.minutes} min`, r.tags.join(" ")));
    data.routines.forEach((r) => add("Routines", Flower2, r.id, r.name, "/self-care", r.kind, r.steps.map((s) => s.title).join(" ")));
    data.products.forEach((p) => add("Products", Flower2, p.id, p.name, "/self-care?tab=products", p.brand, p.category));
    data.workouts.forEach((w) => add("Workouts", Dumbbell, w.id, w.title, "/fitness", `${w.type} · ${fmtShort(w.date)}`, w.exercises.map((e) => e.name).join(" ")));
    data.notes.forEach((n) => add("Notes", NotebookPen, n.id, n.title || "Untitled", `/notebook?open=${n.id}`, n.kind, `${n.tags.join(" ")} ${stripHtml(n.body)}`));
    data.transactions.forEach((t) => add("Transactions", Wallet, t.id, t.note || catName(data.categories, t.categoryId), "/money?tab=transactions", `${t.type} · ${t.amount}`, catName(data.categories, t.categoryId)));
    data.recurring.forEach((r) => add("Bills & subscriptions", Wallet, r.id, r.name, "/money?tab=recurring", r.kind));
    data.savingsGoals.forEach((s) => add("Savings goals", Wallet, s.id, s.name, "/money?tab=savings"));
    data.habits.forEach((x) => add("Habits", Target, x.id, x.name, "/habits", x.frequency));
    data.goals.forEach((g) => add("Goals", Target, g.id, g.title, "/habits?tab=goals", g.area, g.description));
    data.rules.forEach((r) => add("Personal system", ScrollText, r.id, r.title, "/rules", "", r.description));
    return h;
  }, [data]);

  const hits = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    return index.filter((i) => terms.every((t) => i.text.includes(t))).slice(0, 40);
  }, [q, index]);
  useEffect(() => setIdx(0), [q]);
  useEffect(() => { listRef.current?.querySelector(`[data-i="${idx}"]`)?.scrollIntoView({ block: "nearest" }); }, [idx]);

  const go = (h: Hit) => { setSearchOpen(false); router.push(h.href); };
  const groups = hits.reduce<Record<string, number[]>>((m, h, i) => ((m[h.group] ||= []).push(i), m), {});

  return (
    <Dialog open={searchOpen} onClose={() => setSearchOpen(false)} title="Search everything" wide>
      <div className="flex items-center gap-2 rounded-md border border-line-strong bg-paper px-3 focus-within:border-forest focus-within:ring-2 focus-within:ring-forest/20">
        <Search size={16} className="text-faint" />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tasks, notes, events, recipes, expenses…" aria-label="Search query" className="h-10 flex-1 bg-transparent text-sm outline-none"
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(hits.length - 1, i + 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); }
            if (e.key === "Enter" && hits[idx]) go(hits[idx]);
          }} />
      </div>
      <div ref={listRef} className="scroll-thin mt-3 max-h-[50vh] overflow-y-auto" aria-live="polite">
        {!q.trim() && <p className="py-10 text-center text-sm text-muted">Type to search across every module.<span className="hidden sm:inline"> Use ↑ ↓ and Enter to jump.</span></p>}
        {q.trim() && hits.length === 0 && <p className="py-10 text-center text-sm text-muted">Nothing matches &ldquo;{q}&rdquo;.</p>}
        {Object.entries(groups).map(([g, ids]) => (
          <div key={g} className="mb-2">
            <p className="eyebrow px-2 py-1.5">{g}</p>
            {ids.map((i) => {
              const h = hits[i];
              return (
                <button key={h.key} data-i={i} onClick={() => go(h)} onMouseMove={() => setIdx(i)} className={`flex w-full items-center gap-3 rounded-md px-2 py-2.5 text-left ${idx === i ? "bg-sage" : ""}`}>
                  <h.icon size={16} className="shrink-0 text-forest" /><span className="min-w-0 flex-1 truncate text-sm font-medium">{h.title}</span><span className="hidden max-w-[40%] shrink-0 truncate text-xs text-muted sm:block">{h.sub}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </Dialog>
  );
}
