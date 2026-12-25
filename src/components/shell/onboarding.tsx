"use client";
import { useState } from "react";
import { ArrowRight, CalendarDays, CheckSquare, Dumbbell, Flower2, NotebookPen, ShoppingBasket, Sparkles, Target, Wallet } from "lucide-react";
import { useStore } from "@/lib/store";
import { COLLECTION_NAMES, type ColName } from "@/lib/types";
import { defaultCategories, defaultProfile } from "@/lib/domain";
import { demoData } from "@/lib/seed";
import { Button, Field, Input } from "@/components/ui/kit";
import { Logo } from "./app-shell";

const FEATURES = [
  [CheckSquare, "Work", "Projects, tasks, Kanban and focus sessions"], [CalendarDays, "Calendar", "Events, deadlines and routines together"],
  [ShoppingBasket, "Groceries", "Lists, budgets, recipes and meal plans"], [Flower2, "Self-care", "Routines, skincare and product shelf"],
  [Dumbbell, "Fitness", "Workout log, schedule and goals"], [Wallet, "Money", "Budgets, bills and monthly reports"],
  [NotebookPen, "Notebook", "Notes, journal and templates"], [Target, "Habits", "Streaks, goals and milestones"],
] as const;

export function Onboarding() {
  const { put, resetAll, flush } = useStore();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const start = async (demo: boolean) => {
    if (!name.trim()) { setError("Tell us what to call you so Dayform can greet you properly."); return; }
    setBusy(true);
    try {
      await resetAll();
      put("categories", defaultCategories());
      if (demo) {
        const d = demoData();
        (Object.keys(d) as ColName[]).forEach((k) => (d[k] as unknown[])?.length && put(k, d[k] as never));
      }
      await flush();
      put("profile", { ...defaultProfile(name.trim()), hasDemo: demo });
      await flush();
    } catch {
      setError("Something went wrong while setting up. Please try again.");
      setBusy(false);
    }
  };
  void COLLECTION_NAMES;

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="order-2 flex flex-col justify-between bg-forest px-5 py-8 text-ivory sm:px-14 sm:py-10 lg:order-1">
        <div className="[&_span]:text-ivory"><Logo size={32} /></div>
        <div className="my-8 max-w-lg lg:my-14">
          <p className="font-serif text-3xl leading-tight sm:text-5xl">One calm place for the whole of your day.</p>
          <p className="mt-4 text-[15px] leading-relaxed text-sage sm:mt-5">Tasks, schedule, routines, workouts, money and notes share one memory, so finishing a workout or paying a bill updates everything that depends on it.</p>
        </div>
        <ul className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
          {FEATURES.map(([I, t, d]) => (
            <li key={t} className="flex items-start gap-3 text-sm"><I size={16} className="mt-0.5 shrink-0 text-sand" /><span><strong className="font-semibold">{t}</strong><br /><span className="text-sage/90">{d}</span></span></li>
          ))}
        </ul>
      </section>
      <section className="order-1 flex items-center justify-center px-5 py-10 sm:px-6 sm:py-12 lg:order-2">
        <form className="w-full max-w-sm" onSubmit={(e) => { e.preventDefault(); start(false); }}>
          <h1 className="text-2xl font-bold">Set up your space</h1>
          <p className="mt-1.5 text-sm text-muted">It takes a few seconds. Your data is stored in the app&apos;s database, not just in this browser tab.</p>
          <Field label="What should we call you?" error={error} className="mt-7">
            {(id) => <Input id={id} value={name} onChange={(e) => { setName(e.target.value); setError(""); }} placeholder="e.g. Karel" autoFocus invalid={!!error} maxLength={40} />}
          </Field>
          <div className="mt-6 space-y-3">
            <Button type="submit" className="w-full" disabled={busy} icon={ArrowRight}>Start with a clean workspace</Button>
            <Button variant="secondary" className="w-full" disabled={busy} icon={Sparkles} onClick={() => start(true)}>Explore with demonstration data</Button>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-muted">Demonstration data is clearly labelled and can be removed in one click from Settings.</p>
        </form>
      </section>
    </div>
  );
}
