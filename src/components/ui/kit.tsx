"use client";
import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { createPortal } from "react-dom";
import { Check, X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------- buttons ---------- */
type Variant = "primary" | "secondary" | "ghost" | "danger" | "accent";
const variants: Record<Variant, string> = {
  primary: "bg-forest text-ivory hover:bg-forest-deep",
  secondary: "border border-line-strong bg-paper text-ink hover:bg-sage-soft",
  ghost: "text-muted hover:bg-sage-soft hover:text-ink",
  danger: "bg-terracotta-deep text-white hover:bg-[#8a4329]",
  accent: "bg-sand text-ink hover:bg-[#dfc08a]",
};
export function Button({ variant = "primary", size = "md", icon: Icon, className, children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md"; icon?: LucideIcon }) {
  return (
    <button
      type="button"
      {...p}
      className={cn("inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md font-medium transition-colors disabled:opacity-50", size === "sm" ? "h-9 px-2.5 text-[13px] sm:h-8" : "h-10 px-3.5 text-sm sm:h-9", variants[variant], className)}
    >
      {Icon && <Icon size={size === "sm" ? 14 : 16} aria-hidden />}
      {children}
    </button>
  );
}
export function IconButton({ icon: Icon, label, className, size = 16, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: LucideIcon; label: string; size?: number }) {
  return (
    <button type="button" aria-label={label} title={label} {...p} className={cn("inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-sage-soft hover:text-ink disabled:opacity-40 sm:h-8 sm:w-8", className)}>
      <Icon size={size} aria-hidden />
    </button>
  );
}

/* ---------- fields ---------- */
const inputCls = "rounded-md border border-line-strong bg-paper px-3 text-sm text-ink placeholder:text-faint transition-colors focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 disabled:opacity-60";
export function Field({ label, error, hint, children, className }: { label: string; error?: string; hint?: string; children: (id: string) => ReactNode; className?: string }) {
  const id = useId();
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-[13px] font-medium text-ink">{label}</label>
      {children(id)}
      {error ? <p role="alert" className="text-xs font-medium text-terracotta-deep">{error}</p> : hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  );
}
export function Input({ className, invalid, ...p }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input {...p} aria-invalid={invalid || undefined} className={cn(inputCls, "h-10 sm:h-9", !/\bw-/.test(className ?? "") && "w-full", invalid && "border-terracotta-deep", className)} />;
}
export function Textarea({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...p} className={cn(inputCls, "min-h-20 w-full py-2 leading-relaxed", className)} />;
}
export function Select({ className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...p} className={cn(inputCls, "h-10 pr-8 sm:h-9", !/\bw-/.test(className ?? "") && "w-full", className)}>{children}</select>;
}
export function Checkbox({ checked, onChange, label, color }: { checked: boolean; onChange: (v: boolean) => void; label: string; color?: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} onClick={(e) => { e.stopPropagation(); onChange(!checked); }}
      className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] border transition-colors sm:h-[18px] sm:w-[18px]", checked ? "border-forest bg-forest text-ivory" : "border-line-strong bg-paper hover:border-forest")}
      style={checked && color ? { background: color, borderColor: color } : undefined}>
      {checked && <Check size={12} strokeWidth={3} aria-hidden />}
    </button>
  );
}

/* ---------- display ---------- */
export function Badge({ children, tone = "neutral", className }: { children: ReactNode; tone?: "neutral" | "green" | "terracotta" | "sand" | "ink"; className?: string }) {
  const t = { neutral: "bg-ivory text-muted border-line", green: "bg-sage text-forest-deep border-transparent", terracotta: "bg-[#f6ddd2] text-terracotta-deep border-transparent", sand: "bg-[#f4e6c6] text-sand-deep border-transparent", ink: "bg-ink text-ivory border-transparent" }[tone];
  return <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold leading-4", t, className)}>{children}</span>;
}
export function Progress({ value, color = "var(--color-forest)", className, label }: { value: number; color?: string; className?: string; label?: string }) {
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-sage/60", className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }} />
    </div>
  );
}
export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; icon?: LucideIcon }[]; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-md border border-line-strong bg-paper p-0.5 scroll-thin">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
          className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[5px] px-2.5 text-[13px] font-medium transition-colors sm:h-7", value === o.value ? "bg-forest text-ivory" : "text-muted hover:text-ink")}>
          {o.icon && <o.icon size={14} aria-hidden />}{o.label}
        </button>
      ))}
    </div>
  );
}
export function Tabs<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; count?: number }[] }) {
  return (
    <div role="tablist" className="flex gap-5 overflow-x-auto border-b border-line scroll-thin">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
          className={cn("-mb-px flex shrink-0 items-center gap-1.5 border-b-2 pb-2.5 pt-1 text-sm font-medium transition-colors", value === o.value ? "border-forest text-ink" : "border-transparent text-muted hover:text-ink")}>
          {o.label}{o.count !== undefined && <span className="tnum text-xs text-faint">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}
export function Empty({ icon: Icon, title, body, action }: { icon: LucideIcon; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-sage text-forest"><Icon size={20} aria-hidden /></div>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-[pulse-soft_1.4s_ease-in-out_infinite] rounded-md bg-line", className)} />;
}

/* ---------- layout ---------- */
export function PageHeader({ title, subtitle, actions, eyebrow }: { title: string; subtitle?: string; actions?: ReactNode; eyebrow?: string }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h1 className="text-[24px] font-bold leading-tight sm:text-[30px]">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">{actions}</div>}
    </header>
  );
}
export function Section({ title, action, children, className, note }: { title: string; action?: ReactNode; children: ReactNode; className?: string; note?: string }) {
  return (
    <section className={cn("min-w-0", className)}>
      <div className="mb-3 flex items-center justify-between gap-3 border-b border-line pb-2">
        <div className="flex items-baseline gap-2"><h2 className="text-[15px] font-semibold">{title}</h2>{note && <span className="text-xs text-faint">{note}</span>}</div>
        {action}
      </div>
      {children}
    </section>
  );
}
export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "good" | "warn" }) {
  return (
    <div className="min-w-0">
      <p className="eyebrow">{label}</p>
      <p className={cn("tnum mt-1 font-display text-2xl font-bold", tone === "warn" && "text-terracotta-deep")}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
    </div>
  );
}

/* ---------- overlays ---------- */
export function Dialog({ open, onClose, title, children, footer, wide, description }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean; description?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); onClose(); }
      if (e.key === "Tab" && ref.current) {
        const f = ref.current.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input:not(:disabled),select,textarea,[tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    const t = setTimeout(() => ref.current?.querySelector<HTMLElement>("input:not([type=checkbox]),textarea,select")?.focus(), 30);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); clearTimeout(t); document.body.style.overflow = ""; prev?.focus?.(); };
  }, [open, onClose]);
  if (!open || !mounted) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center sm:p-4 animate-[fade_.15s_ease-out]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={cn("flex max-h-[min(92dvh,92vh)] w-full flex-col rounded-t-xl bg-ivory pb-[env(safe-area-inset-bottom)] shadow-2xl sm:rounded-xl sm:pb-0 animate-[rise_.2s_ease-out]", wide ? "sm:max-w-2xl" : "sm:max-w-md")}>
        <div className="flex items-start justify-between gap-4 border-b border-line px-4 py-4 sm:px-5">
          <div className="min-w-0"><h2 className="text-lg font-bold">{title}</h2>{description && <p className="mt-0.5 text-sm text-muted">{description}</p>}</div>
          <IconButton icon={X} label="Close dialog" onClick={onClose} />
        </div>
        <div className="scroll-thin flex-1 overflow-y-auto px-4 py-4 sm:px-5">{children}</div>
        {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-4 py-3 sm:px-5">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
export function ConfirmDialog({ open, onClose, onConfirm, title, body, confirmLabel = "Delete" }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; body: string; confirmLabel?: string }) {
  return (
    <Dialog open={open} onClose={onClose} title={title}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="danger" onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</Button></>}>
      <p className="text-sm text-muted">{body}</p>
    </Dialog>
  );
}

export function Menu({ trigger, children, align = "right" }: { trigger: (p: { open: boolean; toggle: () => void }) => ReactNode; children: (close: () => void) => ReactNode; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const click = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", click);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", click); document.removeEventListener("keydown", key); };
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {open && <div className={cn("absolute top-full z-40 mt-1.5 min-w-44 rounded-lg border border-line-strong bg-paper p-1 shadow-lg animate-[fade_.12s_ease-out]", align === "right" ? "right-0" : "left-0")}>{children(() => setOpen(false))}</div>}
    </div>
  );
}
export function MenuItem({ icon: Icon, children, onClick, danger }: { icon?: LucideIcon; children: ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={cn("flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm hover:bg-sage-soft", danger ? "text-terracotta-deep" : "text-ink")}>
      {Icon && <Icon size={15} aria-hidden />}{children}
    </button>
  );
}

export function ColorPicker({ value, onChange, colors }: { value: string; onChange: (c: string) => void; colors: string[] }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Colour">
      {colors.map((c) => (
        <button key={c} type="button" role="radio" aria-checked={value === c} aria-label={c} onClick={() => onChange(c)}
          className={cn("h-6 w-6 rounded-full border-2 transition-transform", value === c ? "scale-110 border-ink" : "border-transparent")} style={{ background: c }} />
      ))}
    </div>
  );
}
export function DayPicker({ value, onChange, weekStartsOn = 1 }: { value: number[]; onChange: (v: number[]) => void; weekStartsOn?: 0 | 1 }) {
  const order = weekStartsOn === 1 ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6];
  const L = ["S", "M", "T", "W", "T", "F", "S"];
  const N = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Days of the week">
      {order.map((d) => (
        <button key={d} type="button" aria-pressed={value.includes(d)} aria-label={N[d]} onClick={() => onChange(value.includes(d) ? value.filter((x) => x !== d) : [...value, d])}
          className={cn("h-10 w-10 rounded-full border text-xs font-semibold transition-colors sm:h-8 sm:w-8", value.includes(d) ? "border-forest bg-forest text-ivory" : "border-line-strong bg-paper text-muted hover:border-forest")}>
          {L[d]}
        </button>
      ))}
    </div>
  );
}
