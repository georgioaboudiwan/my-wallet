export const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
export const clean = (s: unknown, n: number) => String(s ?? "").replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, n);
export const APP_URL = "https://georgioaboudiwan.github.io/my-wallet/";
const LOGO = `${APP_URL}icons/icon-192-r.png`;
const FONT = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";

export const TONES = {
  blue: ["#3b74d0", "#1d3f8f"], shared: ["#a2446f", "#5e2350"], violet: ["#7a5cd2", "#46318c"],
  orange: ["#c9621d", "#7d3510"], green: ["#17936a", "#0a5540"], navy: ["#33457f", "#11182e"]
} as const;
export type Tone = keyof typeof TONES;

export type Mail = { tone: Tone; pre: string; label: string; title: string; big?: string; sub?: string; pill?: string; card: string; more?: string; button?: string; url?: string; note?: string; reason: string };

const table = (inner: string, style = "", cls = "") => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${cls ? ` class="${cls}"` : ""} style="${style}">${inner}</table>`;
export const p = (html: string, size = 16) => `<p class="m-ink" style="margin:0;font-size:${size}px;line-height:${Math.round(size * 1.55)}px;color:#141b2d;">${html}</p>`;
export const small = (html: string) => `<p class="m-mut" style="margin:0;font-size:13.5px;line-height:21px;color:#5d6880;">${html}</p>`;
export const heading = (t: string) => `<p class="m-mut" style="margin:0 0 12px;font-size:14px;font-weight:700;color:#5d6880;">${t}</p>`;
export const card = (inner: string) => `<tr><td class="m-side" style="padding:14px 20px 0;">${table(`<tr><td class="m-in" style="padding:20px 22px;${FONT}">${inner}</td></tr>`, "background:#ffffff;border-radius:22px;", "m-card")}</td></tr>`;

const lead = (inner: string, plain: string, tone: string) => {
  const fill = `background-color:${plain};background-image:linear-gradient(${tone},${tone});`;
  const side = (c: string) => `<td class="m-gap" width="20" valign="top" style="width:20px;font-size:0;line-height:0;"><div style="height:30px;${fill}border-bottom-${c}-radius:20px;">&nbsp;</div></td>`;
  const none = `<td class="m-gap" width="20" style="width:20px;font-size:0;line-height:0;">&nbsp;</td>`;
  return `<tr><td>${table(`<tr>${side("left")}<td valign="top" style="font-size:0;line-height:0;${fill}"><div class="m-card" style="height:30px;background:#ffffff;border-radius:22px 22px 0 0;">&nbsp;</div></td>${side("right")}</tr><tr>${none}<td class="m-card m-lead" style="padding:0 22px 24px;background:#ffffff;border-radius:0 0 22px 22px;${FONT}">${inner}</td>${none}</tr>`)}</td></tr>`;
};

export function mail(m: Mail) {
  const [a, b] = TONES[m.tone];
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<title>${m.title}</title>
<style>
body,table,td,a{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}table,td{mso-table-lspace:0;mso-table-rspace:0}img{border:0}
@media (max-width:600px){.m-out{padding:0!important}.m-top{border-radius:0!important;padding:24px 24px 26px!important}.m-gap{width:14px!important}.m-side{padding-left:14px!important;padding-right:14px!important}.m-lead{padding:0 18px 20px!important}.m-in{padding:18px!important}.m-h{font-size:29px!important;line-height:34px!important}.m-big{font-size:42px!important;line-height:48px!important}}
@media (prefers-color-scheme:dark){.m-bg{background-color:#0b0f1c!important}.m-card{background:#171e33!important}.m-ink{color:#f1f4fb!important}.m-mut{color:#a3aec6!important}.m-line{border-color:#2a3350!important}.m-soft{background:#222b45!important}}
</style></head>
<body class="m-bg" style="margin:0;padding:0;background-color:#eef1f7;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${m.pre}${"&#8202;&#847;".repeat(8)}</div>
${table(`<tr><td class="m-out" align="center" style="padding:28px 12px;">
${table(`<tr><td class="m-top" style="padding:28px 34px 28px;border-radius:30px 30px 0 0;background-color:${a};background-image:linear-gradient(180deg,${a},${b});${FONT}">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td><img src="${LOGO}" width="42" height="42" alt="" style="display:block;border-radius:12px;"></td><td style="padding-left:12px;font-size:18px;font-weight:800;letter-spacing:-.3px;color:#ffffff;">BudgetSplit</td></tr></table>
<p style="margin:28px 0 4px;font-size:15px;line-height:20px;font-weight:700;color:#ffffff;">${m.label}</p>
${m.big ? `<p class="m-big" style="margin:0;font-size:48px;line-height:54px;font-weight:800;letter-spacing:-1.5px;color:#ffffff;">${m.big}</p>` : `<h1 class="m-h" style="margin:0;font-size:33px;line-height:38px;font-weight:800;letter-spacing:-.9px;color:#ffffff;">${m.title}</h1>`}
${m.sub ? `<p style="margin:8px 0 0;font-size:16px;line-height:23px;color:#ffffff;">${m.sub}</p>` : ""}${m.pill ? `<p style="margin:12px 0 0;"><span style="display:inline-block;padding:5px 12px;border-radius:99px;background:rgba(255,255,255,.2);font-size:13px;font-weight:700;color:#ffffff;">${m.pill}</span></p>` : ""}
</td></tr>
${lead(m.card, a, b)}
${m.more || ""}
${m.button ? `<tr><td class="m-side" style="padding:18px 20px 0;${FONT}"><a href="${m.url || APP_URL}" target="_blank" style="display:block;padding:18px 20px;border-radius:999px;background:${a};font-size:17px;font-weight:700;text-align:center;color:#ffffff;text-decoration:none;">${m.button}</a></td></tr>` : ""}
<tr><td class="m-side" style="padding:22px 28px 30px;${FONT}">${m.note ? `<p class="m-mut" style="margin:0 0 14px;font-size:13.5px;line-height:21px;color:#5d6880;">${m.note}</p>` : ""}<p class="m-mut m-line" style="margin:0;padding-top:14px;border-top:1px solid #d9dfeb;font-size:12.5px;line-height:19px;color:#5d6880;">${m.reason}</p></td></tr>`, "max-width:560px;")}
</td></tr>`, "background-color:#eef1f7;", "m-bg")}
</body></html>`;
}

export const inviteMail = (name: string, from: string, email: string, existing: boolean) => mail({
  tone: "shared", pre: `${esc(name)} wants to share with you on BudgetSplit.`, label: "Shared with you", title: `${esc(name)} invited you`,
  card: p(`<b>${esc(name)}</b>${from ? ` (${esc(from)})` : ""} wants to share expenses and loans with you. You'll both see the same history and who owes whom.`)
    + `<div style="height:14px;font-size:0;line-height:0;">&nbsp;</div>` + small(existing ? "Open BudgetSplit and go to <b>Shared</b>. The invite is there. Tap <b>Accept</b> to join." : `Sign up with <b>${esc(email)}</b>. The invite is in <b>Shared</b> right after.`),
  button: existing ? "Open BudgetSplit" : "Create my account", url: APP_URL,
  note: "Everything in the group is encrypted. Only the people in it can read the amounts and notes.",
  reason: `${esc(name)} sent this invite to ${esc(email)}. If you don't know them, you can ignore this email.`
});
