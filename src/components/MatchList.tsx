"use client";

type MatchItem = any;

function tag(signal: number, isSpike: boolean) {
  if (isSpike) return "SPIKE";
  if (signal >= 85) return "VERY HOT";
  if (signal >= 70) return "HOT";
  if (signal >= 45) return "WARM";
  return "LOW";
}

export function MatchList({
  items,
  onSelect,
}: {
  items: MatchItem[];
  onSelect: (it: MatchItem) => void;
}) {
  return (
    <div className="card" style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0 }}>
        <thead>
          <tr style={{ textAlign: "left", color: "var(--muted)" }}>
            {["League", "Match", "Min", "Score", "Signal", "Prob(10’)", "Tag"].map((h) => (
              <th key={h} style={{ fontSize: 12, padding: "12px 12px", borderBottom: "1px solid var(--border)" }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={7} style={{ padding: 14, color: "var(--muted)" }}>
                No matches for this view.
              </td>
            </tr>
          ) : (
            items.map((it) => {
              const t = tag(it.signal, it.is_spike);
              return (
                <tr
                  key={it.fixture_id}
                  onClick={() => onSelect(it)}
                  style={{ cursor: "pointer" }}
                >
                  <td style={{ padding: "12px 12px", borderBottom: "1px solid var(--border)", fontSize: 12, color: "var(--muted)" }}>
                    {it.league_name}{it.league_country ? ` · ${it.league_country}` : ""}
                  </td>
                  <td style={{ padding: "12px 12px", borderBottom: "1px solid var(--border)", fontSize: 12 }}>
                    <span style={{ fontWeight: 900 }}>{it.home}</span> vs <span style={{ fontWeight: 900 }}>{it.away}</span>
                  </td>
                  <td style={{ padding: "12px 12px", borderBottom: "1px solid var(--border)", fontSize: 12 }}>
                    {it.minute}'
                  </td>
                  <td style={{ padding: "12px 12px", borderBottom: "1px solid var(--border)", fontSize: 12 }}>
                    {it.goals_home}–{it.goals_away}
                  </td>
                  <td style={{ padding: "12px 12px", borderBottom: "1px solid var(--border)", fontSize: 12, fontWeight: 950 }}>
                    {it.signal}
                  </td>
                  <td style={{ padding: "12px 12px", borderBottom: "1px solid var(--border)", fontSize: 12 }}>
                    {Math.round(it.proba_next_10 * 100)}%
                  </td>
                  <td style={{ padding: "12px 12px", borderBottom: "1px solid var(--border)", fontSize: 12, color: "var(--muted)" }}>
                    {t}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
