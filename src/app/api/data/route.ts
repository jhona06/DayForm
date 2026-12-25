import { NextResponse } from "next/server";
import { allowed, applyOps, readAll, resetAll, type Op } from "@/server/db";

const MAX_BODY = 5_000_000;

export async function GET() {
  try {
    return NextResponse.json({ collections: await readAll() }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not read data" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const text = await req.text();
    if (text.length > MAX_BODY) return NextResponse.json({ error: "Payload too large" }, { status: 413 });
    const body = JSON.parse(text) as { ops?: Op[]; reset?: boolean };
    if (body.reset) {
      await resetAll();
      return NextResponse.json({ ok: true });
    }
    const ops = body.ops;
    if (!Array.isArray(ops)) return NextResponse.json({ error: "ops required" }, { status: 400 });
    for (const op of ops) {
      if (!allowed.has(op.col)) return NextResponse.json({ error: `Unknown collection ${op.col}` }, { status: 400 });
      for (const it of op.put ?? []) {
        if (!it || typeof it !== "object" || typeof it.id !== "string" || it.id.length > 80) {
          return NextResponse.json({ error: "Every item needs a string id" }, { status: 400 });
        }
      }
      if (op.del && !op.del.every((x) => typeof x === "string")) {
        return NextResponse.json({ error: "Invalid delete ids" }, { status: 400 });
      }
    }
    await applyOps(ops);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not save data" }, { status: 500 });
  }
}
