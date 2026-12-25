"use client";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AlertTriangle, Bell, CalendarDays, CheckSquare, Dumbbell, Flower2, LayoutDashboard, Menu as MenuIcon, NotebookPen, Plus, RefreshCw, ScrollText, Search, Settings, ShoppingBasket, Target, Timer, Wallet, X, ClipboardCheck, Check } from "lucide-react";
import { useProfile, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { notifications } from "@/lib/domain";
import { Button, IconButton, Menu, Skeleton } from "@/components/ui/kit";
import { useApp } from "./app-context";
import { Onboarding } from "./onboarding";
import { SearchDialog } from "./search";
import { CaptureDialog } from "./capture";
import { FocusMode } from "./focus-mode";

export const NAV = [
  { href: "/", label: "Today", icon: LayoutDashboard },
  { href: "/work", label: "Work", icon: CheckSquare },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/groceries", label: "Groceries & meals", icon: ShoppingBasket },
  { href: "/self-care", label: "Self-care", icon: Flower2 },
  { href: "/fitness", label: "Fitness", icon: Dumbbell },
  { href: "/notebook", label: "Notebook", icon: NotebookPen },
  { href: "/money", label: "Money", icon: Wallet },
  { href: "/habits", label: "Habits & goals", icon: Target },
  { href: "/rules", label: "Personal system", icon: ScrollText },
];
const NAV2 = [
  { href: "/review", label: "Weekly review", icon: ClipboardCheck },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
        <rect width="32" height="32" rx="8" fill="#7C3336" />
        <path d="M9 22V10h6.2c4 0 6.8 2.4 6.8 6s-2.8 6-6.8 6H9Z" fill="none" stroke="#F5F3ED" strokeWidth="2.2" strokeLinejoin="round" />
        <circle cx="21.5" cy="10.5" r="2.4" fill="#D68C70" />
      </svg>
      <span className="font-display text-[19px] font-extrabold tracking-tight">Dayform</span>
    </span>
  );
}

function NavLink({ href, label, icon: Icon, active, onClick }: { href: string; label: string; icon: typeof Search; active: boolean; onClick?: () => void }) {
  return (
    <Link href={href} onClick={onClick} aria-current={active ? "page" : undefined}
      className={cn("group relative flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors", active ? "bg-sage text-forest-deep" : "text-muted hover:bg-sage-soft hover:text-ink")}>
      {active && <span className="absolute -left-3 top-1.5 bottom-1.5 w-[3px] rounded-r bg-forest" />}
      <Icon size={17} aria-hidden />{label}
    </Link>
  );
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  const isActive = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));
  return (
    <nav aria-label="Main" className="flex h-full flex-col px-3 py-5">
      <Link href="/" className="mb-6 px-3" onClick={onNavigate}><Logo /></Link>
      <div className="scroll-thin flex-1 space-y-0.5 overflow-y-auto pl-3 pr-0 -ml-3 pr-3">
        <p className="eyebrow px-3 pb-2 pt-1">Modules</p>
        {NAV.map((n) => <NavLink key={n.href} {...n} active={isActive(n.href)} onClick={onNavigate} />)}
        <div className="my-4 border-t border-line" />
        {NAV2.map((n) => <NavLink key={n.href} {...n} active={isActive(n.href)} onClick={onNavigate} />)}
      </div>
    </nav>
  );
}

function Notifications() {
  const { data } = useStore();
  const { profile, update } = useProfile();
  const router = useRouter();
  const list = useMemo(() => notifications(data), [data]);
  const dismiss = (ids: string[]) => update({ dismissedNotifications: [...new Set([...(profile.dismissedNotifications ?? []), ...ids])].slice(-300) });
  return (
    <Menu trigger={({ toggle }) => (
      <button type="button" onClick={toggle} aria-label={`Notifications, ${list.length} unread`} className="relative inline-flex h-10 w-10 items-center justify-center rounded-md text-muted hover:bg-sage-soft hover:text-ink sm:h-9 sm:w-9">
        <Bell size={18} />
        {list.length > 0 && <span className="tnum absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-terracotta-deep px-1 text-[10px] font-bold text-white">{list.length > 9 ? "9+" : list.length}</span>}
      </button>
    )}>
      {(close) => (
        <div className="w-[min(360px,88vw)]">
          <div className="flex items-center justify-between px-3 py-2"><span className="text-sm font-semibold">Notifications</span>
            {list.length > 0 && <button className="text-xs font-medium text-forest hover:underline" onClick={() => dismiss(list.map((n) => n.id))}>Mark all read</button>}</div>
          <div className="scroll-thin max-h-96 overflow-y-auto">
            {list.length === 0 ? <p className="px-3 py-8 text-center text-sm text-muted">You are all caught up.</p> : list.map((n) => (
              <div key={n.id} className="group flex items-start gap-2 rounded-md px-3 py-2 hover:bg-sage-soft">
                <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.tone === "alert" ? "bg-terracotta-deep" : "bg-forest")} />
                <button className="min-w-0 flex-1 text-left" onClick={() => { close(); router.push(n.href); }}>
                  <p className="truncate text-sm font-medium">{n.title}</p><p className="text-xs text-muted">{n.detail}</p>
                </button>
                <IconButton icon={Check} label="Dismiss" size={14} className="hover-reveal opacity-0 group-hover:opacity-100 focus:opacity-100" onClick={() => dismiss([n.id])} />
              </div>
            ))}
          </div>
        </div>
      )}
    </Menu>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { status, saveError, retrySave, reload, data } = useStore();
  const { profile } = useProfile();
  const { setSearchOpen, openCapture, focus, setFocusOpen, startFocus } = useApp();
  const [drawer, setDrawer] = useState(false);
  const path = usePathname();
  useEffect(() => setDrawer(false), [path]);
  useEffect(() => {
    if (!drawer) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [drawer]);

  if (status === "loading")
    return (
      <div className="flex min-h-screen items-center justify-center" aria-busy="true">
        <div className="w-64 space-y-4 text-center"><div className="flex justify-center"><Logo size={36} /></div><Skeleton className="mx-auto h-2 w-40" /><p className="text-sm text-muted">Opening your workspace…</p></div>
      </div>
    );
  if (status === "error")
    return (
      <div className="flex min-h-screen items-center justify-center px-6">
        <div className="max-w-sm text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#f6ddd2] text-terracotta-deep"><AlertTriangle size={22} /></div>
          <h1 className="text-xl font-bold">We could not load your data</h1>
          <p className="mt-2 text-sm text-muted">The storage service did not respond. Nothing has been lost. Try again in a moment.</p>
          <Button className="mt-5" icon={RefreshCw} onClick={reload}>Try again</Button>
        </div>
      </div>
    );
  if (!profile?.onboarded) return <Onboarding />;

  const demoCount = data.tasks.filter((t) => t.demo).length;
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-line bg-paper lg:block"><Sidebar /></aside>
      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden" onMouseDown={(e) => e.target === e.currentTarget && setDrawer(false)}>
          <div className="absolute inset-0 bg-ink/40" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-paper shadow-xl animate-[rise_.15s_ease-out]">
            <div className="absolute right-2 top-3"><IconButton icon={X} label="Close menu" onClick={() => setDrawer(false)} /></div>
            <Sidebar onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-14 items-center gap-2 border-b border-line bg-ivory/95 px-3 pt-[env(safe-area-inset-top)] backdrop-blur-sm sm:px-6">
          <IconButton icon={MenuIcon} label="Open menu" className="lg:hidden" onClick={() => setDrawer(true)} size={20} />
          <button onClick={() => setSearchOpen(true)} className="hidden h-9 min-w-0 max-w-md flex-1 items-center gap-2 rounded-md border border-line-strong bg-paper px-3 text-left text-sm text-faint hover:border-forest sm:flex" aria-label="Search everything">
            <Search size={15} aria-hidden /><span className="flex-1 truncate">Search everything</span>
            <kbd className="hidden rounded border border-line px-1.5 text-[11px] sm:block">Ctrl K</kbd>
          </button>
          <div className="ml-auto flex items-center gap-1">
            <IconButton icon={Search} label="Search everything" className="sm:hidden" onClick={() => setSearchOpen(true)} size={18} />
            {focus.active ? (
              <Button variant="accent" size="sm" icon={Timer} onClick={() => setFocusOpen(true)}><span className="tnum">{String(Math.floor(focus.remaining / 60)).padStart(2, "0")}:{String(focus.remaining % 60).padStart(2, "0")}</span></Button>
            ) : (
              <IconButton icon={Timer} label="Start focus mode" onClick={() => startFocus()} size={18} />
            )}
            <Notifications />
            <span className="hidden sm:inline-flex"><Button icon={Plus} onClick={() => openCapture()} aria-label="Quick capture">Quick capture</Button></span>
            <Link href="/settings" aria-label="Preferences" className="ml-1 flex h-10 w-10 items-center justify-center rounded-full bg-forest font-display text-sm font-bold text-ivory sm:h-9 sm:w-9">{profile.name.trim().charAt(0).toUpperCase() || "D"}</Link>
          </div>
        </header>
        {saveError && (
          <div className="flex items-center justify-center gap-3 bg-[#f6ddd2] px-4 py-2 text-sm text-terracotta-deep" role="alert">
            <AlertTriangle size={15} /> Some changes have not been saved yet.
            <button className="font-semibold underline" onClick={retrySave}>Retry saving</button>
          </div>
        )}
        {profile.hasDemo && demoCount > 0 && <DemoBanner />}
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-5 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-6 lg:px-8 lg:py-8 lg:pb-8">{children}</main>
      </div>
      <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm lg:hidden">
        <div className="grid grid-cols-5">
          {[
            { href: "/", label: "Today", icon: LayoutDashboard },
            { href: "/work", label: "Work", icon: CheckSquare },
            { href: "/calendar", label: "Calendar", icon: CalendarDays },
            { href: "/notebook", label: "Notes", icon: NotebookPen },
          ].map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? path === "/" : path.startsWith(href);
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn("flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium", active ? "text-forest" : "text-muted")}>
                <Icon size={20} aria-hidden />{label}
              </Link>
            );
          })}
          <button type="button" onClick={() => openCapture()} className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-forest">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-forest text-ivory"><Plus size={18} aria-hidden /></span>
            Capture
          </button>
        </div>
      </nav>
      <SearchDialog />
      <CaptureDialog />
      <FocusMode />
    </div>
  );
}

function DemoBanner() {
  const router = useRouter();
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-sand/60 px-4 py-1.5 text-[13px] text-ink">
      <span>You are viewing <strong>demonstration data</strong>. Everything is editable.</span>
      <button className="font-semibold underline underline-offset-2" onClick={() => router.push("/settings#data")}>Remove demo data</button>
    </div>
  );
}
