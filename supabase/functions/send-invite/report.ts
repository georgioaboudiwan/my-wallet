import { card, clean, esc, heading, mail, small } from "./mail.ts";

const num = (v: unknown) => { const n = Number(v); return Number.isFinite(n) && Math.abs(n) < 1e13 ? Math.round(n) : 0; };

export type Report = {
  month: string; cur: string; spent: number; income: number; plan: number; prevSpent: number; count: number; name: string;
  cats: { name: string; amount: number; budget: number; color: string }[];
  big: { name: string; note: string; amount: number; date: string } | null;
};

export function parseReport(body: Record<string, unknown>): Report | null {
  const month = String(body.month ?? "");
  const cur = String(body.cur ?? "");
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || !/^[A-Z]{3}$/.test(cur)) return null;
  const cats = Array.isArray(body.cats) ? (body.cats as Record<string, unknown>[]).slice(0, 5).map(c => ({
    name: clean(c?.name, 40) || "Uncategorized", amount: Math.max(0, num(c?.amount)), budget: Math.max(0, num(c?.budget)),
    color: /^#[0-9a-f]{6}$/i.test(String(c?.color)) ? String(c.color) : "#5b7083"
  })) : [];
  const b = body.big as Record<string, unknown> | null;
  const big = b && typeof b === "object" ? { name: clean(b.name, 40) || "Expense", note: clean(b.note, 60), amount: Math.max(0, num(b.amount)), date: /^\d{4}-\d{2}-\d{2}$/.test(String(b.date)) ? String(b.date) : "" } : null;
  return { month, cur, spent: Math.max(0, num(body.spent)), income: Math.max(0, num(body.income)), plan: Math.max(0, num(body.plan)), prevSpent: Math.max(0, num(body.prevSpent)), count: Math.max(0, Math.min(100000, num(body.count))), name: clean(body.name, 40), cats, big };
}

export function renderReport(r: Report, appUrl: string) {
  const fmt = (v: number) => { try { return new Intl.NumberFormat("en-US", { style: "currency", currency: r.cur, maximumFractionDigits: 0 }).format(v); } catch { return `${r.cur} ${Math.round(v).toLocaleString("en-US")}`; } };
  const label = new Date(`${r.month}-01T12:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const monthOnly = label.split(" ")[0];
  const net = r.income - r.spent;
  const change = r.prevSpent > 0 ? Math.round((r.spent - r.prevSpent) / r.prevSpent * 100) : null;
  const planLeft = r.plan > 0 ? r.plan - r.spent : null;
  const planPct = r.plan > 0 ? Math.min(100, Math.round(r.spent / r.plan * 100)) : 0;
  const top = Math.max(1, ...r.cats.map(c => Math.max(c.amount, c.budget)));
  const verdict = planLeft === null
    ? (net >= 0 ? `You kept ${fmt(net)} of what came in.` : `You spent ${fmt(-net)} more than came in.`)
    : planLeft >= 0 ? `You stayed ${fmt(planLeft)} under your plan. Nice work.` : `You went ${fmt(-planLeft)} over your plan.`;
  const bar = (w: number, color: string) => `<div class="m-soft" style="margin-top:7px;height:8px;border-radius:99px;background:#e6eaf2;"><div style="width:${w}%;height:8px;border-radius:99px;background:${color};"></div></div>`;
  const line = (left: string, right: string, color: string) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="m-ink" style="font-size:16px;font-weight:600;color:#141b2d;">${left}</td><td align="right" ${color ? "" : `class="m-ink" `}style="font-size:16px;font-weight:800;white-space:nowrap;color:${color || "#141b2d"};">${right}</td></tr></table>`;
  const GOOD = "#17936a", BAD = "#d24b45";
  const stat = (t: string, v: string, color: string) => `<td width="33%" valign="top"><span class="m-mut" style="font-size:13px;font-weight:700;color:#5d6880;">${t}</span><br><span ${color ? "" : `class="m-ink" `}style="font-size:20px;line-height:28px;font-weight:800;letter-spacing:-.4px;color:${color || "#141b2d"};">${v}</span></td>`;
  const plan = r.plan > 0 ? card(line(`${esc(monthOnly)} plan`, planLeft! >= 0 ? `${fmt(planLeft!)} left` : `${fmt(-planLeft!)} over`, planLeft! >= 0 ? GOOD : BAD) + bar(planPct, planLeft! >= 0 ? GOOD : BAD) + `<div style="height:8px;font-size:0;line-height:0;">&nbsp;</div>` + small(`${fmt(r.spent)} of ${fmt(r.plan)} · ${r.count} ${r.count === 1 ? "expense" : "expenses"}`)) : "";
  const cats = r.cats.length ? card(heading("Where it went") + r.cats.map((c, k) => {
    const over = c.budget > 0 && c.amount > c.budget;
    return `<div style="padding:${k ? 16 : 0}px 0 0;">${line(`<span style="display:inline-block;width:10px;height:10px;margin-right:9px;border-radius:50%;background:${c.color};"></span>${esc(c.name)}`, `${fmt(c.amount)}${c.budget ? `<span class="m-mut" style="font-size:13px;font-weight:500;color:#5d6880;"> of ${fmt(c.budget)}</span>` : ""}`, over ? BAD : "")}${bar(Math.max(4, Math.round(c.amount / top * 100)), over ? BAD : c.color)}</div>`;
  }).join("")) : "";
  const bigSub = r.big ? [r.big.note ? esc(r.big.note) : "", r.big.date ? new Date(r.big.date + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }) : ""].filter(Boolean).join(" · ") : "";
  const big = r.big && r.big.amount ? card(heading("Biggest expense") + line(esc(r.big.name), fmt(r.big.amount), "") + (bigSub ? small(bigSub) : "")) : "";
  const html = mail({
    tone: "orange", pre: esc(verdict), label: `${r.name ? `${esc(r.name)}, you` : "You"} spent in ${esc(monthOnly)}`, title: `Your ${esc(label)} summary`, big: fmt(r.spent), sub: esc(verdict),
    pill: change === null ? "" : change === 0 ? "Same as last month" : `${Math.abs(change)}% ${change > 0 ? "more" : "less"} than last month`,
    card: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${stat("Came in", fmt(r.income), "")}${stat("Spent", fmt(r.spent), "")}${stat(net >= 0 ? "Left over" : "Overspent", fmt(Math.abs(net)), net >= 0 ? GOOD : BAD)}</tr></table>`,
    more: plan + cats + big, button: "See the details", url: appUrl,
    reason: "Your app made this summary from your own entries and sent it only to you. You can turn it off in the app's Settings."
  });
  const text = `Your ${label} summary\n\nSpent: ${fmt(r.spent)}\nCame in: ${fmt(r.income)}\n${verdict}\n\n${r.cats.map(c => `${c.name}: ${fmt(c.amount)}`).join("\n")}\n\n${appUrl}\n\nYou can turn it off in the app's Settings.`;
  return { subject: `Your ${label} summary: ${fmt(r.spent)} spent`, html, text };
}
