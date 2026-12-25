import clsx, { type ClassValue } from "clsx";

export const cn = (...a: ClassValue[]) => clsx(a);
export const uid = () =>
  (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID().replace(/-/g, "").slice(0, 16) : Math.random().toString(36).slice(2, 18));

export const money = (n: number, currency = "USD", compact = false) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: compact || Math.abs(n) >= 1000 ? 0 : 2,
    notation: compact && Math.abs(n) >= 10000 ? "compact" : "standard",
  }).format(n);

export const pct = (a: number, b: number) => (b <= 0 ? 0 : Math.max(0, Math.min(100, Math.round((a / b) * 100))));
export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
export const plural = (n: number, w: string, p = w + "s") => `${n} ${n === 1 ? w : p}`;
export const groupBy = <T,>(xs: T[], k: (x: T) => string) =>
  xs.reduce<Record<string, T[]>>((m, x) => ((m[k(x)] ||= []).push(x), m), {});

export const BRAND = "#7C3336";
export const BRAND_SOFT = "#C47A72";
export const PALETTE = [BRAND, "#D68C70", "#E9CFA0", BRAND_SOFT, "#B5683F", "#8B8A6B", "#4F7A8A", "#A9754F"];

const LEGACY_COLORS: Record<string, string> = { "#315b47": BRAND, "#7e9c86": BRAND_SOFT };
export const recolorLegacy = (color: string) => LEGACY_COLORS[color.toLowerCase()] ?? color;

export function sanitizeHtml(html: string) {
  if (typeof document === "undefined") return html;
  const tpl = document.createElement("template");
  tpl.innerHTML = html;
  const allowedTags = new Set(["B", "STRONG", "I", "EM", "U", "H1", "H2", "H3", "UL", "OL", "LI", "P", "BR", "DIV", "BLOCKQUOTE", "A", "SPAN", "CODE", "HR"]);
  const walk = (n: Node) => {
    [...n.childNodes].forEach((c) => {
      if (c.nodeType === 1) {
        const el = c as HTMLElement;
        if (!allowedTags.has(el.tagName)) {
          if (["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED"].includes(el.tagName)) { el.remove(); return; }
          walk(el);
          el.replaceWith(...el.childNodes);
          return;
        }
        [...el.attributes].forEach((a) => {
          if (!(el.tagName === "A" && a.name === "href" && /^(https?:|mailto:)/i.test(a.value))) el.removeAttribute(a.name);
        });
        walk(el);
      }
    });
  };
  walk(tpl.content);
  return tpl.innerHTML;
}
export const stripHtml = (h: string) => h.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
