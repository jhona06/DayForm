export type ID = string;
export type ISODate = string; // YYYY-MM-DD

export interface Base {
  id: ID;
  createdAt?: string;
  demo?: boolean;
}

export type Recurrence = "none" | "daily" | "weekdays" | "weekly" | "monthly" | "yearly";

export interface Profile extends Base {
  name: string;
  onboarded: boolean;
  currency: string;
  weekStartsOn: 0 | 1;
  focusMinutes: number;
  breakMinutes: number;
  weeklyWorkoutGoalMin: number;
  activityTypes: string[];
  dismissedNotifications: string[];
  lastReviewWeek?: string;
  hasDemo?: boolean;
}

export type CategoryScope = "task" | "expense" | "income" | "grocery" | "rule";
export interface Category extends Base {
  name: string;
  scope: CategoryScope;
  color: string;
}

export interface Project extends Base {
  name: string;
  description: string;
  color: string;
  deadline?: ISODate;
  archived?: boolean;
}

export type TaskStatus = "todo" | "doing" | "done";
export type Priority = "low" | "medium" | "high";
export interface Subtask {
  id: ID;
  title: string;
  done: boolean;
}
export interface Task extends Base {
  title: string;
  description: string;
  projectId?: ID;
  goalId?: ID;
  categoryId?: ID;
  status: TaskStatus;
  priority: Priority;
  due?: ISODate;
  dueTime?: string;
  recurrence: Recurrence;
  subtasks: Subtask[];
  completedAt?: string;
  archived?: boolean;
  focusMinutes?: number;
  order?: number;
}

export interface FocusSession extends Base {
  taskId?: ID;
  minutes: number;
  date: ISODate;
  endedAt: string;
}

export interface CalEvent extends Base {
  title: string;
  date: ISODate;
  startTime: string; // HH:mm
  endTime: string;
  allDay: boolean;
  recurrence: Recurrence;
  reminder: number; // minutes before, -1 none
  color: string;
  location?: string;
  notes?: string;
  taskId?: ID;
  exceptions?: ISODate[];
}

export interface Reminder extends Base {
  title: string;
  date: ISODate;
  time?: string;
  done: boolean;
}

export interface GroceryList extends Base {
  name: string;
  budget: number;
  archived?: boolean;
}
export interface GroceryItem extends Base {
  listId: ID;
  name: string;
  quantity: number;
  unit: string;
  price: number; // per unit
  categoryId?: ID;
  checked: boolean;
}
export interface Recipe extends Base {
  title: string;
  servings: number;
  minutes: number;
  ingredients: { name: string; quantity: number; unit: string; price: number }[];
  instructions: string;
  tags: string[];
}
export type MealSlot = "breakfast" | "lunch" | "dinner" | "snack";
export interface MealPlanEntry extends Base {
  date: ISODate;
  slot: MealSlot;
  recipeId?: ID;
  title: string;
}

export type RoutineKind = "morning" | "evening" | "skincare" | "custom";
export interface RoutineStep {
  id: ID;
  title: string;
  productId?: ID;
  minutes?: number;
}
export interface Routine extends Base {
  name: string;
  kind: RoutineKind;
  days: number[]; // 0 = Sunday
  time: string;
  steps: RoutineStep[];
  archived?: boolean;
}
export interface RoutineLog extends Base {
  routineId: ID;
  date: ISODate;
  stepIds: ID[];
}
export interface Product extends Base {
  name: string;
  brand: string;
  category: string;
  quantity: number;
  openedOn?: ISODate;
  expiresOn?: ISODate;
  notes?: string;
}

export interface Workout extends Base {
  title: string;
  type: string;
  date: ISODate;
  time?: string;
  minutes: number;
  status: "planned" | "done";
  exercises: { name: string; sets?: number; reps?: number; weight?: number }[];
  notes?: string;
  recurrence?: Recurrence;
  completedAt?: string;
}
export interface FitnessGoal extends Base {
  title: string;
  metric: "workouts" | "minutes";
  target: number;
  period: "week" | "month";
  activityType?: string;
}

export type NoteKind = "note" | "journal" | "idea" | "template";
export interface Note extends Base {
  title: string;
  body: string; // sanitized HTML
  folder: string;
  tags: string[];
  pinned: boolean;
  kind: NoteKind;
  date?: ISODate;
  archived?: boolean;
  updatedAt: string;
}
export interface Folder extends Base {
  name: string;
}

export interface Transaction extends Base {
  type: "income" | "expense";
  amount: number;
  categoryId?: ID;
  date: ISODate;
  note: string;
  recurringId?: ID;
  source?: string;
}
export interface Budget extends Base {
  categoryId: ID;
  limit: number;
}
export interface SavingsGoal extends Base {
  name: string;
  target: number;
  saved: number;
  deadline?: ISODate;
}
export type RecurringFrequency = "weekly" | "monthly" | "yearly";
export interface Recurring extends Base {
  kind: "subscription" | "bill" | "income";
  name: string;
  amount: number;
  frequency: RecurringFrequency;
  nextDate: ISODate;
  categoryId?: ID;
  active: boolean;
}

export interface Habit extends Base {
  name: string;
  frequency: "daily" | "weekly";
  targetPerWeek: number;
  days: number[];
  goalId?: ID;
  color: string;
  archived?: boolean;
}
export interface HabitLog extends Base {
  habitId: ID;
  date: ISODate;
}
export interface Milestone {
  id: ID;
  title: string;
  done: boolean;
  completedAt?: string;
}
export interface Goal extends Base {
  title: string;
  description: string;
  area: LifeArea;
  targetDate?: ISODate;
  milestones: Milestone[];
  completedAt?: string;
  archived?: boolean;
}

export interface Rule extends Base {
  title: string;
  description: string;
  categoryId?: ID;
  days: number[];
  time?: string;
  active: boolean;
}
export interface RuleLog extends Base {
  ruleId: ID;
  date: ISODate;
}

export type LifeArea = "work" | "fitness" | "selfcare" | "finance" | "growth";

export interface Collections {
  profile: Profile[];
  categories: Category[];
  projects: Project[];
  tasks: Task[];
  focusSessions: FocusSession[];
  events: CalEvent[];
  reminders: Reminder[];
  groceryLists: GroceryList[];
  groceryItems: GroceryItem[];
  recipes: Recipe[];
  mealPlan: MealPlanEntry[];
  routines: Routine[];
  routineLogs: RoutineLog[];
  products: Product[];
  workouts: Workout[];
  fitnessGoals: FitnessGoal[];
  notes: Note[];
  folders: Folder[];
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  recurring: Recurring[];
  habits: Habit[];
  habitLogs: HabitLog[];
  goals: Goal[];
  rules: Rule[];
  ruleLogs: RuleLog[];
}
export type ColName = keyof Collections;
export const COLLECTION_NAMES: ColName[] = [
  "profile","categories","projects","tasks","focusSessions","events","reminders","groceryLists","groceryItems","recipes","mealPlan","routines","routineLogs","products","workouts","fitnessGoals","notes","folders","transactions","budgets","savingsGoals","recurring","habits","habitLogs","goals","rules","ruleLogs",
];
