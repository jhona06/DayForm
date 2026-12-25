import type { Collections } from "./types";
import { addDays, dow, monthKey, todayISO } from "./dates";
import { defaultCategories } from "./domain";

type Seed = Partial<Collections>;
const C = (scope: string, name: string) => `cat-${scope}-${name.toLowerCase().replace(/[^a-z]+/g, "-")}`;

/** Demonstration data, flagged `demo: true` so it can be removed in one click. */
export function demoData(): Seed {
  const t = todayISO();
  const d = (n: number) => addDays(t, n);
  const demo = { demo: true } as const;
  const ts = (n: number) => new Date(Date.now() + n * 86400000).toISOString();

  const projects = [
    { id: "demo-p1", name: "Studio relaunch", description: "Refresh the portfolio site and publish three case studies.", color: "#7C3336", deadline: d(24), ...demo },
    { id: "demo-p2", name: "Home & admin", description: "Paperwork, repairs and household upkeep.", color: "#D68C70", ...demo },
    { id: "demo-p3", name: "Spanish B1", description: "Reach conversational level by summer.", color: "#C9A55F", deadline: d(60), ...demo },
  ];
  const mk = (i: number, title: string, projectId: string, o: Record<string, unknown>) => ({
    id: `demo-t${i}`, title, description: "", projectId, status: "todo", priority: "medium", recurrence: "none", subtasks: [], ...demo, ...o,
  });
  const tasks = [
    mk(1, "Draft case study: Hartley Foods", "demo-p1", { priority: "high", due: t, dueTime: "11:00", status: "doing", categoryId: C("task", "Work"), description: "Outline problem, process and outcome. Pull metrics from the shared deck.", subtasks: [{ id: "s1", title: "Interview notes summary", done: true }, { id: "s2", title: "Pick 4 hero images", done: false }, { id: "s3", title: "Write first draft", done: false }], goalId: "demo-g1" }),
    mk(2, "Review homepage wireframes", "demo-p1", { priority: "high", due: d(1), categoryId: C("task", "Work") }),
    mk(3, "Send invoice to Northbeam", "demo-p1", { priority: "medium", due: d(-2), categoryId: C("task", "Work") }),
    mk(4, "Set up analytics events", "demo-p1", { due: d(5), categoryId: C("task", "Work"), status: "todo" }),
    mk(5, "Publish site to staging", "demo-p1", { due: d(9), priority: "high", categoryId: C("task", "Work") }),
    mk(6, "Renew passport", "demo-p2", { priority: "high", due: d(3), categoryId: C("task", "Errands") }),
    mk(7, "Fix bathroom tap", "demo-p2", { priority: "low", due: d(6), categoryId: C("task", "Personal") }),
    mk(8, "File quarterly taxes", "demo-p2", { priority: "high", due: d(12), categoryId: C("task", "Personal") }),
    mk(9, "Weekly review & planning", "demo-p2", { priority: "medium", due: d(dow(t) === 0 ? 7 : 7 - dow(t)), recurrence: "weekly", categoryId: C("task", "Personal") }),
    mk(10, "Complete lesson 14: past tenses", "demo-p3", { due: t, categoryId: C("task", "Learning"), goalId: "demo-g2", dueTime: "19:30" }),
    mk(11, "Book conversation partner", "demo-p3", { due: d(2), categoryId: C("task", "Learning"), goalId: "demo-g2" }),
    mk(12, "Export brand assets", "demo-p1", { status: "done", completedAt: ts(-1), due: d(-1), categoryId: C("task", "Work") }),
    mk(13, "Kickoff call notes", "demo-p1", { status: "done", completedAt: ts(-3), due: d(-3), categoryId: C("task", "Work") }),
    mk(14, "Pay council tax", "demo-p2", { status: "done", completedAt: ts(-2), due: d(-2), categoryId: C("task", "Personal") }),
    mk(15, "Lesson 13: reflexive verbs", "demo-p3", { status: "done", completedAt: ts(-1), due: d(-1), categoryId: C("task", "Learning"), goalId: "demo-g2" }),
  ];

  const ev = (i: number, title: string, date: string, s: string, e: string, color: string, o: Record<string, unknown> = {}) => ({
    id: `demo-e${i}`, title, date, startTime: s, endTime: e, allDay: false, recurrence: "none", reminder: 15, color, ...demo, ...o,
  });
  const events = [
    ev(1, "Team standup", d(-7 + ((8 - dow(t)) % 7)), "09:30", "09:45", "#7C3336", { recurrence: "weekdays", date: d(-14) }),
    ev(2, "Design review with Anna", t, "14:00", "15:00", "#D68C70", { location: "Studio 2" }),
    ev(3, "Dentist appointment", d(2), "10:30", "11:15", "#C9A55F", { location: "Maple Dental" }),
    ev(4, "Dinner with Priya", d(1), "19:00", "21:00", "#4F7A8A", { location: "Olive & Rye", reminder: 60 }),
    ev(5, "Farmers market", d(dow(t) === 6 ? 7 : 6 - dow(t)), "09:00", "10:30", "#C47A72", { recurrence: "weekly" }),
    ev(6, "Mum's birthday", d(10), "00:00", "23:59", "#D68C70", { allDay: true, recurrence: "yearly", reminder: 1440 }),
  ];
  const reminders = [
    { id: "demo-rm1", title: "Take vitamin D", date: t, time: "08:00", done: false, ...demo },
    { id: "demo-rm2", title: "Call the landlord about lease", date: d(1), time: "12:00", done: false, ...demo },
  ];

  const lists = [
    { id: "demo-gl1", name: "Weekly shop", budget: 90, ...demo },
    { id: "demo-gl2", name: "Dinner party", budget: 60, ...demo },
  ];
  const gi = (i: number, listId: string, name: string, quantity: number, unit: string, price: number, c: string, checked = false) => ({
    id: `demo-gi${i}`, listId, name, quantity, unit, price, categoryId: C("grocery", c), checked, ...demo,
  });
  const groceryItems = [
    gi(1, "demo-gl1", "Baby spinach", 2, "bag", 2.5, "Produce"), gi(2, "demo-gl1", "Cherry tomatoes", 1, "pack", 3.2, "Produce", true),
    gi(3, "demo-gl1", "Greek yoghurt", 2, "tub", 3.8, "Dairy & eggs"), gi(4, "demo-gl1", "Free-range eggs", 1, "dozen", 4.4, "Dairy & eggs", true),
    gi(5, "demo-gl1", "Rolled oats", 1, "kg", 2.9, "Pantry"), gi(6, "demo-gl1", "Salmon fillets", 2, "pc", 5.5, "Meat & fish"),
    gi(7, "demo-gl1", "Dish soap", 1, "bottle", 2.1, "Household"), gi(8, "demo-gl1", "Chickpeas", 3, "can", 1.1, "Pantry"),
    gi(9, "demo-gl2", "Burrata", 3, "pc", 4.5, "Dairy & eggs"), gi(10, "demo-gl2", "Heirloom tomatoes", 1, "kg", 7.5, "Produce"), gi(11, "demo-gl2", "Sourdough loaf", 2, "pc", 5, "Pantry"),
  ];
  const recipes = [
    { id: "demo-rc1", title: "Lemon chickpea bowls", servings: 2, minutes: 25, tags: ["vegetarian", "quick"], instructions: "Roast chickpeas with lemon zest and cumin. Serve over spinach and yoghurt dressing.", ingredients: [{ name: "Chickpeas", quantity: 2, unit: "can", price: 1.1 }, { name: "Baby spinach", quantity: 1, unit: "bag", price: 2.5 }, { name: "Greek yoghurt", quantity: 1, unit: "tub", price: 3.8 }], ...demo },
    { id: "demo-rc2", title: "Miso salmon with greens", servings: 2, minutes: 30, tags: ["fish"], instructions: "Glaze salmon with miso and honey, bake 12 minutes, serve with steamed greens.", ingredients: [{ name: "Salmon fillets", quantity: 2, unit: "pc", price: 5.5 }, { name: "Miso paste", quantity: 1, unit: "jar", price: 3.5 }], ...demo },
    { id: "demo-rc3", title: "Overnight oats", servings: 1, minutes: 5, tags: ["breakfast"], instructions: "Mix oats, yoghurt and milk. Chill overnight. Top with fruit.", ingredients: [{ name: "Rolled oats", quantity: 0.1, unit: "kg", price: 2.9 }, { name: "Greek yoghurt", quantity: 0.5, unit: "tub", price: 3.8 }], ...demo },
  ];
  const mealPlan = [
    { id: "demo-mp1", date: t, slot: "breakfast", recipeId: "demo-rc3", title: "Overnight oats", ...demo },
    { id: "demo-mp2", date: t, slot: "dinner", recipeId: "demo-rc1", title: "Lemon chickpea bowls", ...demo },
    { id: "demo-mp3", date: d(1), slot: "dinner", recipeId: "demo-rc2", title: "Miso salmon with greens", ...demo },
  ];

  const step = (id: string, title: string, minutes?: number, productId?: string) => ({ id, title, minutes, productId });
  const routines = [
    { id: "demo-ro1", name: "Morning reset", kind: "morning", days: [0, 1, 2, 3, 4, 5, 6], time: "07:00", steps: [step("a1", "Glass of water", 1), step("a2", "10 minutes stretching", 10), step("a3", "Cleanse and moisturise", 4, "demo-pr1"), step("a4", "Plan the top three tasks", 5)], ...demo },
    { id: "demo-ro2", name: "Evening wind-down", kind: "evening", days: [0, 1, 2, 3, 4, 5, 6], time: "21:30", steps: [step("b1", "Screens off", 1), step("b2", "Evening cleanse", 3, "demo-pr1"), step("b3", "Journal three lines", 5), step("b4", "Read 15 minutes", 15)], ...demo },
    { id: "demo-ro3", name: "Retinol night", kind: "skincare", days: [1, 4], time: "21:45", steps: [step("c1", "Gentle cleanse", 2, "demo-pr1"), step("c2", "Retinol serum", 1, "demo-pr2"), step("c3", "Barrier cream", 1, "demo-pr3")], ...demo },
  ];
  const routineLogs = [-1, -2, -3, -4].flatMap((n) => [
    { id: `demo-rl-a${n}`, routineId: "demo-ro1", date: d(n), stepIds: n === -3 ? ["a1", "a2"] : ["a1", "a2", "a3", "a4"], ...demo },
    { id: `demo-rl-b${n}`, routineId: "demo-ro2", date: d(n), stepIds: n === -2 ? ["b1"] : ["b1", "b2", "b3", "b4"], ...demo },
  ]);
  const products = [
    { id: "demo-pr1", name: "Gentle gel cleanser", brand: "Lumen", category: "Cleanser", quantity: 1, openedOn: d(-90), expiresOn: d(21), ...demo },
    { id: "demo-pr2", name: "0.3% retinol serum", brand: "Fieldnote", category: "Serum", quantity: 1, openedOn: d(-40), expiresOn: d(140), ...demo },
    { id: "demo-pr3", name: "Barrier repair cream", brand: "Lumen", category: "Moisturiser", quantity: 2, expiresOn: d(300), ...demo },
    { id: "demo-pr4", name: "Mineral SPF 50", brand: "Solstice", category: "Sunscreen", quantity: 1, openedOn: d(-200), expiresOn: d(-5), ...demo },
  ];

  const wo = (i: number, title: string, type: string, n: number, minutes: number, status: "done" | "planned", o: Record<string, unknown> = {}) => ({
    id: `demo-w${i}`, title, type, date: d(n), minutes, status, exercises: [], ...demo, ...(status === "done" ? { completedAt: ts(n) } : {}), ...o,
  });
  const workouts = [
    wo(1, "Upper body strength", "Gym", -1, 55, "done", { exercises: [{ name: "Bench press", sets: 4, reps: 8, weight: 60 }, { name: "Barbell row", sets: 4, reps: 8, weight: 55 }, { name: "Overhead press", sets: 3, reps: 10, weight: 35 }] }),
    wo(2, "Vinyasa flow", "Yoga", -3, 45, "done"), wo(3, "Riverside walk", "Walking", -4, 40, "done"), wo(4, "Interval run", "Running", -6, 35, "done"),
    wo(5, "Lower body strength", "Gym", -8, 60, "done"), wo(6, "Easy cycle", "Cycling", -10, 50, "done"), wo(7, "Yoga stretch", "Yoga", -12, 30, "done"),
    wo(8, "Lower body strength", "Gym", 0, 55, "planned", { time: "18:00", exercises: [{ name: "Back squat", sets: 4, reps: 6, weight: 80 }, { name: "Romanian deadlift", sets: 3, reps: 8, weight: 70 }] }),
    wo(9, "Morning yoga", "Yoga", 2, 40, "planned", { time: "07:30" }), wo(10, "Tempo run", "Running", 4, 40, "planned", { time: "07:00" }),
  ];
  const fitnessGoals = [
    { id: "demo-fg1", title: "Move 4 times a week", metric: "workouts", target: 4, period: "week", ...demo },
    { id: "demo-fg2", title: "Yoga 120 minutes a month", metric: "minutes", target: 120, period: "month", activityType: "Yoga", ...demo },
  ];

  const note = (i: number, o: Record<string, unknown>) => ({ id: `demo-n${i}`, pinned: false, tags: [], folder: "", kind: "note", updatedAt: ts(-i), ...demo, ...o });
  const notes = [
    note(1, { title: "Hartley Foods: interview takeaways", folder: "Studio", tags: ["research", "casestudy"], pinned: true, body: "<h2>What we heard</h2><ul><li>Ordering takes <b>too many taps</b></li><li>Customers trust photography over copy</li></ul><p>Next: turn into three headline findings.</p>" }),
    note(2, { title: "Content ideas", kind: "idea", tags: ["content"], body: "<ul><li>Behind the scenes of a brand refresh</li><li>How I price design projects</li><li>Five tools I stopped using</li></ul>" }),
    note(3, { title: "Journal", kind: "journal", date: d(-1), tags: ["reflection"], body: "<p>Felt focused after the morning walk. The wireframes are close, but the checkout flow still needs simplification.</p><p><i>Grateful for:</i> quiet mornings and good coffee.</p>" }),
    note(4, { title: "Weekly review template", kind: "template", tags: ["template"], body: "<h2>Wins</h2><p></p><h2>What slipped</h2><p></p><h2>Focus for next week</h2><ul><li></li></ul>" }),
    note(5, { title: "Packing list: Lisbon", folder: "Travel", tags: ["travel"], body: "<ul><li>Passport (renew first!)</li><li>Light jacket</li><li>Camera</li></ul>" }),
  ];
  const folders = [{ id: "demo-f1", name: "Studio", ...demo }, { id: "demo-f2", name: "Travel", ...demo }];

  const tx = (i: number, type: "income" | "expense", amount: number, cat: string, n: number, note: string, scope = "expense") => ({
    id: `demo-tx${i}`, type, amount, categoryId: C(scope, cat), date: d(n), note, ...demo,
  });
  const mkey = monthKey(t);
  const dayOfMonth = Number(t.slice(8));
  const inThisMonth = (n: number) => (monthKey(d(n)) === mkey ? n : -dayOfMonth + 1);
  const transactions = [
    tx(1, "income", 3400, "Salary", inThisMonth(-dayOfMonth + 1), "Monthly salary", "income"),
    tx(2, "income", 650, "Freelance", inThisMonth(-5), "Logo project", "income"),
    tx(3, "expense", 1250, "Housing", inThisMonth(-dayOfMonth + 1), "Rent"), tx(4, "expense", 86.4, "Groceries", -2, "Weekly shop"),
    tx(5, "expense", 42.1, "Groceries", -9, "Market run"), tx(6, "expense", 58, "Transport", -4, "Transit pass top-up"),
    tx(7, "expense", 64.5, "Dining out", -3, "Dinner with friends"), tx(8, "expense", 18.9, "Dining out", -7, "Brunch"),
    tx(9, "expense", 35, "Health", -6, "Pharmacy"), tx(10, "expense", 28, "Entertainment", -5, "Cinema"),
    tx(11, "expense", 15.99, "Subscriptions", -8, "Streaming"), tx(12, "expense", 12, "Subscriptions", -10, "Cloud storage"),
    tx(13, "income", 3400, "Salary", -dayOfMonth - 2, "Last month salary", "income"),
    tx(14, "expense", 1250, "Housing", -dayOfMonth - 2, "Last month rent"), tx(15, "expense", 310, "Groceries", -dayOfMonth - 8, "Groceries"),
    tx(16, "expense", 140, "Dining out", -dayOfMonth - 12, "Dining"), tx(17, "expense", 90, "Transport", -dayOfMonth - 10, "Transit"),
  ];
  const budgets = [
    { id: "demo-b1", categoryId: C("expense", "Groceries"), limit: 400, ...demo }, { id: "demo-b2", categoryId: C("expense", "Dining out"), limit: 150, ...demo },
    { id: "demo-b3", categoryId: C("expense", "Transport"), limit: 120, ...demo }, { id: "demo-b4", categoryId: C("expense", "Entertainment"), limit: 80, ...demo },
  ];
  const savingsGoals = [
    { id: "demo-sg1", name: "Lisbon trip", target: 1800, saved: 720, deadline: d(120), ...demo },
    { id: "demo-sg2", name: "Emergency fund", target: 6000, saved: 2900, ...demo },
  ];
  const recurring = [
    { id: "demo-rec1", kind: "bill", name: "Electricity", amount: 74, frequency: "monthly", nextDate: d(2), categoryId: C("expense", "Housing"), active: true, ...demo },
    { id: "demo-rec2", kind: "subscription", name: "Streaming", amount: 15.99, frequency: "monthly", nextDate: d(8), categoryId: C("expense", "Subscriptions"), active: true, ...demo },
    { id: "demo-rec3", kind: "subscription", name: "Cloud storage", amount: 119.9, frequency: "yearly", nextDate: d(140), categoryId: C("expense", "Subscriptions"), active: true, ...demo },
    { id: "demo-rec4", kind: "bill", name: "Phone plan", amount: 29, frequency: "monthly", nextDate: d(15), categoryId: C("expense", "Other"), active: true, ...demo },
    { id: "demo-rec5", kind: "income", name: "Salary", amount: 3400, frequency: "monthly", nextDate: d(20), categoryId: C("income", "Salary"), active: true, ...demo },
  ];

  const habits = [
    { id: "demo-h1", name: "Read 20 pages", frequency: "daily", targetPerWeek: 7, days: [], color: "#7C3336", ...demo, createdAt: ts(-40) },
    { id: "demo-h2", name: "Drink 2L of water", frequency: "daily", targetPerWeek: 7, days: [], color: "#4F7A8A", ...demo, createdAt: ts(-40) },
    { id: "demo-h3", name: "Spanish practice", frequency: "daily", targetPerWeek: 5, days: [1, 2, 3, 4, 5], color: "#C9A55F", goalId: "demo-g2", ...demo, createdAt: ts(-40) },
    { id: "demo-h4", name: "Long walk", frequency: "weekly", targetPerWeek: 3, days: [], color: "#D68C70", ...demo, createdAt: ts(-40) },
  ];
  const habitLogs: Record<string, unknown>[] = [];
  const lg = (h: string, n: number) => habitLogs.push({ id: `demo-hl-${h}-${n}`, habitId: h, date: d(n), ...demo });
  for (let n = -25; n <= 0; n++) {
    if (n !== -9 && n !== -10 && n !== -17 && !(n === 0)) lg("demo-h1", n);
    if (n % 3 !== 0 && n !== 0) lg("demo-h2", n);
    if ([1, 2, 3, 4, 5].includes(dow(d(n))) && n % 5 !== 0 && n < 0) lg("demo-h3", n);
    if (n % 2 === 0 && n < 0 && n > -22) lg("demo-h4", n);
  }
  const goals = [
    { id: "demo-g1", title: "Publish three case studies", description: "Show process and results for the best client work.", area: "work", targetDate: d(45), milestones: [{ id: "m1", title: "Outline all three", done: true, completedAt: ts(-6) }, { id: "m2", title: "Draft first study", done: false }, { id: "m3", title: "Launch on the new site", done: false }], ...demo },
    { id: "demo-g2", title: "Hold a 10-minute Spanish conversation", description: "Weekly conversation partner and daily practice.", area: "growth", targetDate: d(80), milestones: [{ id: "m4", title: "Finish lesson 20", done: false }, { id: "m5", title: "First conversation session", done: false }], ...demo },
    { id: "demo-g3", title: "Run a 10K", description: "Build up gradually.", area: "fitness", targetDate: d(100), milestones: [{ id: "m6", title: "Run 5K without stopping", done: true, completedAt: ts(-14) }, { id: "m7", title: "Run 8K", done: false }], ...demo },
  ];
  const rules = [
    { id: "demo-ru1", title: "No phone for the first hour", description: "Mornings are for me. Check messages after breakfast.", categoryId: C("rule", "Focus"), days: [0, 1, 2, 3, 4, 5, 6], time: "07:00", active: true, ...demo },
    { id: "demo-ru2", title: "Sunday money check-in", description: "Review spending, pay bills, update savings goals.", categoryId: C("rule", "Money"), days: [0], time: "17:00", active: true, ...demo },
    { id: "demo-ru3", title: "Call a friend or family member", description: "One real conversation each week.", categoryId: C("rule", "Relationships"), days: [3], time: "19:00", active: true, ...demo },
  ];
  const ruleLogs = [{ id: "demo-rul1", ruleId: "demo-ru1", date: d(-1), ...demo }];

  return { projects, tasks, events, reminders, groceryLists: lists, groceryItems, recipes, mealPlan, routines, routineLogs, products, workouts, fitnessGoals, notes, folders, transactions, budgets, savingsGoals, recurring, habits, habitLogs, goals, rules, ruleLogs } as unknown as Seed;
}

export const seedCategories = defaultCategories;
