"use client";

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

type Store = Record<string, HistoryPoint[]>;

function loadStore(): Store {
  try {
    const raw = localStorage.getItem("gs_history_v1");
    if (!raw) return {};
    return JSON.parse(raw) as Store;
  } catch {
    return {};
  }
}

function saveStore(s: Store) {
  localStorage.setItem("gs_history_v1", JSON.stringify(s));
}

export function pushHistory(fixtureId: number, point: HistoryPoint) {
  const store = loadStore();
  const key = String(fixtureId);
  const arr = store[key] ?? [];
  arr.push(point);
  store[key] = arr.slice(-10);
  saveStore(store);
}

export function getHistory(fixtureId: number): HistoryPoint[] {
  const store = loadStore();
  return store[String(fixtureId)] ?? [];
}
