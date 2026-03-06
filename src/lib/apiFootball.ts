export const API_BASE = "https://v3.football.api-sports.io";

function mustGetKey() {
  const key = process.env.API_FOOTBALL_KEY;
  if (!key) {
    throw new Error("Missing API_FOOTBALL_KEY. Add it to .env.local");
  }
  return key;
}

export async function apiGet(path: string, params: Record<string, string> = {}) {
  const key = mustGetKey();

  const url = new URL(API_BASE + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  const res = await fetch(url.toString(), {
    headers: {
      "x-apisports-key": key,
    },
    // Important for Vercel/serverless
    cache: "no-store",
  });

  const text = await res.text();
  let json: any = null;
  try {
    json = JSON.parse(text);
  } catch {
    // ignore
  }

  if (!res.ok) {
    const apiErr =
      json?.errors?.token ||
      json?.message ||
      json?.errors ||
      text?.slice(0, 180);
    throw new Error(`API-Football error ${res.status}: ${apiErr}`);
  }

  return json;
}