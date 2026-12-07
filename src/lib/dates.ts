import type { ISODate, Recurrence } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");
export const toISO = (d: Date): ISODate => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseISO = (s: ISODate): Date => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const todayISO = () => toISO(new Date());
export const addDays = (s: ISODate, n: number): ISODate => {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
};
export const addMonths = (s: ISODate, n: number): ISODate => {
  const d = parseISO(s);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return toISO(d);
};
export const diffDays = (a: ISODate, b: ISODate) => Math.round((parseISO(a).getTime() - parseISO(b).getTime()) / 86400000);
export const dow = (s: ISODate) => parseISO(s).getDay();
export const startOfWeek = (s: ISODate, weekStartsOn: 0 | 1 = 1): ISODate => {
  const d = dow(s);
  return addDays(s, -((d - weekStartsOn + 7) % 7));
};
export const weekDays = (s: ISODate, weekStartsOn: 0 | 1 = 1) => {
  const st = startOfWeek(s, weekStartsOn);
  return Array.from({ length: 7 }, (_, i) => addDays(st, i));
};
export const monthGrid = (s: ISODate, weekStartsOn: 0 | 1 = 1) => {
  const first = parseISO(s);
  first.setDate(1);
  const start = startOfWeek(toISO(first), weekStartsOn);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
};
export const monthKey = (s: ISODate) => s.slice(0, 7);
export const monthRange = (key: string): [ISODate, ISODate] => {
  const [y, m] = key.split("-").map(Number);
  return [`${key}-01`, toISO(new Date(y, m, 0))];
};
export const inRange = (s: ISODate, a: ISODate, b: ISODate) => s >= a && s <= b;

const f = (opts: Intl.DateTimeFormatOptions) => (s: ISODate) => new Intl.DateTimeFormat("en-US", opts).format(parseISO(s));
export const fmtLong = f({ weekday: "long", month: "long", day: "numeric" });
export const fmtShort = f({ month: "short", day: "numeric" });
export const fmtDow = f({ weekday: "short" });
export const fmtMonth = f({ month: "long", year: "numeric" });
export const fmtMonthShort = f({ month: "short" });
export const fmtFull = f({ weekday: "short", month: "short", day: "numeric", year: "numeric" });

export const fmtTime = (t?: string) => {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${pad(m)} ${h < 12 ? "AM" : "PM"}`;
};
export const timeToMin = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
export const minToTime = (n: number) => {
  const c = Math.max(0, Math.min(1439, n));
  return `${pad(Math.floor(c / 60))}:${pad(c % 60)}`;
};
export const nowTime = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export function relativeDay(s: ISODate, today = todayISO()) {
  const d = diffDays(s, today);
  if (d === 0) return "Today";
  if (d === 1) return "Tomorrow";
  if (d === -1) return "Yesterday";
  if (d > 1 && d < 7) return fmtDow(s);
  return fmtShort(s);
}

export function greeting(hour = new Date().getHours()) {
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function nextOccurrence(date: ISODate, r: Recurrence): ISODate {
  switch (r) {
    case "daily": return addDays(date, 1);
    case "weekdays": {
      let n = addDays(date, 1);
      while ([0, 6].includes(dow(n))) n = addDays(n, 1);
      return n;
    }
    case "weekly": return addDays(date, 7);
    case "monthly": return addMonths(date, 1);
    case "yearly": return addMonths(date, 12);
    default: return date;
  }
}

/** Does a recurring item that starts at `start` occur on `day`? */
export function occursOn(start: ISODate, r: Recurrence, day: ISODate): boolean {
  if (day < start) return false;
  switch (r) {
    case "none": return day === start;
    case "daily": return true;
    case "weekdays": return ![0, 6].includes(dow(day));
    case "weekly": return diffDays(day, start) % 7 === 0;
    case "monthly": {
      const s = parseISO(start), d = parseISO(day);
      const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      return d.getDate() === Math.min(s.getDate(), last);
    }
    case "yearly": {
      const s = parseISO(start), d = parseISO(day);
      return s.getMonth() === d.getMonth() && s.getDate() === d.getDate();
    }
  }
}
