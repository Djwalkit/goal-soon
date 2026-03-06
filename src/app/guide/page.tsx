import Link from "next/link";

export default function Guide() {
  return (
    <div className="container">
      <div className="card" style={{ padding: 18 }}>
        <div className="brand" style={{ marginBottom: 12 }}>
          <div className="logo" />
          <div>
            <h1 className="h1">User Guide</h1>
            <div className="sub">What each metric means and how to use the signal responsibly.</div>
          </div>
        </div>

        <div className="card" style={{ padding: 14, background: "rgba(255,255,255,.05)" }}>
          <div style={{ fontWeight: 950, fontSize: 16 }}>Signal (0–100)</div>
          <p style={{ color: "var(--muted)", margin: "8px 0 0" }}>
            A single score that ranks matches by how likely a goal is soon. It blends pressure (last 10&apos; and 5&apos;),
            acceleration, dominance, and time weighting. It updates on every refresh.
          </p>
          <div className="chips" style={{ marginTop: 10 }}>
            <span className="chip">LOW &lt; 45</span>
            <span className="chip">WARM 45–69</span>
            <span className="chip">HOT 70–84</span>
            <span className="chip">VERY HOT ≥ 85</span>
            <span className="chip">SPIKE ≥ 90</span>
          </div>
        </div>

        <div style={{ height: 12 }} />

        <div className="card" style={{ padding: 14, background: "rgba(255,255,255,.05)" }}>
          <div style={{ fontWeight: 950, fontSize: 16 }}>Goal next 10&apos; (Probability)</div>
          <p style={{ color: "var(--muted)", margin: "8px 0 0" }}>
            The probability that at least one goal happens in the next 10 minutes. This value is derived from the same
            underlying pressure model, so it changes minute-by-minute as the match evolves.
          </p>
        </div>

        <div style={{ height: 12 }} />

        <div className="card" style={{ padding: 14, background: "rgba(255,255,255,.05)" }}>
          <div style={{ fontWeight: 950, fontSize: 16 }}>Pressure (p10 / p5)</div>
          <p style={{ color: "var(--muted)", margin: "8px 0 0" }}>
            Pressure is computed from shots on target, total shots, corners, dangerous attacks, and (when available) expected goals.
            p10 is the pressure estimate for the last 10 minutes; p5 is the last 5 minutes.
          </p>
        </div>

        <div style={{ height: 12 }} />

        <div className="card" style={{ padding: 14, background: "rgba(255,255,255,.05)" }}>
          <div style={{ fontWeight: 950, fontSize: 16 }}>Acceleration (Accel)</div>
          <p style={{ color: "var(--muted)", margin: "8px 0 0" }}>
            Accel measures whether pressure is rising quickly (recent pressure is higher than the longer window). Spikes often occur
            right before goals because they reflect a wave of attacks.
          </p>
        </div>

        <div style={{ height: 12 }} />

        <div className="card" style={{ padding: 14, background: "rgba(255,255,255,.05)" }}>
          <div style={{ fontWeight: 950, fontSize: 16 }}>Dominance (Dom)</div>
          <p style={{ color: "var(--muted)", margin: "8px 0 0" }}>
            Dominance indicates whether one team is generating most of the pressure. Strong dominance paired with positive acceleration
            is generally more predictive than alternating pressure.
          </p>
        </div>

        <div style={{ height: 12 }} />

        <div className="card" style={{ padding: 14, background: "rgba(255,255,255,.05)" }}>
          <div style={{ fontWeight: 950, fontSize: 16 }}>Pace</div>
          <p style={{ color: "var(--muted)", margin: "8px 0 0" }}>
            Pace is activity per minute (shots and corners). In serverless environments, pace provides a stable estimate for short-window
            deltas when historical snapshots are not stored.
          </p>
        </div>

        <div style={{ height: 14 }} />
        <div className="footer">
          <Link className="btn" href="/">Back to dashboard</Link>
        </div>
      </div>
    </div>
  );
}
