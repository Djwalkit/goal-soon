"use client";

import { useEffect, useState } from "react";

export type HistoryPoint = {
  ts: string;
  minute: number;
  gh: number;
  ga: number;
  signal: number;
  proba: number;
  p10: number;
  p5: number;
  accel: number;
  dom: number;
};

type TeamFormRow = {
  date: string;
  opp: string;
  score: string;
  result: string;
};

export function MatchDetails({
  open,
  onClose,
  title,
  subtitle,
  history,
  homeTeamId,
  awayTeamId,
  homeName,
  awayName,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  history: HistoryPoint[];
  homeTeamId: number | null;
  awayTeamId: number | null;
  homeName: string;
  awayName: string;
}) {
  const [homeForm, setHomeForm] = useState<TeamFormRow[]>([]);
  const [awayForm, setAwayForm] = useState<TeamFormRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !homeTeamId || !awayTeamId) return;

    async function fetchForm() {
      setLoading(true);

      try {
        const url = new URL("/api/team-history", window.location.origin);
        url.searchParams.set("homeTeamId", String(homeTeamId));
        url.searchParams.set("awayTeamId", String(awayTeamId));
        url.searchParams.set("last", "10");

        const res = await fetch(url.toString());
        const j = await res.json();

        setHomeForm(j.homeForm ?? []);
        setAwayForm(j.awayForm ?? []);
      } catch (e) {
        console.error("Team history fetch failed", e);
      }

      setLoading(false);
    }

    fetchForm();
  }, [open, homeTeamId, awayTeamId]);

  if (!open) return null;

  const rows = [...(history ?? [])].slice(-10).reverse();

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
        background: "rgba(0,0,0,.35)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 18,
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="card"
        style={{
          width: "min(980px, 100%)",
          maxHeight: "86vh",
          overflow: "hidden",
          background: "#0b1f17",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: 14,
            borderBottom: "1px solid var(--border)",
          }}
        >
          <div>
            <div style={{ fontWeight: 900 }}>{title}</div>
            <div className="sub">{subtitle}</div>
          </div>

          <button className="btn" onClick={onClose}>
            Close
          </button>
        </div>

        <div
          style={{
            padding: 14,
            overflowY: "auto",
            maxHeight: "calc(86vh - 60px)",
          }}
        >
          {/* In-match history */}
          <h3>In-match history</h3>

          <table style={{ width: "100%" }}>
            <thead>
              <tr>
                <th>Time</th>
                <th>Min</th>
                <th>Score</th>
                <th>Signal</th>
                <th>Prob</th>
              </tr>
            </thead>

            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td>{new Date(r.ts).toLocaleTimeString()}</td>
                  <td>{r.minute}'</td>
                  <td>{r.gh}-{r.ga}</td>
                  <td>{r.signal}</td>
                  <td>{Math.round(r.proba * 100)}%</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ height: 20 }} />

          {/* Team form */}
          <h3>Team form – last 10 matches</h3>

          {loading && <div>Loading team history…</div>}

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <FormTable title={`${homeName} · last 10`} rows={homeForm} />
            <FormTable title={`${awayName} · last 10`} rows={awayForm} />
          </div>
        </div>
      </div>
    </div>
  );
}

function FormTable({ title, rows }: { title: string; rows: TeamFormRow[] }) {
  return (
    <div>
      <div style={{ fontWeight: 900, marginBottom: 8 }}>{title}</div>

      <table style={{ width: "100%" }}>
        <thead>
          <tr>
            <th>Date</th>
            <th>Opp</th>
            <th>Score</th>
            <th>R</th>
          </tr>
        </thead>

        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={4}>No history returned</td>
            </tr>
          ) : (
            rows.map((r, i) => (
              <tr key={i}>
                <td>{r.date}</td>
                <td>{r.opp}</td>
                <td>{r.score}</td>
                <td>{r.result}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}