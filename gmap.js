(() => {
  "use strict";
  const num = (v, min, max) => typeof v === "number" && v >= min && v <= max;
  const isAt = p => !!p && num(p.lat, -90, 90) && num(p.lng, -180, 180);
  const KEY_RE = /^[A-Za-z0-9_-]{20,80}$/;
  let port = null;
  const send = m => { if (port) port.postMessage(m); };
  const fail = () => send({ t: "fail" });
  window.gm_authFailure = fail;

  function loadGoogle(key, lang) {
    return new Promise((resolve, reject) => {
      window.__mapReady = resolve;
      const url = new URL("https://maps.googleapis.com/maps/api/js");
      url.search = new URLSearchParams({ key, v: "quarterly", loading: "async", callback: "__mapReady", language: lang, auth_referrer_policy: "origin" }).toString();
      const s = document.createElement("script");
      s.src = url.href;
      s.async = true;
      s.onerror = reject;
      document.head.append(s);
    });
  }

  function spotNode(p, i, layer) {
    const wrap = document.createElement("button"), dot = document.createElement("span");
    wrap.type = "button";
    wrap.className = "spot-wrap";
    wrap.style.width = wrap.style.height = `${p.size}px`;
    wrap.style.zIndex = String(i + 1);
    wrap.setAttribute("aria-label", String(p.label || ""));
    dot.className = "spot";
    dot.style.setProperty("--c", /^#[0-9a-f]{3,8}$/i.test(p.color) ? p.color : "#1f7a8c");
    if (p.path) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      svg.setAttribute("viewBox", "0 0 24 24");
      path.setAttribute("d", String(p.path));
      svg.append(path);
      dot.append(svg);
    } else dot.append(String(p.letter || "").slice(0, 2));
    if (p.name) { const b = document.createElement("b"); b.textContent = p.name; dot.append(b); }
    wrap.append(dot);
    wrap.addEventListener("click", () => {
      layer.querySelectorAll(".spot.on").forEach(o => o.classList.remove("on"));
      dot.classList.add("on");
      send({ t: "spot", i });
    });
    return wrap;
  }

  async function start(o) {
    if (!KEY_RE.test(String(o.key)) || !isAt(o.center)) return fail();
    await loadGoogle(o.key, ["en", "fr", "ar"].includes(o.lang) ? o.lang : "en");
    const { Map, OverlayView } = await google.maps.importLibrary("maps");
    const { LatLngBounds, LatLng } = await google.maps.importLibrary("core");
    const map = new Map(document.getElementById("map"), { center: o.center, zoom: num(o.zoom, 1, 21) ? o.zoom : 14, minZoom: 2, maxZoom: 20, colorScheme: "DARK", disableDefaultUI: true, gestureHandling: "greedy", clickableIcons: o.pick === true, keyboardShortcuts: true, isFractionalZoomEnabled: true });
    const spots = (Array.isArray(o.spots) ? o.spots : []).filter(isAt).slice(0, 300);
    if (spots.length) {
      const over = new OverlayView(), nodes = [];
      over.onAdd = () => { const layer = over.getPanes().overlayMouseTarget; spots.forEach((p, i) => { const el = spotNode(p, i, layer); OverlayView.preventMapHitsFrom(el); nodes.push(el); layer.append(el); }); };
      over.draw = () => { const pr = over.getProjection(); spots.forEach((p, i) => { const q = pr.fromLatLngToDivPixel(new LatLng(p.lat, p.lng)); nodes[i].style.left = `${q.x}px`; nodes[i].style.top = `${q.y}px`; }); };
      over.setMap(map);
      const b = new LatLngBounds();
      spots.forEach(p => b.extend(p));
      if (spots.length > 1) {
        map.fitBounds(b, { top: 56, bottom: 100, left: 60, right: 60 });
        google.maps.event.addListenerOnce(map, "idle", () => { if (map.getZoom() > 14.5) map.setZoom(14.5); });
      }
    }
    const at = () => { const c = map.getCenter(); return { lat: c.lat(), lng: c.lng(), zoom: map.getZoom() }; };
    let first = true, still = true;
    map.addListener("center_changed", () => { if (still && !first) { still = false; send({ t: "move" }); } });
    map.addListener("idle", () => { still = true; send({ t: first ? "ready" : "idle", ...at() }); first = false; });
    map.addListener("click", e => {
      if (e.placeId) { e.stop(); send({ t: "poi", gid: e.placeId, lat: e.latLng.lat(), lng: e.latLng.lng() }); }
      else send({ t: "tap" });
    });
    port.onmessage = ({ data: m }) => {
      if (!m) return;
      if (m.t === "go" && isAt(m)) { map.setOptions({ center: { lat: m.lat, lng: m.lng }, zoom: num(m.zoom, 1, 21) ? m.zoom : map.getZoom() }); }
      if (m.t === "zoom" && num(m.zoom, 1, 21)) map.setZoom(m.zoom);
    };
  }

  window.addEventListener("message", e => {
    if (port || e.source !== window.parent || !e.data || e.data.t !== "init" || !e.ports[0]) return;
    port = e.ports[0];
    start(e.data).catch(fail);
  });
})();
