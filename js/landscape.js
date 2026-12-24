// landscape.js: "play sideways" helper for the canvas games on games.adim.cc.
// Load it BEFORE the game's own script. On phones and tablets it adds a small round button
// (top-left) and, in portrait, a one-time "made for landscape" card.
// Tapping it: go fullscreen + lock the screen to landscape (Android Chrome, most browsers).
// Where the browser can't lock (iPhone Safari, phone rotation lock on), the page is turned
// sideways with CSS instead, and touches are mapped back so the game still works.
//
// A game uses two calls (both fall back safely if this file is missing):
//   Landscape.size()          -> {w, h}  CSS pixels to lay the game out in (use instead of innerWidth/innerHeight)
//   Landscape.point(ev, canvas) -> {x, y} pointer position inside the canvas in CSS pixels
//                                  (use instead of ev.clientX - rect.left, ev.clientY - rect.top)
(function () {
  "use strict";
  const doc = document, root = doc.documentElement;
  const touch = matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 1;
  let wanted = false, rotated = false, weFullscreened = false, settling = false;

  const fsEl = () => doc.fullscreenElement || doc.webkitFullscreenElement;
  const portrait = () => innerHeight > innerWidth;
  const seen = () => { try { return !!sessionStorage.getItem("ls-card-seen"); } catch (e) { return false; } };

  const css = doc.createElement("style");
  css.textContent = `
html.ls-rot canvas,html.ls-rot #ls-layer{position:fixed;top:0;left:0;transform-origin:0 0}
#ls-layer{position:fixed;inset:0;pointer-events:none;z-index:50}
html.ls-rot #ls-layer{inset:auto}
#ls-btn{pointer-events:auto;position:absolute;top:10px;left:10px;width:44px;height:44px;border-radius:50%;
 border:1px solid rgba(255,255,255,.25);background:rgba(20,20,40,.55);color:#fff;font:600 22px/1 system-ui,sans-serif;
 display:grid;place-items:center;padding:0;cursor:pointer;opacity:.8;-webkit-tap-highlight-color:transparent;backdrop-filter:blur(4px)}
#ls-btn svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#ls-card{pointer-events:auto;position:fixed;inset:0;display:grid;place-items:center;background:rgba(5,6,15,.78);z-index:60;
 font:500 17px/1.4 "Trebuchet MS",system-ui,sans-serif;color:#eef}
#ls-card>div{background:#1b1d36;border:1px solid rgba(255,255,255,.15);border-radius:22px;padding:26px 24px 20px;max-width:300px;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.5)}
#ls-card .ph{width:64px;height:64px;margin:0 auto 10px;display:block;animation:ls-turn 2.2s ease-in-out infinite}
#ls-card b{display:block;font-size:21px;margin-bottom:6px}
#ls-card button{display:block;width:100%;margin-top:12px;border:0;border-radius:999px;padding:13px;font:700 17px system-ui,sans-serif;cursor:pointer}
#ls-card .go{background:#1a56f0;color:#fff}#ls-card .no{background:transparent;color:#aab;border:1px solid rgba(255,255,255,.2)}
@keyframes ls-turn{0%,25%{transform:rotate(0)}55%,100%{transform:rotate(90deg)}}`;
  doc.head.appendChild(css);

  const ICON_ROTATE = '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="11" rx="2"/><path d="M8 3h5a5 5 0 0 1 5 4" /><path d="M16 5l2 2 2-2"/></svg>';
  const ICON_FULL = '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  const ICON_EXIT = '<svg viewBox="0 0 24 24"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';

  let layer, btn;
  function build() {
    layer = doc.createElement("div"); layer.id = "ls-layer";
    btn = doc.createElement("button"); btn.id = "ls-btn"; btn.type = "button";
    btn.addEventListener("click", e => { e.stopPropagation(); wanted ? leave() : enter(); });
    ["pointerdown", "pointerup", "touchstart"].forEach(t => btn.addEventListener(t, e => e.stopPropagation()));
    layer.appendChild(btn); doc.body.appendChild(layer);
    if (portrait() && !seen()) showCard();
    update();
  }

  function showCard() {
    try { sessionStorage.setItem("ls-card-seen", "1"); } catch (e) {}
    const card = doc.createElement("div"); card.id = "ls-card";
    card.innerHTML = '<div><svg class="ph" viewBox="0 0 64 64" fill="none" stroke="#ffb347" stroke-width="3"><rect x="20" y="8" width="24" height="48" rx="5"/><circle cx="32" cy="49" r="2" fill="#ffb347"/></svg>' +
      '<b>Best played sideways</b>Turn your phone, or tap below and we\'ll flip the game for you.' +
      '<button class="go" type="button">Play in landscape</button><button class="no" type="button">Not now</button></div>';
    const close = () => card.remove();
    card.querySelector(".go").onclick = () => { close(); enter(); };
    card.querySelector(".no").onclick = close;
    ["pointerdown", "pointerup", "touchstart"].forEach(t => card.addEventListener(t, e => e.stopPropagation()));
    doc.body.appendChild(card);
  }

  async function enter() {
    wanted = true; settling = true; update();
    try {
      if (!fsEl()) {
        const req = root.requestFullscreen || root.webkitRequestFullscreen;
        if (req) { await req.call(root, {navigationUI: "hide"}); weFullscreened = true; }
      }
    } catch (e) {}
    try { if (screen.orientation && screen.orientation.lock) await screen.orientation.lock("landscape"); } catch (e) {}
    // give the browser a moment to actually turn before deciding whether CSS rotation is needed
    setTimeout(() => { settling = false; update(); }, 350);
  }

  function leave() {
    wanted = false;
    try { screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); } catch (e) {}
    if (fsEl() && weFullscreened) { try { (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc); } catch (e) {} }
    weFullscreened = false; update();
  }

  function onFullscreenChange() {
    // player left fullscreen with the back gesture / Esc: stop forcing landscape too
    if (!fsEl() && weFullscreened) { weFullscreened = false; wanted = false; }
    update();
  }

  function update() {
    const want = wanted && !settling && portrait();
    if (want !== rotated) {
      rotated = want; root.classList.toggle("ls-rot", rotated);
      dispatchEvent(new Event("resize")); // let the game re-layout
    }
    if (rotated) {
      const tf = `translateX(${innerWidth}px) rotate(90deg)`;
      doc.querySelectorAll("canvas").forEach(c => { c.style.transform = tf; });
      if (layer) { layer.style.transform = tf; layer.style.width = innerHeight + "px"; layer.style.height = innerWidth + "px"; }
    } else {
      doc.querySelectorAll("canvas").forEach(c => { c.style.transform = ""; });
      if (layer) { layer.style.transform = ""; layer.style.width = ""; layer.style.height = ""; }
    }
    if (!btn) return;
    btn.style.display = touch ? "" : "none";
    if (wanted) { btn.innerHTML = ICON_EXIT; btn.title = btn.ariaLabel = "Leave landscape mode"; btn.style.opacity = ".45"; }
    else if (portrait()) { btn.innerHTML = ICON_ROTATE; btn.title = btn.ariaLabel = "Play in landscape"; btn.style.opacity = ".85"; }
    else if (!fsEl() && (root.requestFullscreen || root.webkitRequestFullscreen)) { btn.innerHTML = ICON_FULL; btn.title = btn.ariaLabel = "Fullscreen"; btn.style.opacity = ".6"; }
    else btn.style.display = "none";
  }

  window.Landscape = {
    size: () => rotated ? {w: innerHeight, h: innerWidth} : {w: innerWidth, h: innerHeight},
    point(ev, el) {
      if (rotated) return {x: ev.clientY, y: innerWidth - ev.clientX}; // undo translateX(W) rotate(90deg)
      const r = el.getBoundingClientRect(); return {x: ev.clientX - r.left, y: ev.clientY - r.top};
    },
    isRotated: () => rotated, enter, leave,
  };

  addEventListener("resize", update);
  addEventListener("orientationchange", () => setTimeout(update, 200));
  doc.addEventListener("fullscreenchange", onFullscreenChange);
  doc.addEventListener("webkitfullscreenchange", onFullscreenChange);
  if (doc.body) build(); else doc.addEventListener("DOMContentLoaded", build);
})();
