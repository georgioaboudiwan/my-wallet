(() => {
  let v = "system";
  try { const s = localStorage.getItem("wallet:theme"); if (s === "light" || s === "dark") v = s; } catch { }
  const root = document.documentElement;
  let signed = false;
  try { signed = !!localStorage.getItem("wallet-auth"); } catch { }
  let calm = false;
  try { calm = localStorage.getItem("wallet:home") === "new"; } catch { }
  const dark = v === "dark" || (v === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const band = window.innerWidth >= 900 ? "" : !signed ? "#11182e" : calm ? dark ? "#0c0d11" : "#f7f4ec" : "#3b74d0";
  root.style.setProperty("--edge", band || "#11182e");
  const add = (content, media) => { const m = document.createElement("meta"); m.name = "theme-color"; m.content = band || content; m.dataset.base = content; if (media) m.media = media; document.head.appendChild(m); };
  if (v === "system") { add("#f1f5f0", "(prefers-color-scheme: light)"); add("#040b08", "(prefers-color-scheme: dark)"); return; }
  root.setAttribute("data-theme", v);
  root.style.colorScheme = v;
  add(v === "dark" ? "#040b08" : "#f1f5f0");
})();
