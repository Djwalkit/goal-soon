"use client";

import { useEffect } from "react";
import { unlockAudio, playBeep } from "@/lib/notify";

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
    wLong: 10,
    wShort: 5,
    alertsEnabled: false,
    alertThreshold: 82,
    soundEnabled: true,
  };
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem("gs_settings_v2");
    if (!raw) return defaultSettings();
    const j = JSON.parse(raw);
    return { ...defaultSettings(), ...j };
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(s: Settings) {
  localStorage.setItem("gs_settings_v2", JSON.stringify(s));
}

export function SettingsDrawer({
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
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  async function requestNotifPermission() {
    if (!("Notification" in window)) {
      alert("Notifications are not supported in this browser.");
      return;
    }
    const p = await Notification.requestPermission();
    if (p !== "granted") {
      alert("Permission not granted. You can enable it in your browser settings.");
    }
  }

  async function testSound() {
    await unlockAudio();
    playBeep();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,.28)",
        zIndex: 80,
        display: "flex",
        justifyContent: "flex-end",
      }}
    >
      <div
        className="card"
        style={{
          width: "min(520px, 92vw)",
          height: "100%",
          borderRadius: 0,
          borderLeft: "1px solid var(--border)",
          background: "linear-gradient(180deg, rgba(255,255,255,.06), rgba(255,255,255,.03))",
          transform: "translateX(0)",
          transition: "transform 220ms var(--ease)",
          overflow: "auto",
        }}
      >
        <div
          style={{
            position: "sticky",
            top: 0,
            zIndex: 1,
            padding: 14,
            background: "rgba(8,20,13,.92)",
            borderBottom: "1px solid var(--border)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
          }}
        >
          <div style={{ fontWeight: 950, fontSize: 16 }}>Settings</div>
          <button className="btn" onClick={onClose}>Close</button>
        </div>

        <div style={{ padding: 14 }}>
          <div className="meta" style={{ marginTop: 0 }}>
            <div className="badges">
              <span className="badge">Saved locally</span>
              <span className="badge">Bet-style drawer</span>
            </div>
            <div className="small">Use Apply to refresh matches with new filters.</div>
          </div>

          <div style={{ height: 12 }} />

          <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 12 }}>
            <div className="card" style={{ padding: 12, background: "rgba(0,0,0,.14)" }}>
              <div style={{ fontWeight: 950, fontSize: 14 }}>Match filters</div>
              <div style={{ height: 10 }} />

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
                <div>
                  <div className="small" style={{ marginBottom: 6 }}>Score mode</div>
                  <select
                    value={settings.scoreMode}
                    onChange={(e) => setSettings({ ...settings, scoreMode: e.target.value as any })}
                    style={{ width: "100%" }}
                  >
                    <option value="DRAW">Draw matches</option>
                    <option value="ZERO_ZERO">0–0 only</option>
                  </select>
                </div>

                <div>
                  <div className="small" style={{ marginBottom: 6 }}>Max draw total goals</div>
                  <input
                    type="number"
                    value={settings.maxGoals}
                    min={0}
                    max={10}
                    onChange={(e) => setSettings({ ...settings, maxGoals: parseInt(e.target.value || "6", 10) })}
                    style={{ width: "100%" }}
                  />
                </div>

                <div>
                  <div className="small" style={{ marginBottom: 6 }}>Min minute</div>
                  <input
                    type="number"
                    value={settings.minMinute}
                    min={0}
                    max={90}
                    onChange={(e) => setSettings({ ...settings, minMinute: parseInt(e.target.value || "5", 10) })}
                    style={{ width: "100%" }}
                  />
                </div>

                <div>
                  <div className="small" style={{ marginBottom: 6 }}>Windows (long / short)</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <input
                      type="number"
                      value={settings.wLong}
                      min={5}
                      max={20}
                      onChange={(e) => setSettings({ ...settings, wLong: parseInt(e.target.value || "10", 10) })}
                    />
                    <input
                      type="number"
                      value={settings.wShort}
                      min={3}
                      max={15}
                      onChange={(e) => setSettings({ ...settings, wShort: parseInt(e.target.value || "5", 10) })}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="card" style={{ padding: 12, background: "rgba(0,0,0,.14)" }}>
              <div style={{ fontWeight: 950, fontSize: 14 }}>Notifications</div>
              <div className="small" style={{ marginTop: 6 }}>
                Alerts fire when a match crosses your threshold upward. Sound needs a one-time “unlock” on iOS/Safari.
              </div>

              <div style={{ height: 10 }} />
              <label style={{ display: "flex", gap: 10, alignItems: "center", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={settings.alertsEnabled}
                  onChange={(e) => setSettings({ ...settings, alertsEnabled: e.target.checked })}
                />
                <span style={{ fontWeight: 800 }}>Enable alerts</span>
              </label>

              <div style={{ height: 10 }} />
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
                <div>
                  <div className="small" style={{ marginBottom: 6 }}>Alert threshold (signal)</div>
                  <input
                    type="number"
                    value={settings.alertThreshold}
                    min={50}
                    max={99}
                    onChange={(e) => setSettings({ ...settings, alertThreshold: parseInt(e.target.value || "82", 10) })}
                    style={{ width: "100%" }}
                  />
                </div>

                <div>
                  <div className="small" style={{ marginBottom: 6 }}>Sound</div>
                  <select
                    value={settings.soundEnabled ? "on" : "off"}
                    onChange={(e) => setSettings({ ...settings, soundEnabled: e.target.value === "on" })}
                    style={{ width: "100%" }}
                  >
                    <option value="on">On</option>
                    <option value="off">Off</option>
                  </select>
                </div>
              </div>

              <div style={{ height: 10, display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button className="btn" onClick={requestNotifPermission}>Request permission</button>
                <button className="btn" onClick={testSound}>Test sound</button>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, flexWrap: "wrap" }}>
              <button
                className="btn"
                onClick={() => {
                  saveSettings(settings);
                  onApply();
                  onClose();
                }}
              >
                Apply
              </button>
            </div>

            <div className="footer">
              For true background push on iOS/Android when the app is closed, we can add Web Push (VAPID) later.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
