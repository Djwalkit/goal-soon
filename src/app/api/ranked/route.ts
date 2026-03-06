import { NextResponse } from "next/server";
import { apiGet } from "@/lib/apiFootball";
import { computeWindow, type Totals } from "@/lib/model";

export const dynamic = "force-dynamic";

function safeNum(n: any, d = 0) {
  const x = Number(n);
  return Number.isFinite(x) ? x : d;
}

function statMap(stats: any[] | undefined | null) {
  const m: Record<string, number> = {};
  for (const s of stats ?? []) {
    const k = String(s?.type ?? "").toLowerCase();
    const v = safeNum(s?.value, 0);
    m[k] = v;
  }
  return m;
}

function pickTeamStatsBlock(resp: any[], teamId: number) {
  // API-Football fixtures/statistics response contains objects with { team: { id }, statistics: [...] }
  const found = (resp ?? []).find((x: any) => safeNum(x?.team?.id, 0) === teamId);
  return found?.statistics ?? null;
}

function isSpike(window: any) {
  // pragmatic spike definition: acceleration + meaningful short pressure
  const accel = safeNum(window?.accel, 0);
  const p5 = safeNum(window?.p5, 0);
  return accel >= 1.25 && p5 >= 0.9;
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const tab = (url.searchParams.get("tab") || "all").toLowerCase();
    const q = (url.searchParams.get("q") || "").trim().toLowerCase();

    const scoreMode = url.searchParams.get("scoreMode") || "DRAW"; // DRAW | ZERO_ZERO
    const maxDrawGoals = safeNum(url.searchParams.get("maxDrawGoals"), 6);
    const minMinute = safeNum(url.searchParams.get("minMinute"), 5);
    const wLong = safeNum(url.searchParams.get("wLong"), 10);
    const wShort = safeNum(url.searchParams.get("wShort"), 5);

    // 1) Live fixtures
    const live = await apiGet("/fixtures", { live: "all" });
    const fixtures = live?.response ?? [];

    const items: any[] = [];

    for (const fx of fixtures) {
      const fixtureId = safeNum(fx?.fixture?.id, 0);
      if (!fixtureId) continue;

      const minute = safeNum(fx?.fixture?.status?.elapsed, 0);
      const statusShort = fx?.fixture?.status?.short ?? "";

      const leagueName = fx?.league?.name ?? "";
      const leagueCountry = fx?.league?.country ?? "";
      const leagueId = safeNum(fx?.league?.id, 0);

      const home = fx?.teams?.home?.name ?? "";
      const away = fx?.teams?.away?.name ?? "";

      const home_team_id = safeNum(fx?.teams?.home?.id, 0);
      const away_team_id = safeNum(fx?.teams?.away?.id, 0);

      const goals_home = safeNum(fx?.goals?.home, 0);
      const goals_away = safeNum(fx?.goals?.away, 0);

      if (minute < minMinute) continue;

      const totalGoals = goals_home + goals_away;
      const isDraw = goals_home === goals_away;

      if (scoreMode === "ZERO_ZERO") {
        if (!(goals_home === 0 && goals_away === 0)) continue;
      } else {
        if (!isDraw) continue;
        if (totalGoals > maxDrawGoals) continue;
      }

      if (q) {
        const hay = `${home} ${away} ${leagueName} ${leagueCountry}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }

      // 2) Live stats (best-effort). We keep HOME vs AWAY split.
      let h_shots = 0, a_shots = 0;
      let h_sot = 0, a_sot = 0;
      let h_corners = 0, a_corners = 0;
      let h_dang = 0, a_dang = 0;
      let h_xg = 0, a_xg = 0;

      try {
        const st = await apiGet("/fixtures/statistics", { fixture: String(fixtureId) });
        const resp = st?.response ?? [];

        const homeBlock = pickTeamStatsBlock(resp, home_team_id);
        const awayBlock = pickTeamStatsBlock(resp, away_team_id);

        const H = statMap(homeBlock);
        const A = statMap(awayBlock);

        h_shots = safeNum(H["total shots"], 0);
        a_shots = safeNum(A["total shots"], 0);

        h_sot = safeNum(H["shots on goal"], 0);
        a_sot = safeNum(A["shots on goal"], 0);

        h_corners = safeNum(H["corner kicks"], 0);
        a_corners = safeNum(A["corner kicks"], 0);

        h_dang = safeNum(H["dangerous attacks"], 0);
        a_dang = safeNum(A["dangerous attacks"], 0);

        // xG is not always present; some leagues don’t provide it
        h_xg = safeNum(H["expected goals"], 0);
        a_xg = safeNum(A["expected goals"], 0);
      } catch {
        // stats can fail for some fixtures; keep zeros
      }

      const t: Totals = {
        minute,

        h_sot, a_sot,
        h_shots, a_shots,
        h_corners, a_corners,
        h_dang, a_dang,
        h_xg, a_xg,

        sot: h_sot + a_sot,
        shots: h_shots + a_shots,
        corners: h_corners + a_corners,
        dang: h_dang + a_dang,
        xg: h_xg + a_xg,
      };

      // 3) Model output
      const win = computeWindow(t, wLong, wShort);

      const item = {
        fixture_id: fixtureId,
        league_id: leagueId,
        league_name: leagueName,
        league_country: leagueCountry,

        home,
        away,
        home_team_id,
        away_team_id,

        status_short: statusShort,
        minute,

        goals_home,
        goals_away,

        // important outputs
        signal: safeNum((win as any).signal, 0),
        proba_next_10: safeNum((win as any).probaNext10, 0),

        // show the window metrics in UI
        window: {
          w_long: wLong,
          w_short: wShort,
          w10_sot: safeNum((win as any).w10_sot, 0),
          w10_shots: safeNum((win as any).w10_shots, 0),
          w10_corners: safeNum((win as any).w10_corners, 0),
          w10_dang: safeNum((win as any).w10_dang, 0),
          w5_sot: safeNum((win as any).w5_sot, 0),
          w5_shots: safeNum((win as any).w5_shots, 0),
          w5_corners: safeNum((win as any).w5_corners, 0),
          w5_dang: safeNum((win as any).w5_dang, 0),
          p10: safeNum((win as any).p10, 0),
          p5: safeNum((win as any).p5, 0),
          accel: safeNum((win as any).accel, 0),
          dominance: safeNum((win as any).dominance, 0),
          pace_shots: safeNum((win as any).paceShots, 0),
          pace_corners: safeNum((win as any).paceCorners, 0),
        },

        is_spike: isSpike(win),
      };

      if (tab === "hot" && item.signal < 70) continue;
      if (tab === "spikes" && !item.is_spike) continue;

      items.push(item);
    }

    items.sort((a, b) => (b.signal ?? 0) - (a.signal ?? 0));

    return NextResponse.json({
      items,
      tab,
      query: q,
      config: { scoreMode, maxDrawGoals, minMinute, wLong, wShort },
      meta: {
        ts: new Date().toISOString(),
        checked_live: fixtures.length,
        stats_calls: null,
        returned: items.length,
      },
    });
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message ?? "Unknown error" },
      { status: 500 }
    );
  }
}