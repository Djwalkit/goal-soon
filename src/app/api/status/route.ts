import { NextResponse } from "next/server";
import { apiGet } from "@/lib/apiFootball";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const j = await apiGet("/status", {});
    return NextResponse.json({ ok: true, status: j?.response ?? j });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message ?? "Unknown error" }, { status: 400 });
  }
}
