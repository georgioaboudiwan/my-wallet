import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const APP_ORIGIN = "https://georgioaboudiwan.github.io";
const secretKeys = (() => { try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); } catch { return {}; } })();
const serviceKey = secretKeys.default || Object.values(secretKeys)[0] || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const PLACES_KEY = Deno.env.get("GOOGLE_PLACES_KEY") || "";
const MAPS_KEY = Deno.env.get("GOOGLE_MAPS_KEY") || "";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, String(serviceKey || ""), { auth: { persistSession: false, autoRefreshToken: false } });
const cors = { "Access-Control-Allow-Origin": APP_ORIGIN, "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
const API = "https://places.googleapis.com/v1/places";
const GID_RE = /^[A-Za-z0-9_-]{10,300}$/;
const SESSION_RE = /^[A-Za-z0-9_-]{8,36}$/;
const KEEP = 28 * 24 * 60 * 60 * 1000;
type Spot = { lat: number; lng: number };

const spot = (v: unknown): Spot | null => {
  const p = v as Spot | null;
  return p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180 ? { lat: p.lat, lng: p.lng } : null;
};
const take = async (user: string, kind: "map" | "search" | "place") => {
  const { data, error } = await sb.rpc("google_take", { p_user: user, p_kind: kind });
  return !error && data === true;
};
const allowed = async (user: string) => {
  if (!PLACES_KEY || !MAPS_KEY) return false;
  const { data } = await sb.from("google_setup").select("audience").eq("id", 1).maybeSingle();
  if (data?.audience === "all") return true;
  if (data?.audience !== "admin") return false;
  const { data: admin } = await sb.from("admins").select("user_id").eq("user_id", user).maybeSingle();
  return !!admin;
};

async function search(body: Record<string, unknown>, session: string | null) {
  const near = spot(body.at);
  const point = near ? { latitude: Math.round(near.lat * 1e3) / 1e3, longitude: Math.round(near.lng * 1e3) / 1e3 } : null;
  const r = await fetch(`${API}:autocomplete`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": PLACES_KEY, "X-Goog-FieldMask": "suggestions.placePrediction.placeId,suggestions.placePrediction.structuredFormat,suggestions.placePrediction.distanceMeters" },
    body: JSON.stringify({
      input: String(body.q).trim().slice(0, 80),
      languageCode: ["en", "fr", "ar"].includes(String(body.lang)) ? body.lang : "en",
      ...(session ? { sessionToken: session } : null),
      ...(point ? { origin: point, locationBias: { circle: { center: point, radius: 30000 } } } : null)
    }),
    signal: AbortSignal.timeout(8000)
  });
  if (!r.ok) { console.error("search", r.status); return null; }
  const d = await r.json();
  return (Array.isArray(d?.suggestions) ? d.suggestions : []).map((s: any) => s?.placePrediction).filter((p: any) => p && GID_RE.test(String(p.placeId)) && p.structuredFormat?.mainText?.text)
    .map((p: any) => ({ gid: p.placeId, title: String(p.structuredFormat.mainText.text), area: String(p.structuredFormat.secondaryText?.text || ""), far: Number.isFinite(p.distanceMeters) ? p.distanceMeters : null }));
}

async function locate(gid: string, session: string | null): Promise<Spot | null> {
  const url = new URL(`${API}/${gid}`);
  if (session) url.searchParams.set("sessionToken", session);
  const r = await fetch(url, { headers: { "X-Goog-Api-Key": PLACES_KEY, "X-Goog-FieldMask": "location" }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) { console.error("place", r.status); return null; }
  const d = await r.json();
  return spot({ lat: d?.location?.latitude, lng: d?.location?.longitude });
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  if (!serviceKey) return json({ error: "unavailable" }, 500);
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "auth" }, 401);
  const { data: who } = await sb.auth.getUser(token);
  if (!who?.user) return json({ error: "auth" }, 401);
  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { return json({ error: "json" }, 400); }
  if (!body || typeof body !== "object") return json({ error: "json" }, 400);
  const user = who.user.id;
  const on = await allowed(user);
  if (body.action === "status") return json({ on });
  if (!on) return json({ on: false, limited: true, places: [], spots: {} });
  const session = SESSION_RE.test(String(body.session)) ? String(body.session) : null;
  try {
    if (body.action === "start") return await take(user, "map") ? json({ on: true, key: MAPS_KEY }) : json({ on: false });
    if (body.action === "search") {
      if (typeof body.q !== "string" || body.q.trim().length < 3) return json({ places: [] });
      if (!await take(user, "search")) return json({ limited: true, places: [] });
      const places = await search(body, session);
      return places ? json({ places }) : json({ limited: true, places: [] });
    }
    if (body.action === "spots") {
      const ids = [...new Set((Array.isArray(body.ids) ? body.ids : []).map(String).filter(id => GID_RE.test(id)))].slice(0, 20);
      const out: Record<string, Spot> = {};
      if (!ids.length) return json({ spots: out });
      const { data: kept } = await sb.from("place_spots").select("gid, lat, lng").in("gid", ids).gt("at", new Date(Date.now() - KEEP).toISOString());
      for (const p of kept || []) out[p.gid] = { lat: p.lat, lng: p.lng };
      let limited = false;
      for (const gid of ids) {
        if (out[gid]) continue;
        if (!await take(user, "place")) { limited = true; break; }
        const p = await locate(gid, ids.length === 1 ? session : null).catch(() => null);
        if (!p) continue;
        out[gid] = p;
        await sb.from("place_spots").upsert({ gid, ...p, at: new Date().toISOString() });
      }
      return json({ spots: out, limited });
    }
  } catch (e) { console.error(String((e as Error)?.name || "error")); return json({ error: "unavailable" }, 502); }
  return json({ error: "action" }, 400);
});
