import { clean, esc, heading, mail, card } from "./mail.ts";

const VER = /^\d{1,3}\.\d{1,3}\.\d{1,3}$/;

export type Release = { version: string; notes: { v: string; items: { title: string; text: string }[] }[] };

export function parseRelease(body: Record<string, unknown>): Release | null {
  const version = String(body.version ?? "");
  if (!VER.test(version) || !Array.isArray(body.notes)) return null;
  const notes = (body.notes as Record<string, unknown>[]).slice(0, 12).map(n => ({
    v: VER.test(String(n?.v)) ? String(n.v) : "",
    items: Array.isArray(n?.items) ? (n.items as Record<string, unknown>[]).slice(0, 8).map(i => ({ title: clean(i?.title, 80), text: clean(i?.text, 300) })).filter(i => i.title) : []
  })).filter(n => n.v && n.items.length);
  return notes.length ? { version, notes } : null;
}

export function renderRelease(r: Release, appUrl: string) {
  const count = r.notes.reduce((t, n) => t + n.items.length, 0);
  const block = (n: Release["notes"][number]) => heading(`Version ${esc(n.v)}`) + n.items.map((i, k) => `<p class="m-ink m-line" style="margin:0;padding:${k ? 12 : 0}px 0 12px;${k ? "border-top:1px solid #e6eaf2;" : ""}font-size:16px;line-height:23px;color:#141b2d;"><b>${esc(i.title)}</b>${i.text ? `<br><span class="m-mut" style="font-size:14.5px;color:#5d6880;">${esc(i.text)}</span>` : ""}</p>`).join("");
  const html = mail({
    tone: "violet", pre: `${count} ${count === 1 ? "change is" : "changes are"} live for your users.`, label: "Admin · new version", title: `${esc(r.version)} is live`,
    sub: `${count} ${count === 1 ? "change" : "changes"} your users get the next time they open the app.`,
    card: block(r.notes[0]), more: r.notes.slice(1).map(n => card(block(n))).join(""), button: "Open the app", url: appUrl,
    reason: "Sent only to you as the BudgetSplit admin. To tell your users, open Admin and tap “Announce this version”."
  });
  const text = `BudgetSplit v${r.version} is live\n\n${r.notes.map(n => `v${n.v}\n${n.items.map(i => `- ${i.title}${i.text ? `: ${i.text}` : ""}`).join("\n")}`).join("\n\n")}\n\n${appUrl}`;
  return { subject: `BudgetSplit v${r.version} is live · ${count} ${count === 1 ? "change" : "changes"}`, html, text };
}
