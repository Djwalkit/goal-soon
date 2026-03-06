import { NextResponse } from "next/server";
import { apiGet } from "@/lib/apiFootball";

export const dynamic = "force-dynamic";

function fmtDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString();
  } catch {
    return iso?.slice(0, 10) ?? "";
  }
}

function resultLetter(goalsFor: number, goalsAgainst: number): "W" | "D" | "L" | "" {
  if (!Number.isFinite(goalsFor) || !Number.isFinite(goalsAgainst)) return "";
  if (goalsFor === goalsAgainst) return "D";
  return goalsFor > goalsAgainst ? "W" : "L";
}

async function fetchLast(teamId: number, last: number) {
  const j = await apiGet("/fixtures", {
    team: String(teamId),
    last: String(last),
  });

  const fixtures = j?.response ?? [];

  return fixtures.map((fx: any) => {
    const homeId = fx?.teams?.home?.id;
    const awayId = fx?.teams?.away?.id;

    const homeName = fx?.teams?.home?.name ?? "";
    const awayName = fx?.teams?.away?.name ?? "";

    const goalsHome = Number(fx?.goals?.home ?? 0);
    const goalsAway = Number(fx?.goals?.away ?? 0);

    const isHome = Number(homeId) === Number(teamId);
    const opp = isHome ? awayName : homeName;

    const goalsFor = isHome ? goalsHome : goalsAway;
    const goalsAgainst = isHome ? goalsAway : goalsHome;

    return {
      date: fmtDate(fx?.fixture?.date ?? ""),
      opp,
      score: `${goalsFor}–${goalsAgainst}`,
      result: resultLetter(goalsFor, goalsAgainst),
    };
  });
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const homeTeamId = Number(url.searchParams.get("homeTeamId") || 0);
    const awayTeamId = Number(url.searchParams.get("awayTeamId") || 0);
    const last = Number(url.searchParams.get("last") || 10);

    if (!homeTeamId || !awayTeamId) {
      return NextResponse.json(
        { error: "Missing homeTeamId or awayTeamId" },
        { status: 400 }
      );
    }

    const [homeForm, awayForm] = await Promise.all([
      fetchLast(homeTeamId, last),
      fetchLast(awayTeamId, last),
    ]);

    return NextResponse.json({ homeForm, awayForm });
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message ?? "Unknown error" },
      { status: 500 }
    );
  }
}