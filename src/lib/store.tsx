"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { COLLECTION_NAMES, type Collections, type ColName, type Profile } from "./types";
import { recolorLegacy, uid } from "./utils";
import { useToast } from "@/components/ui/toast";

type Status = "loading" | "ready" | "error";
interface Op { col: string; put?: unknown[]; del?: string[] }

interface StoreCtx {
  status: Status;
  data: Collections;
  saveError: boolean;
  put: <K extends ColName>(col: K, items: Partial<Collections[K][number]> | Partial<Collections[K][number]>[]) => Collections[K][number][];
  del: (col: ColName, ids: string | string[]) => void;
  resetAll: () => Promise<void>;
  reload: () => void;
  retrySave: () => void;
  flush: () => Promise<void>;
}

const empty = (): Collections => Object.fromEntries(COLLECTION_NAMES.map((n) => [n, []])) as unknown as Collections;
const Ctx = createContext<StoreCtx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  const [status, setStatus] = useState<Status>("loading");
  const [data, setData] = useState<Collections>(empty);
  const [saveError, setSaveError] = useState(false);
  const dataRef = useRef(data);
  dataRef.current = data;
  const chain = useRef<Promise<void>>(Promise.resolve());
  const failed = useRef<Op[]>([]);

  const load = useCallback(() => {
    setStatus("loading");
    fetch("/api/data", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("bad status"))))
      .then((j: { collections: Collections }) => {
        const next = { ...empty(), ...j.collections };
        const ops: Op[] = [];
        (["categories", "projects", "events", "habits"] as const).forEach((col) => {
          const items = next[col] as { id: string; color: string }[];
          const changed = items.filter((x) => recolorLegacy(x.color) !== x.color).map((x) => ({ ...x, color: recolorLegacy(x.color) }));
          if (!changed.length) return;
          const map = new Map(changed.map((x) => [x.id, x]));
          next[col] = items.map((x) => map.get(x.id) ?? x) as never;
          ops.push({ col, put: changed });
        });
        setData(next);
        setStatus("ready");
        if (ops.length) fetch("/api/data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ops }) }).catch(() => {});
      })
      .catch(() => setStatus("error"));
  }, []);
  useEffect(load, [load]);

  const send = useCallback(
    (ops: Op[]) => {
      chain.current = chain.current.then(async () => {
        try {
          const r = await fetch("/api/data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ops }), keepalive: JSON.stringify({ ops }).length < 60000 });
          if (!r.ok) throw new Error();
          setSaveError(false);
        } catch {
          failed.current.push(...ops);
          setSaveError(true);
          toast("Couldn't save your last change. It is kept on screen and will be retried.", "err");
        }
      });
    },
    [toast],
  );

  const put: StoreCtx["put"] = useCallback(
    (col, items) => {
      const list = (Array.isArray(items) ? items : [items]).map((i) => ({
        ...i,
        id: (i as { id?: string }).id || uid(),
        createdAt: (i as { createdAt?: string }).createdAt || new Date().toISOString(),
      })) as Collections[typeof col][number][];
      setData((d) => {
        const cur = d[col] as { id: string }[];
        const map = new Map(list.map((i) => [(i as { id: string }).id, i]));
        const next = cur.map((c) => (map.has(c.id) ? { ...c, ...(map.get(c.id) as object) } : c));
        const have = new Set(cur.map((c) => c.id));
        list.forEach((i) => !have.has((i as { id: string }).id) && next.push(i as never));
        return { ...d, [col]: next };
      });
      // persist merged result of items (full docs, merged with current for existing)
      const merged = list.map((i) => {
        const prev = (dataRef.current[col] as { id: string }[]).find((c) => c.id === (i as { id: string }).id);
        return prev ? { ...prev, ...i } : i;
      });
      send([{ col, put: merged }]);
      return merged as Collections[typeof col][number][];
    },
    [send],
  );

  const del = useCallback(
    (col: ColName, ids: string | string[]) => {
      const set = new Set(Array.isArray(ids) ? ids : [ids]);
      setData((d) => ({ ...d, [col]: (d[col] as { id: string }[]).filter((x) => !set.has(x.id)) }));
      send([{ col, del: [...set] }]);
    },
    [send],
  );

  const resetAll = useCallback(async () => {
    await chain.current;
    const r = await fetch("/api/data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reset: true }) });
    if (!r.ok) throw new Error("reset failed");
    setData(empty());
  }, []);

  const retrySave = useCallback(() => {
    const ops = failed.current;
    failed.current = [];
    if (ops.length) send(ops);
    else setSaveError(false);
  }, [send]);

  const flush = useCallback(() => chain.current, []);
  const value = useMemo(() => ({ status, data, saveError, put, del, resetAll, reload: load, retrySave, flush }), [status, data, saveError, put, del, resetAll, load, retrySave, flush]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error("StoreProvider missing");
  return c;
}
export function useProfile() {
  const { data, put } = useStore();
  const profile = data.profile[0];
  const update = (patch: Partial<Profile>) => put("profile", { ...(profile ?? { id: "me" }), id: "me", ...patch } as Partial<Profile>);
  return { profile, update };
}
