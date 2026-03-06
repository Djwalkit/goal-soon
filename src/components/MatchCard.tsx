type MatchItem = {
  fixture_id: number;
  status_short: string;
  minute: number;
  goals_home: number;
  goals_away: number;
  league_name: string;
  league_country: string;
  home: string;
  away: string;
  signal: number;
  proba_next_10: number;
  window: {
    p10: number;
    p5: number;
    accel: number;
    dominance: number;
    pace_shots: number;
    pace_corners: number;
    w_long: number;
    w_short: number;
    w10_sot: number;
    w10_shots: number;
    w10_corners: number;
  };
  is_spike: boolean;
};

function tag(signal: number, isSpike: boolean) {
  if (isSpike) return "SPIKE";
  if (signal >= 85) return "VERY HOT";
  if (signal >= 70) return "HOT";
  if (signal >= 45) return "WARM";
  return "LOW";
}

export function MatchCard({ it, onSelect }: { it: MatchItem; onSelect: (it: MatchItem) => void }) {
  const t = tag(it.signal, it.is_spike);
  const badgeClass = it.is_spike ? "badgeSpike" : (it.signal >= 70 ? "badgeHot" : "");
  const domPct = Math.round((it.window?.dominance ?? 0) * 100);
  const p10 = Math.round((it.window?.p10 ?? 0) * 10) / 10;
  const p5 = Math.round((it.window?.p5 ?? 0) * 10) / 10;
  const accel = Math.round((it.window?.accel ?? 0) * 10) / 10;

  const probaPct = Math.round((it.proba_next_10 ?? 0) * 100);

  return (
    <div className="card" onClick={() => onSelect(it)} style={{ cursor: "pointer" }}>
      <div className="leagueBar">
        <div className="leagueName">
          {it.league_name}{it.league_country ? ` · ${it.league_country}` : ""}
        </div>
        <div className="liveMeta">
          <span className="dot" />
          {it.status_short} · {it.minute}&apos;
        </div>
      </div>

      <div className="cardBody">
        <div className="teams">
          <div className="teamBlock">
            <div className="team">{it.home}</div>
            <div className="team team2">{it.away}</div>
          </div>
          <div className="score">{it.goals_home}–{it.goals_away}</div>
        </div>

        <div className="meta">
          <div className="badges">
            <span className={"badge " + badgeClass}>{t}</span>
            <span className="badge">Goal next 10&apos;: {probaPct}%</span>
          </div>
          <div>
            Dom {domPct}% · Accel {accel}
          </div>
        </div>

        <div className="signalRow">
          <div className="signal">
            {it.signal}/100 <small>signal</small>
          </div>
          <div className="small" style={{ textAlign: "right" }}>
            Pace S {Math.round((it.window?.pace_shots ?? 0) * 100) / 100}<br />
            Pace C {Math.round((it.window?.pace_corners ?? 0) * 100) / 100}
          </div>
        </div>

        <div className="barWrap">
          <div className="bar" style={{ width: `${Math.max(0, Math.min(100, it.signal))}%` }} />
        </div>

        <div className="chips">
          <span className="chip">p10 {p10}</span>
          <span className="chip">p5 {p5}</span>
          <span className="chip">w {it.window?.w_long}/{it.window?.w_short} min</span>
          <span className="chip">w10 SOT {Math.round(it.window?.w10_sot ?? 0)}</span>
          <span className="chip">w10 Corners {Math.round(it.window?.w10_corners ?? 0)}</span>
        </div>
      </div>
    </div>
  );
}
