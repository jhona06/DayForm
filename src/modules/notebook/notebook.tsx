"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Bold, BookOpen, FilePlus2, FolderPlus, Heading2, Italic, Lightbulb, Link2, List, ListOrdered, NotebookPen, Pin, PinOff, Quote, Search, Trash2, Underline, Archive, Eraser, Copy } from "lucide-react";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { Badge, Button, ConfirmDialog, Dialog, Empty, Field, IconButton, Input, Menu, MenuItem, Select } from "@/components/ui/kit";
import { cn, sanitizeHtml, stripHtml } from "@/lib/utils";
import { fmtLong, fmtShort, todayISO } from "@/lib/dates";
import type { Note, NoteKind } from "@/lib/types";

type Filter = { type: "all" | "pinned" | NoteKind | "archived" | "folder" | "tag"; value?: string };
const KINDS: { v: NoteKind; l: string }[] = [{ v: "note", l: "Note" }, { v: "journal", l: "Journal" }, { v: "idea", l: "Content idea" }, { v: "template", l: "Template" }];

export function NotebookModule() {
  const { data, put, del } = useStore();
  const { toast } = useToast();
  const router = useRouter();
  const params = useSearchParams();
  const [filter, setFilter] = useState<Filter>({ type: "all" });
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const [folderDlg, setFolderDlg] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [confirm, setConfirm] = useState(false);
  const today = todayISO();

  useEffect(() => { const id = params.get("open"); if (id && data.notes.some((n) => n.id === id)) { setSel(id); router.replace("/notebook"); } }, [params, data.notes, router]);

  const tags = useMemo(() => [...new Set(data.notes.flatMap((n) => n.tags))].sort(), [data.notes]);
  const list = useMemo(() => {
    const term = q.toLowerCase();
    return data.notes
      .filter((n) => (filter.type === "archived" ? n.archived : !n.archived))
      .filter((n) => filter.type === "all" || filter.type === "archived" || (filter.type === "pinned" ? n.pinned : filter.type === "folder" ? n.folder === filter.value : filter.type === "tag" ? n.tags.includes(filter.value!) : n.kind === filter.type))
      .filter((n) => !term || `${n.title} ${n.tags.join(" ")} ${stripHtml(n.body)}`.toLowerCase().includes(term))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  }, [data.notes, filter, q]);
  const note = data.notes.find((n) => n.id === sel) ?? null;
  const templates = data.notes.filter((n) => n.kind === "template" && !n.archived);

  const create = (over: Partial<Note> = {}) => {
    const [n] = put("notes", { title: "", body: "", folder: filter.type === "folder" ? filter.value! : "", tags: filter.type === "tag" ? [filter.value!] : [], pinned: false, kind: filter.type === "journal" || filter.type === "idea" || filter.type === "template" ? filter.type : "note", updatedAt: new Date().toISOString(), ...over });
    setSel(n.id);
  };
  const todayJournal = () => {
    const ex = data.notes.find((n) => n.kind === "journal" && n.date === today && !n.archived);
    if (ex) { setSel(ex.id); return; }
    create({ kind: "journal", date: today, title: `Journal · ${fmtLong(today)}`, folder: "", tags: [] });
  };
  const count = (f: (n: Note) => boolean) => data.notes.filter((n) => !n.archived && f(n)).length;

  const NavBtn = ({ f, label, icon: Icon, n }: { f: Filter; label: string; icon?: typeof List; n?: number }) => {
    const active = filter.type === f.type && filter.value === f.value;
    return <button onClick={() => { setFilter(f); setSel(null); }} className={cn("flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm", active ? "bg-sage font-semibold text-forest-deep" : "text-muted hover:bg-sage-soft hover:text-ink")}>{Icon && <Icon size={14} />}<span className="flex-1 truncate">{label}</span>{n !== undefined && <span className="tnum text-xs text-faint">{n}</span>}</button>;
  };

  return (
    <>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div><p className="eyebrow mb-1">Notebook & journal</p><h1 className="text-[26px] font-bold sm:text-[30px]">Write it down</h1></div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto"><Button variant="secondary" icon={BookOpen} onClick={todayJournal}>Today&apos;s journal</Button>
          <Menu trigger={({ toggle }) => <Button variant="secondary" icon={Copy} onClick={toggle}>From template</Button>}>{(close) => templates.length === 0 ? <p className="px-3 py-2 text-sm text-muted">No templates yet. Create a note and set its type to Template.</p> : templates.map((t) => <MenuItem key={t.id} onClick={() => { close(); create({ title: t.title.replace(/template/i, "").trim() || "Untitled", body: t.body, tags: t.tags.filter((x) => x !== "template"), kind: "note" }); }}>{t.title}</MenuItem>)}</Menu>
          <Button icon={FilePlus2} onClick={() => create()}>New note</Button></div>
      </header>
      <div className="grid min-h-[620px] gap-6 lg:grid-cols-[190px_300px_minmax(0,1fr)]">
        <nav aria-label="Notebook filters" className={cn("space-y-0.5", sel && "hidden lg:block")}>
          <NavBtn f={{ type: "all" }} label="All notes" icon={NotebookPen} n={count(() => true)} />
          <NavBtn f={{ type: "pinned" }} label="Pinned" icon={Pin} n={count((n) => n.pinned)} />
          <NavBtn f={{ type: "journal" }} label="Journal" icon={BookOpen} n={count((n) => n.kind === "journal")} />
          <NavBtn f={{ type: "idea" }} label="Content ideas" icon={Lightbulb} n={count((n) => n.kind === "idea")} />
          <NavBtn f={{ type: "template" }} label="Templates" icon={Copy} n={count((n) => n.kind === "template")} />
          <div className="flex items-center justify-between px-2.5 pt-4"><span className="eyebrow">Folders</span><IconButton icon={FolderPlus} label="New folder" size={14} onClick={() => { setFolderName(""); setFolderDlg(true); }} /></div>
          {data.folders.map((f) => <NavBtn key={f.id} f={{ type: "folder", value: f.name }} label={f.name} n={count((n) => n.folder === f.name)} />)}
          {tags.length > 0 && <p className="eyebrow px-2.5 pt-4">Tags</p>}
          {tags.map((t) => <NavBtn key={t} f={{ type: "tag", value: t }} label={`# ${t}`} />)}
          <div className="pt-4"><NavBtn f={{ type: "archived" }} label="Archive" icon={Archive} n={data.notes.filter((n) => n.archived).length} /></div>
        </nav>
        <section className={cn("min-w-0", sel && "hidden lg:block")} aria-label="Notes">
          <div className="relative mb-3"><Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" /><Input aria-label="Search notes" placeholder="Search notes" className="pl-8" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          {list.length === 0 ? <Empty icon={NotebookPen} title={q ? "No notes match" : "Nothing here yet"} body={q ? "Try a different search term." : "Start writing. Notes autosave as you type."} action={!q && <Button icon={FilePlus2} onClick={() => create()}>New note</Button>} /> : (
            <ul className="scroll-thin max-h-[640px] overflow-y-auto">{list.map((n) => (
              <li key={n.id}><button onClick={() => setSel(n.id)} className={cn("w-full border-b border-line px-2 py-3 text-left", sel === n.id ? "bg-sage" : "hover:bg-sage-soft/60")}>
                <div className="flex items-center gap-1.5">{n.pinned && <Pin size={12} className="shrink-0 text-terracotta-deep" />}<span className="truncate text-sm font-semibold">{n.title || "Untitled"}</span></div>
                <p className="mt-0.5 line-clamp-2 text-xs text-muted">{stripHtml(n.body) || "Empty note"}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-faint"><span>{fmtShort(n.updatedAt.slice(0, 10))}</span>{n.kind !== "note" && <Badge tone="sand">{n.kind}</Badge>}{n.tags.slice(0, 2).map((t) => <span key={t}>#{t}</span>)}</div>
              </button></li>))}</ul>)}
        </section>
        <section className={cn("min-w-0 border-line lg:border-l lg:pl-6", !sel && "hidden lg:block")} aria-label="Editor">
          {note ? <Editor key={note.id} note={note} folders={data.folders.map((f) => f.name)} onBack={() => setSel(null)} onDelete={() => setConfirm(true)} />
            : <div className="flex h-full min-h-72 items-center justify-center"><Empty icon={NotebookPen} title="Select a note" body="Pick a note to read or edit, or start a new one." /></div>}
        </section>
      </div>
      <Dialog open={folderDlg} onClose={() => setFolderDlg(false)} title="New folder" footer={<><Button variant="secondary" onClick={() => setFolderDlg(false)}>Cancel</Button><Button disabled={!folderName.trim()} onClick={() => { const n = folderName.trim(); if (data.folders.some((f) => f.name.toLowerCase() === n.toLowerCase())) return toast("A folder with that name exists", "err"); put("folders", { name: n }); setFolderDlg(false); toast("Folder created"); }}>Create</Button></>}>
        <Field label="Folder name">{(id) => <Input id={id} value={folderName} onChange={(e) => setFolderName(e.target.value)} maxLength={40} />}</Field>
      </Dialog>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} title="Delete this note?" body="This permanently deletes the note. Archive it if you might need it again." onConfirm={() => { del("notes", sel!); setSel(null); toast("Note deleted"); }} />
    </>
  );
}

function Editor({ note, folders, onBack, onDelete }: { note: Note; folders: string[]; onBack: () => void; onDelete: () => void }) {
  const { put } = useStore();
  const { toast } = useToast();
  const [title, setTitle] = useState(note.title);
  const [tagText, setTagText] = useState(note.tags.join(", "));
  const [state, setState] = useState<"saved" | "saving">("saved");
  const body = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef(note);
  latest.current = note;
  useEffect(() => { if (body.current) body.current.innerHTML = sanitizeHtml(note.body); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const flush = useCallback((patch: Partial<Note> = {}) => {
    put("notes", { ...latest.current, title, body: sanitizeHtml(body.current?.innerHTML ?? ""), updatedAt: new Date().toISOString(), ...patch });
    setState("saved");
  }, [put, title]);
  const schedule = () => { setState("saving"); clearTimeout(timer.current); timer.current = setTimeout(() => flush(), 600); };
  useEffect(() => () => clearTimeout(timer.current), []);
  const cmd = (c: string, v?: string) => { body.current?.focus(); document.execCommand(c, false, v); schedule(); };
  const link = () => { const u = window.prompt("Link address (https://…)"); if (u && /^(https?:|mailto:)/i.test(u)) cmd("createLink", u); else if (u) toast("Links must start with http(s):// or mailto:", "err"); };

  const T = ({ i: I, l, on }: { i: typeof Bold; l: string; on: () => void }) => <button type="button" aria-label={l} title={l} onMouseDown={(e) => e.preventDefault()} onClick={on} className="flex h-8 w-8 items-center justify-center rounded text-muted hover:bg-sage hover:text-ink"><I size={15} /></button>;
  return (
    <div className="flex h-full flex-col">
      <div className="mb-3 flex items-center gap-1">
        <IconButton icon={ArrowLeft} label="Back to notes" className="lg:hidden" onClick={() => { flush(); onBack(); }} />
        <span className="text-xs text-muted" aria-live="polite">{state === "saving" ? "Saving…" : `Saved · edited ${fmtShort(note.updatedAt.slice(0, 10))}`}</span>
        <div className="ml-auto flex">
          <IconButton icon={note.pinned ? PinOff : Pin} label={note.pinned ? "Unpin" : "Pin note"} onClick={() => flush({ pinned: !note.pinned })} />
          <IconButton icon={Archive} label={note.archived ? "Restore" : "Archive"} onClick={() => { flush({ archived: !note.archived }); toast(note.archived ? "Note restored" : "Note archived"); onBack(); }} />
          <IconButton icon={Trash2} label="Delete note" onClick={onDelete} />
        </div>
      </div>
      <input aria-label="Note title" value={title} onChange={(e) => { setTitle(e.target.value); schedule(); }} placeholder="Untitled" className="mb-2 w-full bg-transparent font-display text-2xl font-bold outline-none placeholder:text-faint" maxLength={160} />
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-[130px_150px_1fr]">
        <Select aria-label="Note type" value={note.kind} onChange={(e) => flush({ kind: e.target.value as NoteKind, date: e.target.value === "journal" ? note.date ?? todayISO() : note.date })}>{KINDS.map((k) => <option key={k.v} value={k.v}>{k.l}</option>)}</Select>
        <Select aria-label="Folder" value={note.folder} onChange={(e) => flush({ folder: e.target.value })}><option value="">No folder</option>{folders.map((f) => <option key={f}>{f}</option>)}</Select>
        <Input aria-label="Tags" placeholder="Tags, comma separated" value={tagText} onChange={(e) => setTagText(e.target.value)} onBlur={() => flush({ tags: [...new Set(tagText.split(",").map((t) => t.trim().replace(/^#/, "").toLowerCase()).filter(Boolean))] })} className="col-span-2 sm:col-span-1" />
      </div>
      <div role="toolbar" aria-label="Formatting" className="mb-2 flex flex-wrap gap-0.5 border-y border-line py-1">
        <T i={Bold} l="Bold" on={() => cmd("bold")} /><T i={Italic} l="Italic" on={() => cmd("italic")} /><T i={Underline} l="Underline" on={() => cmd("underline")} /><T i={Heading2} l="Heading" on={() => cmd("formatBlock", "H2")} />
        <T i={List} l="Bullet list" on={() => cmd("insertUnorderedList")} /><T i={ListOrdered} l="Numbered list" on={() => cmd("insertOrderedList")} /><T i={Quote} l="Quote" on={() => cmd("formatBlock", "BLOCKQUOTE")} /><T i={Link2} l="Link" on={link} /><T i={Eraser} l="Clear formatting" on={() => { cmd("removeFormat"); cmd("formatBlock", "P"); }} />
      </div>
      <div ref={body} contentEditable suppressContentEditableWarning role="textbox" aria-multiline aria-label="Note body" data-placeholder="Start writing…" onInput={schedule} onBlur={() => flush()} onPaste={(e) => { e.preventDefault(); document.execCommand("insertText", false, e.clipboardData.getData("text/plain")); }} className="prose-note scroll-thin min-h-[320px] flex-1 overflow-y-auto" />
    </div>
  );
}
