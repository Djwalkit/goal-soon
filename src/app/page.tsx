"use client";

import { useEffect, useRef, useState } from "react";
import { MatchCard } from "@/components/MatchCard";
import { SkeletonGrid } from "@/components/Skeleton";
import { MatchList } from "@/components/MatchList";
import { MatchDetails } from "@/components/MatchDetails";

// ✅ NEW settings component (solid overlay drawer)
import { SettingsDrawer as SettingsPanel, loadSettings, saveSettings, type Settings } from "@/components/SettingsDrawer";

import { pushHistory, getHistory, type HistoryPoint } from "@/lib/history";
import { playBeep, showNotification } from "@/lib/notify";

type RankedResponse = {
  items: any[];
  tab: string;
  query: string;
  config: any;
  meta: { ts: string; checked_live: number; stats_calls: number; returned: number };
  error?: string;
};

type Tab = "all" | "hot" | "spikes";
type ViewMode = "cards" | "list";

function useInterval(callback: () => void, delay: number) {
  const saved = useRef(callback);
  useEffect(() => {
    saved.current = callback;
  }, [callback]);
  useEffect(() => {
    const id = setInterval(() => saved.current(), delay);
    return () => clearInterval(id);
  }, [delay]);
}

export default function Home() {
  const [tab, setTab] = useState<Tab>("all");
  const [q, setQ] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("cards");

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState<RankedResponse | null>(null);
  const [error, setError] = useState<string>("");

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<Settings>(() => {
    if (typeof window === "undefined") {
      return {
        scoreMode: "DRAW",
        maxGoals: 6,
        minMinute: 5,
        wLong: 10,
        wShort: 5,
        alertsEnabled: false,
        alertThreshold: 82,
        soundEnabled: true,
      };
    }
    return loadSettings();
  });

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsTitle, setDetailsTitle] = useState("");
  const [detailsSubtitle, setDetailsSubtitle] = useState("");
  const [detailsHistory, setDetailsHistory] = useState<HistoryPoint[]>([]);
  const [detailsHomeTeamId, setDetailsHomeTeamId] = useState<number | null>(null);
  const [detailsAwayTeamId, setDetailsAwayTeamId] = useState<number | null>(null);
  const [detailsHomeName, setDetailsHomeName] = useState<string>("");
  const [detailsAwayName, setDetailsAwayName] = useState<string>("");

  const lastSignalsRef = useRef<Record<number, number>>({});

  async function fetchRanked(showSpinner: boolean) {
    setError("");
    if (showSpinner) setLoading(true);

    try {
      const url = new URL("/api/ranked", window.location.origin);
      url.searchParams.set("tab", tab);
      if (q.trim()) url.searchParams.set("q", q.trim());

      url.searchParams.set("scoreMode", settings.scoreMode);
      url.searchParams.set("maxDrawGoals", String(settings.maxGoals));
      url.searchParams.set("minMinute", String(settings.minMinute));
      url.searchParams.set("wLong", String(settings.wLong));
      url.searchParams.set("wShort", String(settings.wShort));

      const res = await fetch(url.toString(), { cache: "no-store" });
      const j = (await res.json()) as RankedResponse;
      if (!res.ok) throw new Error(j.error || "Request failed");
      setData(j);

      const nowIso = new Date().toISOString();
      for (const it of j.items ?? []) {
        const fx = Number(it.fixture_id);
        const p: HistoryPoint = {
          ts: nowIso,
          minute: Number(it.minute),
          gh: Number(it.goals_home),
          ga: Number(it.goals_away),
          signal: Number(it.signal),
          proba: Number(it.proba_next_10 ?? 0),
          p10: Number(it.window?.p10 ?? 0),
          p5: Number(it.window?.p5 ?? 0),
          accel: Number(it.window?.accel ?? 0),
          dom: Number(it.window?.dominance ?? 0),
        };
        pushHistory(fx, p);

        if (settings.alertsEnabled) {
          const prev = lastSignalsRef.current[fx] ?? -1;
          const curr = p.signal;

          if (prev < settings.alertThreshold && curr >= settings.alertThreshold) {
            const title = "Goal Soon Alert";
            const body = `${it.home} ${it.goals_home}–${it.goals_away} ${it.away} · ${
              it.league_name
            }${it.league_country ? " (" + it.league_country + ")" : ""} · ${it.minute}' · Signal ${curr}/100 · Prob ${Math.round(
              p.proba * 100
            )}%`;

            showNotification(title, body);
            if (settings.soundEnabled) playBeep();
          }

          lastSignalsRef.current[fx] = curr;
        }
      }
    } catch (e: any) {
      setError(e?.message ?? "Unknown error");
    } finally {
      if (showSpinner) setLoading(false);
    }
  }

  useEffect(() => {
    fetchRanked(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useInterval(() => {
    fetchRanked(false);
  }, 12000);

  useEffect(() => {
    fetchRanked(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const lastUpdated = data?.meta?.ts ? new Date(data.meta.ts).toLocaleTimeString() : "—";
  const items = data?.items ?? [];

  function openDetails(it: any) {
    const title = `${it.home} vs ${it.away}`;
    const subtitle = `${it.league_name}${it.league_country ? " · " + it.league_country : ""} · ${it.status_short} · ${it.minute}' · ${
      it.goals_home
    }–${it.goals_away}`;

    setDetailsTitle(title);
    setDetailsSubtitle(subtitle);
    setDetailsHistory(getHistory(Number(it.fixture_id)));
    setDetailsHomeTeamId(it.home_team_id ?? null);
    setDetailsAwayTeamId(it.away_team_id ?? null);
    setDetailsHomeName(it.home ?? "");
    setDetailsAwayName(it.away ?? "");
    setDetailsOpen(true);
  }

  return (
    <div className="container">
      <div className="card topbar">
        <div className="brand">
          <div className="logo" />
          <div>
            <h1 className="h1">Goal Soon</h1>
            <div className="sub">Live draw ranking · Team last-10 form · Alerts · Cards/List view</div>
          </div>
        </div>

        <div className="controls">
          <button
            className="btn"
            onClick={async () => {
              setBusy(true);
              await fetchRanked(true);
              setBusy(false);
            }}
            disabled={busy}
            aria-busy={busy}
          >
            {busy ? "Refreshing…" : "Refresh"}
          </button>

          <button className="btn" onClick={() => setSettingsOpen(true)}>
            Settings
          </button>

          <a className="btn" href="/guide" target="_blank" rel="noreferrer">
            User Guide
          </a>

          <span className="pill">Updated: {lastUpdated}</span>
        </div>
      </div>

      <div className="tabs">
        <button className={"tab " + (tab === "all" ? "tabActive" : "")} onClick={() => setTab("all")}>
          All
        </button>
        <button className={"tab " + (tab === "hot" ? "tabActive" : "")} onClick={() => setTab("hot")}>
          Hot
        </button>
        <button className={"tab " + (tab === "spikes" ? "tabActive" : "")} onClick={() => setTab("spikes")}>
          Spikes
        </button>
      </div>

      <div className="row2">
        <div className="search">
          <span className="small">Search</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="team or league (e.g., Arsenal, Champions League)" />
        </div>

        <span className="pill">Mode: {settings.scoreMode === "ZERO_ZERO" ? "0–0 only" : `Draws ≤ ${settings.maxGoals} goals`}</span>

        <span className="pill">
          View:&nbsp;
          <button className="btn" style={{ padding: "8px 10px" }} onClick={() => setViewMode(viewMode === "cards" ? "list" : "cards")}>
            {viewMode === "cards" ? "List" : "Cards"}
          </button>
        </span>
      </div>

      {error ? <div className="err" style={{ marginTop: 10 }}>{error}</div> : null}

      {loading ? (
        <SkeletonGrid />
      ) : viewMode === "list" ? (
        <div style={{ marginTop: 12 }}>
          <MatchList items={items} onSelect={openDetails} />
          <div className="footer" style={{ marginTop: 10 }}>
            Click any row to open match details and see live snapshots + team last-10 matches.
          </div>
        </div>
      ) : (
        <div className="grid" aria-live="polite">
          {items.length === 0 ? (
            <div className="footer">No matches found for this view right now.</div>
          ) : (
            items.map((it) => <MatchCard key={it.fixture_id} it={it} onSelect={openDetails} />)
          )}
        </div>
      )}

      <div className="footer">
        <div>Alerts: enable in Settings. Use “Test sound” once (important for iOS/Safari) to allow audio beeps.</div>
        <div style={{ marginTop: 6 }}>
          Deploy: import to Vercel, add <b>API_FOOTBALL_KEY</b>, deploy.
        </div>
      </div>

      {/* ✅ NEW solid overlay settings drawer */}
      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        setSettings={(s) => {
          setSettings(s);
          saveSettings(s);
        }}
        onApply={() => fetchRanked(true)}
      />

      <MatchDetails
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title={detailsTitle}
        subtitle={detailsSubtitle}
        history={detailsHistory}
        homeTeamId={detailsHomeTeamId}
        awayTeamId={detailsAwayTeamId}
        homeName={detailsHomeName}
        awayName={detailsAwayName}
      />
    </div>
  );
}