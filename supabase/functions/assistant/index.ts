import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { PROMPT } from "./prompt.ts";

const APP_ORIGIN = "https://georgioaboudiwan.github.io";
const secretKeys = (() => { try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); } catch { return {}; } })();
const serviceKey = secretKeys.default || Object.values(secretKeys)[0] || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const sb = createClient(Deno.env.get("SUPABASE_URL")!, String(serviceKey || ""), { auth: { persistSession: false, autoRefreshToken: false } });
const GROQ_KEY = (Deno.env.get("GROQ_API_KEY") || "").trim();
const MODELS = [Deno.env.get("GROQ_MODEL") || "openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"];
const DAILY = 30;
const REOPEN = "Close and reopen the app to get the latest version, then ask me again.";
const cors = { "Access-Control-Allow-Origin": APP_ORIGIN, "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
const thinking = (model: string) => model.startsWith("openai/gpt-oss") ? { reasoning_effort: "medium", include_reasoning: false } : model.startsWith("qwen/") ? { reasoning_effort: "low", reasoning_format: "hidden" } : {};

const system = (context: string) => `${PROMPT}

Today is ${new Date().toISOString().slice(0, 10)}.
USER SUMMARY (their own data, may be partial):
${context}`;

const TYPES = new Set(["expense", "income", "gave", "got", "transfer", "bill", "goal"]);
const OLD_TYPES = new Set(["expense", "income", "gave", "got"]);
const str = (v: unknown, n: number) => typeof v === "string" ? v.trim().slice(0, n) : "";
function toAction(raw: string) {
  try {
    const o = JSON.parse(raw);
    let amount = Number(o.amount) || 0;
    if (!TYPES.has(o.type) || amount < 0 || amount > 1e12 || (o.type !== "bill" && !(amount > 0))) return null;
    const currency = /^[A-Z]{3}$/.test(String(o.currency || "")) ? String(o.currency) : "";
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(o.date || "")) ? String(o.date) : "";
    const amount2 = o.type === "expense" ? Number(o.amount2) || 0 : 0, currency2 = /^[A-Z]{3}$/.test(String(o.currency2 || "")) ? String(o.currency2) : "";
    if (amount2 < 0 || amount2 > 1e12 || (amount2 > 0 && !currency2)) return null;
    if (currency2 === currency) amount += amount2;
    const second = amount2 > 0 && currency2 !== currency ? { amount2, currency2, account2: str(o.account2, 60) } : {};
    return { type: o.type, amount, currency, category: str(o.category, 60), account: str(o.account, 60), to: str(o.to, 60), person: str(o.person, 60), bill: str(o.bill, 60), goal: str(o.goal, 60), note: str(o.note, 80), date, ...second };
  } catch { return null; }
}
function parseReply(reply: string, two: boolean) {
  const actions: Record<string, unknown>[] = [];
  let follow: string[] = [], old = false;
  const rest = reply.replace(/```(?:json)?/g, "").replace(/ADD\s*(\{[^{}]*\})/g, (_, j) => { const a = toAction(j); if (a && "amount2" in a && !two) old = true; else if (a && actions.length < 8) actions.push(a); return ""; });
  const cut = rest.search(/\**NEXT\**\s*:|^[ \t]*\**next\**\s*:/m);
  if (cut >= 0) follow = rest.slice(cut).replace(/^\s*\**next\**\s*:\**/i, "").split(/[|\n]/).map(q => q.trim().replace(/^(?:[-•*]|\d+[.)])\s+/, "").replace(/^["'\u201c]|["'\u201d]$/g, "").trim()).filter(q => q && q.length <= 120).slice(0, 3);
  const text = (cut >= 0 ? rest.slice(0, cut) : rest).replace(/\n{3,}/g, "\n\n").trim();
  if (old) return { actions: [], text: REOPEN, follow: [] };
  return { actions, text, follow: actions.length ? [] : follow };
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  if (!serviceKey) return json({ error: "unavailable" }, 500);
  if (!GROQ_KEY) return json({ error: "not_configured" }, 503);
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "auth" }, 401);
  const { data: who } = await sb.auth.getUser(token);
  if (!who?.user) return json({ error: "auth" }, 401);
  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { return json({ error: "json" }, 400); }
  const context = typeof body.context === "string" ? body.context.slice(0, 24000) : "";
  const stream = body.stream === true, two = body.two === true;
  const raw = Array.isArray(body.messages) ? body.messages.slice(-8) : [];
  const messages = raw.map(m => {
    const r = (m as Record<string, unknown>)?.role, c = (m as Record<string, unknown>)?.content;
    return { role: r === "assistant" ? "assistant" : "user", content: typeof c === "string" ? c.slice(0, 1200) : "" };
  }).filter(m => m.content.trim());
  if (!messages.length || messages[messages.length - 1].role !== "user") return json({ error: "empty" }, 400);
  const { data: left, error: lerr } = await sb.rpc("assistant_take", { p_user: who.user.id, p_limit: DAILY });
  if (lerr) return json({ error: "unavailable" }, 500);
  if (left < 0) return json({ error: "limit" }, 429);
  const models = [...new Set(MODELS)];
  const tries = [...models.map(model => ({ model, size: 24000 })), { model: models[0], size: 8000 }];
  let limited = false, tooBig = false;
  for (const { model, size } of tries) {
    if (size === 8000 && !tooBig) break;
    try {
      const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "Authorization": `Bearer ${GROQ_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model, temperature: 0.3, max_completion_tokens: 2000, stream, messages: [{ role: "system", content: system(context.slice(0, size)) }, ...messages], ...thinking(model) }),
        signal: AbortSignal.timeout(stream ? 60000 : 25000),
      });
      if (r.ok && stream && r.body) {
        const enc = new TextEncoder(), rd = r.body.getReader(), dec = new TextDecoder();
        const out = new ReadableStream({
          async start(ctl) {
            const send = (o: unknown) => ctl.enqueue(enc.encode(`data: ${JSON.stringify(o)}\n\n`));
            let full = "", buf = "";
            try {
              for (;;) {
                const { value, done } = await rd.read();
                if (done) break;
                buf += dec.decode(value, { stream: true });
                let i;
                while ((i = buf.indexOf("\n")) >= 0) {
                  const line = buf.slice(0, i).trim();
                  buf = buf.slice(i + 1);
                  if (!line.startsWith("data:")) continue;
                  const data = line.slice(5).trim();
                  if (data === "[DONE]") continue;
                  try { const t = JSON.parse(data)?.choices?.[0]?.delta?.content; if (typeof t === "string" && t && full.length < 6000) { full += t; send({ t }); } } catch { }
                }
              }
            } catch (e) {
              console.error(`groq ${model} stream ${e instanceof Error ? e.name : "error"}`);
            }
            if (!full.trim()) { console.error(`groq ${model} empty`); send({ error: "upstream" }); ctl.close(); return; }
            const p = parseReply(full, two);
            send({ done: 1, text: p.text, actions: p.actions, follow: p.follow, left });
            ctl.close();
          }
        });
        return new Response(out, { headers: { ...cors, "Content-Type": "text/event-stream", "Cache-Control": "no-store" } });
      }
      if (r.ok) {
        const d = await r.json();
        const p = parseReply(String(d?.choices?.[0]?.message?.content || "").trim().slice(0, 4000), two);
        const old = p.actions.find(a => OLD_TYPES.has(String(a.type)));
        if (old) return json({ reply: "", action: old, left });
        if (p.text) return json({ reply: p.text, follow: p.follow, left });
        if (p.actions.length) return json({ reply: REOPEN, left });
        console.error(`groq ${model} empty`);
        continue;
      }
      let code = "";
      try { const e = await r.json(); code = String(e?.error?.code || e?.error?.type || "").slice(0, 60); } catch { }
      console.error(`groq ${model} ${r.status} ${code}`);
      if (r.status === 401 || r.status === 403) return json({ error: "upstream_auth" }, 502);
      if (r.status === 413) tooBig = true;
      if (r.status === 429) limited = true;
    } catch (e) {
      console.error(`groq ${model} ${e instanceof Error ? e.name : "error"}`);
    }
  }
  return limited ? json({ error: "busy" }, 503) : json({ error: "upstream" }, 502);
});
