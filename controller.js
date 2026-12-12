(() => {
  "use strict";
  if (window.__retroGamesPadInstalled) return;
  window.__retroGamesPadInstalled = true;

  const style = document.createElement("style");
  style.textContent = '#rgPadDock{position:fixed;top:max(12px,env(safe-area-inset-top));right:12px;z-index:1000;font:12px Arial,sans-serif;color:#fff}#rgPadButton{display:flex;align-items:center;gap:8px;padding:10px 13px;border:1px solid #ffffff35;border-radius:999px;background:#171717ed;color:#fff;cursor:pointer;box-shadow:0 5px 22px #0008}#rgPadDot{width:8px;height:8px;border-radius:50%;background:#777;box-shadow:0 0 0 3px #ffffff12}#rgPadDock.connected #rgPadDot{background:#45df8a;box-shadow:0 0 0 3px #45df8a22}#rgPadPanel{display:none;position:absolute;right:0;top:48px;width:min(290px,calc(100vw - 24px));padding:15px;background:#141414f5;border:1px solid #ffffff30;border-radius:13px;box-shadow:0 12px 35px #000b;line-height:1.5}#rgPadPanel.open{display:block}#rgPadPanel strong{display:block;font-size:13px;margin-bottom:7px}#rgPadName{color:#eee;overflow-wrap:anywhere;margin:7px 0}#rgPadHelp{color:#aaa;font-size:11px}#rgPadClose{margin-top:12px;padding:7px 10px;background:#252525;border:1px solid #555;border-radius:7px;color:#fff}#rgPadDock.in-player{top:58px!important}@media(max-width:600px){#rgPadDock{top:max(8px,env(safe-area-inset-top));right:8px}#rgPadButton{padding:9px 11px}}';
  document.head.appendChild(style);

  const dock = document.createElement("div");
  dock.id = "rgPadDock";
  dock.innerHTML = '<button id="rgPadButton" type="button" aria-expanded="false"><i id="rgPadDot"></i><span id="rgPadStatus">Mando</span></button><div id="rgPadPanel" role="dialog" aria-label="Mandos"><strong>Conectar mando</strong><div id="rgPadName">No se ha detectado ningún mando.</div><div id="rgPadHelp">Conecta el mando por Bluetooth o USB y pulsa cualquier botón para que el navegador lo detecte.</div><div id="rgPadHelpExtra" style="margin-top:8px">Catálogo: cruceta o stick para cambiar de juego · A para abrir · B para volver.</div><button id="rgPadClose" type="button">Cerrar</button></div>';
  document.body.appendChild(dock);

  const button = document.getElementById("rgPadButton");
  const panel = document.getElementById("rgPadPanel");
  const status = document.getElementById("rgPadStatus");
  const name = document.getElementById("rgPadName");
  const closePanel = () => { panel.classList.remove("open"); button.setAttribute("aria-expanded", "false"); };
  button.addEventListener("click", () => {
    const open = !panel.classList.contains("open");
    panel.classList.toggle("open", open);
    button.setAttribute("aria-expanded", String(open));
    if (open) refreshStatus();
  });
  document.getElementById("rgPadClose").addEventListener("click", closePanel);

  const previous = new Map();
  let activeIndex = null;
  let lastMove = 0;

  function getPads() {
    try { return Array.from(navigator.getGamepads ? navigator.getGamepads() : []).filter(p => p && p.connected); }
    catch (_) { return []; }
  }
  function refreshStatus(pads = getPads()) {
    const pad = pads.find(p => p.index === activeIndex) || pads[0];
    if (pad) {
      activeIndex = pad.index;
      dock.classList.add("connected");
      status.textContent = "Mando conectado";
      name.textContent = pad.id || "Mando detectado";
    } else {
      activeIndex = null;
      dock.classList.remove("connected");
      status.textContent = "Mando";
      name.textContent = "No se ha detectado ningún mando.";
    }
  }
  function rising(pad, index) {
    const key = pad.index + ":" + index;
    const pressed = !!(pad.buttons[index] && pad.buttons[index].pressed);
    const was = previous.get(key) || false;
    previous.set(key, pressed);
    return pressed && !was;
  }
  function axis(pad, index) { return Number(pad.axes[index] || 0); }
  function move(direction) {
    const now = performance.now();
    if (now - lastMove < 260) return;
    lastMove = now;
    if (typeof window.move === "function") window.move(direction);
    else {
      const control = document.getElementById(direction < 0 ? "prev" : "next");
      if (control) control.click();
    }
  }
  function openSelected() {
    if (typeof window.openGame === "function") window.openGame();
    else {
      const slide = document.getElementById("slide");
      if (slide) slide.click();
    }
  }
  function returnToCatalog() {
    const player = document.getElementById("playerView");
    if (player && getComputedStyle(player).display !== "none") {
      const back = document.getElementById("playerBack");
      if (back) back.click();
    }
  }
  function loop() {
    const pads = getPads();
    refreshStatus(pads);
    const pad = pads.find(p => p.index === activeIndex) || pads[0];
    if (pad) {
      const player = document.getElementById("playerView");
      const inPlayer = !!player && getComputedStyle(player).display !== "none";
      dock.classList.toggle("in-player", inPlayer);
      if (inPlayer) {
        if (rising(pad, 1)) returnToCatalog();
      } else {
        const left = (pad.buttons[14] && pad.buttons[14].pressed) || axis(pad, 0) < -0.65;
        const right = (pad.buttons[15] && pad.buttons[15].pressed) || axis(pad, 0) > 0.65;
        if (left) move(-1);
        else if (right) move(1);
        if (rising(pad, 0) || rising(pad, 9)) openSelected();
      }
      for (let i = 0; i < pad.buttons.length; i++) {
        const key = pad.index + ":" + i;
        if (!previous.has(key)) previous.set(key, !!pad.buttons[i].pressed);
      }
    }
    requestAnimationFrame(loop);
  }
  window.addEventListener("gamepadconnected", event => {
    activeIndex = event.gamepad.index;
    refreshStatus();
    panel.classList.add("open");
    button.setAttribute("aria-expanded", "true");
  });
  window.addEventListener("gamepaddisconnected", event => {
    if (event.gamepad.index === activeIndex) activeIndex = null;
    refreshStatus();
  });
  const frame = document.getElementById("gameFrame");
  if (frame) frame.setAttribute("allow", "gamepad; cross-origin-isolated");
  loop();
})();