import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import nodemailer from "npm:nodemailer@6.9.16";
import { parseReport, renderReport } from "./report.ts";
import { parseRelease, renderRelease } from "./release.ts";
import { APP_URL, clean, inviteMail } from "./mail.ts";

const APP_ORIGIN = "https://georgioaboudiwan.github.io";
const secretKeys = (() => { try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); } catch { return {}; } })();
const serviceKey = secretKeys.default || Object.values(secretKeys)[0] || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const sb = createClient(Deno.env.get("SUPABASE_URL")!, String(serviceKey || ""), { auth: { persistSession: false, autoRefreshToken: false } });
const GMAIL_USER = Deno.env.get("GMAIL_USER") || "";
const GMAIL_PASS = (Deno.env.get("GMAIL_APP_PASSWORD") || "").replace(/\s+/g, "");

const cors = {
  "Access-Control-Allow-Origin": APP_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const mailer = GMAIL_USER && GMAIL_PASS ? nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: GMAIL_USER, pass: GMAIL_PASS } }) : null;

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const cron = req.headers.get("x-cron-secret");
  if (cron) {
    const { data: k } = await sb.from("push_keys").select("cron_secret").eq("id", 1).single();
    if (!k || k.cron_secret !== cron) return json({ error: "unauthorized" }, 401);
    if (!mailer) return json({ emailed: false, reason: "setup" });
    let test: Record<string, unknown> = {};
    try { test = await req.json(); } catch { test = {}; }
    const previews = Array.isArray(test.previews) ? (test.previews as Record<string, unknown>[]).slice(0, 10) : [];
    const names = Array.isArray(test.templates) ? (test.templates as unknown[]).map(String).filter(n => /^[a-z_]{3,30}$/.test(n)).slice(0, 10) : [];
    const sample = (t: string) => t.replace(/\{\{ \.ConfirmationURL \}\}/g, APP_URL).replace(/\{\{ \.Email \}\}/g, GMAIL_USER).replace(/\{\{ \.NewEmail \}\}/g, "new.address@example.com").replace(/\{\{ \.Token \}\}/g, "482913");
    for (const n of names) {
      const base = `${APP_URL}supabase/email-templates/${n}`;
      const [h, sub] = await Promise.all([fetch(`${base}.html`).then(r => r.ok ? r.text() : ""), fetch(`${base}.subject.txt`).then(r => r.ok ? r.text() : n)]);
      if (h) previews.push({ subject: `[Preview] ${sub.trim()}`, html: sample(h) });
    }
    if (test.report === true) {
      const sample = parseReport({ month: "2026-10", cur: "USD", spent: 1847, income: 2400, plan: 2200, prevSpent: 1690, count: 64, name: "Georgio", cats: [{ name: "Groceries", amount: 520, budget: 450, color: "#2e9e6b" }, { name: "Eating out & coffee", amount: 310, budget: 300, color: "#b5508f" }, { name: "Generator & electricity", amount: 240, budget: 260, color: "#d9a13b" }, { name: "Transport & fuel", amount: 210, budget: 250, color: "#3b7dd8" }, { name: "Gifts & family", amount: 150, budget: 0, color: "#b5793a" }], big: { name: "Groceries", note: "Monthly shopping", amount: 186, date: "2026-10-03" } })!;
      const out = renderReport(sample, APP_URL);
      previews.push({ subject: `[Preview] ${out.subject}`, html: out.html });
    }
    if (test.invites === true) for (const has of [true, false]) previews.push({ subject: `[Preview] Georgio invited you to BudgetSplit (${has ? "has the app" : "new user"})`, html: inviteMail("Georgio", GMAIL_USER, "roudy@example.com", has) });
    if (test.release === true) {
      const out = renderRelease({ version: "3.138.0", notes: [{ v: "3.138.0", items: [{ title: "A new app icon", text: "One ring in two parts, like your budget and what you split." }] }] }, APP_URL);
      previews.push({ subject: `[Preview] ${out.subject}`, html: out.html });
    }
    try {
      if (!previews.length) await mailer.sendMail({ from: { name: "BudgetSplit", address: GMAIL_USER }, to: GMAIL_USER, subject: "BudgetSplit email test", text: "Invites from BudgetSplit will be sent from this address." });
      for (const p of previews) await mailer.sendMail({ from: { name: "BudgetSplit", address: GMAIL_USER }, to: GMAIL_USER, subject: clean(p.subject, 120), html: String(p.html ?? "").slice(0, 60000) });
      return json({ emailed: true, count: previews.length || 1 });
    } catch (e) { return json({ emailed: false, reason: "send", detail: String((e as Error)?.message || e).slice(0, 200) }); }
  }
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "unauthorized" }, 401);
  const { data: who } = await sb.auth.getUser(token);
  if (!who?.user) return json({ error: "unauthorized" }, 401);
  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { body = {}; }
  if (body.action === "release") {
    const { data: admin } = await sb.from("admins").select("user_id").eq("user_id", who.user.id).maybeSingle();
    if (!admin) return json({ error: "Not allowed." }, 403);
    const rel = parseRelease(body);
    const email = who.user.email;
    if (!rel || !email) return json({ error: "Bad request." }, 400);
    if (!mailer) return json({ emailed: false, reason: "setup" });
    const { error: logErr } = await sb.from("release_log").insert({ version: rel.version });
    if (logErr) return json({ emailed: false, already: logErr.code === "23505" });
    const out = renderRelease(rel, APP_URL);
    try {
      await mailer.sendMail({ from: { name: "BudgetSplit", address: GMAIL_USER }, to: email, subject: out.subject, text: out.text, html: out.html });
    } catch (e) {
      await sb.from("release_log").delete().eq("version", rel.version);
      console.error("release mail failed", String((e as Error)?.message || e).slice(0, 200));
      return json({ emailed: false, reason: "send" });
    }
    return json({ emailed: true });
  }
  if (body.action === "report") {
    const email = who.user.email;
    const rep = parseReport(body);
    if (!rep || !email) return json({ error: "Bad request." }, 400);
    if (!mailer) return json({ emailed: false, reason: "setup" });
    const { error: logErr } = await sb.from("report_log").insert({ user_id: who.user.id, month: rep.month });
    if (logErr) return json({ emailed: false, already: logErr.code === "23505" });
    const out = renderReport(rep, APP_URL);
    try {
      await mailer.sendMail({ from: { name: "BudgetSplit", address: GMAIL_USER }, to: email, subject: out.subject, text: out.text, html: out.html });
    } catch (e) {
      await sb.from("report_log").delete().eq("user_id", who.user.id).eq("month", rep.month);
      console.error("report mail failed", String((e as Error)?.message || e).slice(0, 200));
      return json({ emailed: false, reason: "send" });
    }
    return json({ emailed: true });
  }
  const gid = String(body.group_id ?? "");
  const email = String(body.email ?? "").trim().toLowerCase();
  if (!/^[0-9a-f-]{36}$/i.test(gid) || email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "Bad request." }, 400);
  const { data: me } = await sb.from("group_members").select("joined").eq("group_id", gid).eq("user_id", who.user.id).maybeSingle();
  if (!me?.joined) return json({ error: "Not allowed." }, 403);
  const { data: inv } = await sb.from("group_email_invites").select("id, emailed_at, created_at").eq("group_id", gid).eq("email", email).eq("invited_by", who.user.id).maybeSingle();
  if (!inv || inv.emailed_at || Date.now() - new Date(inv.created_at).getTime() > 15 * 60000) return json({ emailed: false, reason: "no-invite" });
  if (!mailer) return json({ emailed: false, reason: "setup" });
  const name = clean(body.name, 40) || clean(who.user.email?.split("@")[0], 40) || "Someone";
  const from = clean(who.user.email, 254);
  const existing = body.existing === true;
  const steps = existing
    ? "Open BudgetSplit and go to Shared. You'll see the invite there. Tap Accept to join."
    : `Create your free account with this email address (${email}) and you'll see the invite in Shared.`;
  const text = `Hi,\n\n${name}${from ? ` (${from})` : ""} invited you to share expenses and loans with them on BudgetSplit.\n\n${steps}\n\n${APP_URL}\n\nEverything in the group is encrypted. Only the people in it can read the amounts and notes.\n\nIf you don't know ${name}, you can ignore this email.`;
  const html = inviteMail(name, from, email, existing);
  try {
    await mailer.sendMail({ from: { name: "BudgetSplit", address: GMAIL_USER }, to: email, replyTo: from || undefined, subject: `${name} invited you to BudgetSplit`, text, html });
  } catch (e) {
    console.error("mail failed", String((e as Error)?.message || e).slice(0, 200));
    return json({ emailed: false, reason: "send" });
  }
  await sb.from("group_email_invites").update({ emailed_at: new Date().toISOString() }).eq("id", inv.id);
  return json({ emailed: true });
});
