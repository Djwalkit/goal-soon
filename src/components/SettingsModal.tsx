"use client";

import { useEffect, useMemo } from "react";

export type Settings = {
  scoreMode: "DRAW" | "ZERO_ZERO";
  maxGoals: number;
  minMinute: number;
  wLong: number;
  wShort: number;

  alertsEnabled: boolean;
  alertThreshold: number;
  soundEnabled: boolean;
};

export function defaultSettings(): Settings {
  return {
    scoreMode: "DRAW",
    maxGoals: 6,
    minMinute: 5,
    wLong: 15,
    wShort: 5,
    alertsEnabled: false,
    alertThreshold: 82,
    soundEnabled: true,
  };
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem("gs_settings_v1");
    if (!raw) return defaultSettings();
    const j = JSON.parse(raw);
    return { ...defaultSettings(), ...j };
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(s: Settings) {
  localStorage.setItem("gs_settings_v1", JSON.stringify(s));
}

function clampInt(v: any, min: number, max: number, fallback: number) {
  const n = parseInt(String(v ?? ""), 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

// Reliable sound on Chrome/Safari/iOS: WebAudio tone
function playTestTone() {
  try {
    const AudioCtx = (window.AudioContext || (window as any).webkitAudioContext) as any;
    const ctx = new AudioCtx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();

    o.type = "sine";
    o.frequency.value = 880;
    g.gain.value = 0.0001;

    o.connect(g);
    g.connect(ctx.destination);

    const now = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.2, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    o.start(now);
    o.stop(now + 0.2);

    o.onended = () => {
      try {
        ctx.close();
      } catch {}
    };
  } catch {
    // ignore
  }
}

export function SettingsPanel({
  open,
  onClose,
  settings,
  setSettings,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  settings: Settings;
  setSettings: (s: Settings) => void;
  onApply: () => void;
}) {
  // ESC closes
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const notifSupported = useMemo(() => typeof window !== "undefined" && "Notification" in window, []);

  if (!open) return null;

  async function requestNotifPermission() {
    if (!("Notification" in window)) {
      alert("Notifications are not supported in this browser.");
      return;
    }
    const p = await Notification.requestPermission();
    if (p !== "granted") {
      alert("Permission not granted. Enable notifications in your browser settings.");
    }
  }

  return (
    // ✅ Overlay (blocks page, dims and blurs background)
    <div
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => {
        // click outside closes
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        background: "rgba(0,0,0,0.55)",
        backdropFilter: "blur(6px)",
        display: "flex",
        justifyContent: "flex-end",
        alignItems: "stretch",
      }}
    >
      {/* ✅ Solid right drawer */}
      <div
        className="card"
        style={{
          width: 460,
          maxWidth: "100%",
          height: "100%",
          overflowY: "auto",

          background: "#0f2a1e",
          borderLeft: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "-20px 0 40px rgba(0,0,0,0.45)",

          padding: 18,
          borderRadius: 0,
        }}
      >
        {/* Header */}
        <div
          style={{
            position: "sticky",
            top: 0,
            zIndex: 2,
            background: "#0f2a1e",
            paddingBottom: 12,
            borderBottom: "1px solid rgba(255,255,255,0.08)",
            marginBottom: 14,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <div>
              <div style={{ fontWeight: 950, fontSize: 16 }}>Settings</div>
              <div className="small" style={{ marginTop: 4 }}>
                Saved locally · Apply to refresh matches with new filters
              </div>
            </div>

            <button className="btn" onClick={onClose}>
              Close
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="card" style={{ padding: 14, background: "rgba(0,0,0,0.14)" }}>
          <div style={{ fontWeight: 950, marginBottom: 10 }}>Match filters</div>

          <div style={{ display: "grid", gap: 10 }}>
            <div>
              <div className="small" style={{ marginBottom: 6 }}>
                Score mode
              </div>
              <select
                value={settings.scoreMode}
                onChange={(e) => {
                  const next = { ...settings, scoreMode: e.target.value as any };
                  setSettings(next);
                  saveSettings(next);
                }}
                style={{ width: "100%" }}
              >
                <option value="DRAW">Draw matches</option>
                <option value="ZERO_ZERO">0–0 only</option>
              </select>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div>
                <div className="small" style={{ marginBottom: 6 }}>
                  Max draw total goals
                </div>
                <input
                  type="number"
                  value={settings.maxGoals}
                  min={0}
                  max={10}
                  onChange={(e) => {
                    const next = { ...settings, maxGoals: clampInt(e.target.value, 0, 10, 6) };
                    setSettings(next);
                    saveSettings(next);
                  }}
                  style={{ width: "100%" }}
                />
              </div>

              <div>
                <div className="small" style={{ marginBottom: 6 }}>
                  Min minute
                </div>
                <input
                  type="number"
                  value={settings.minMinute}
                  min={0}
                  max={90}
                  onChange={(e) => {
                    const next = { ...settings, minMinute: clampInt(e.target.value, 0, 90, 5) };
                    setSettings(next);
                    saveSettings(next);
                  }}
                  style={{ width: "100%" }}
                />
              </div>
            </div>

            <div>
              <div className="small" style={{ marginBottom: 6 }}>
                Windows (long / short)
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <input
                  type="number"
                  value={settings.wLong}
                  min={5}
                  max={25}
                  onChange={(e) => {
                    const next = { ...settings, wLong: clampInt(e.target.value, 5, 25, 15) };
                    setSettings(next);
                    saveSettings(next);
                  }}
                />
                <input
                  type="number"
                  value={settings.wShort}
                  min={3}
                  max={15}
                  onChange={(e) => {
                    const next = { ...settings, wShort: clampInt(e.target.value, 3, 15, 5) };
                    setSettings(next);
                    saveSettings(next);
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        <div style={{ height: 14 }} />

        {/* Notifications */}
        <div className="card" style={{ padding: 14, background: "rgba(0,0,0,0.14)" }}>
          <div style={{ fontWeight: 950, marginBottom: 10 }}>Notifications</div>
          <div className="small" style={{ marginBottom: 10 }}>
            Alerts fire when a match crosses your threshold upward. On iOS/Safari, tap “Test sound” once to unlock audio.
          </div>

          <label style={{ display: "flex", gap: 10, alignItems: "center", cursor: "pointer", marginBottom: 10 }}>
            <input
              type="checkbox"
              checked={settings.alertsEnabled}
              onChange={(e) => {
                const next = { ...settings, alertsEnabled: e.target.checked };
                setSettings(next);
                saveSettings(next);
              }}
            />
            <span style={{ fontWeight: 900 }}>Enable alerts</span>
          </label>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <div className="small" style={{ marginBottom: 6 }}>
                Alert threshold (signal)
              </div>
              <input
                type="number"
                value={settings.alertThreshold}
                min={50}
                max={99}
                onChange={(e) => {
                  const next = { ...settings, alertThreshold: clampInt(e.target.value, 50, 99, 82) };
                  setSettings(next);
                  saveSettings(next);
                }}
                style={{ width: "100%" }}
              />
            </div>

            <div>
              <div className="small" style={{ marginBottom: 6 }}>
                Sound
              </div>
              <select
                value={settings.soundEnabled ? "on" : "off"}
                onChange={(e) => {
                  const next = { ...settings, soundEnabled: e.target.value === "on" };
                  setSettings(next);
                  saveSettings(next);
                }}
                style={{ width: "100%" }}
              >
                <option value="on">On</option>
                <option value="off">Off</option>
              </select>
            </div>
          </div>

          <div style={{ height: 12 }} />

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="btn" onClick={requestNotifPermission} disabled={!notifSupported}>
              Request permission
            </button>
            <button className="btn" onClick={playTestTone}>
              Test sound
            </button>
          </div>
        </div>

        {/* Footer buttons */}
        <div
          style={{
            position: "sticky",
            bottom: 0,
            marginTop: 16,
            paddingTop: 12,
            background: "#0f2a1e",
            borderTop: "1px solid rgba(255,255,255,0.08)",
            display: "flex",
            justifyContent: "flex-end",
            gap: 10,
          }}
        >
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn"
            onClick={() => {
              // persist
              saveSettings(settings);
              // apply refresh
              onApply();
              // close
              onClose();
            }}
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
}