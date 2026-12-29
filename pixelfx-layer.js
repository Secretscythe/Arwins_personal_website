/* ==========================================================================
   PixelFX Layer — Low-Resolution Pixelated Accents Strictly in 3 Colors:
     #050505 (black), #F2F2EA (off-white), #FF6A1F (orange)
   Uses real catalog effects from pixelfx.bundle.js:
     - transitions/crt-off      (skippable boot < 1.2s)
     - lightning/zap-hit        (electric arcs on Arduino click/tap)
     - scifi/hologram           (hologram accent when board finishes rising)
     - pickups/collect-burst    (pixel burst on Copy Email button)
     - transitions/glitch-wipe  (short glitch wipe between sections)
   ========================================================================== */

(function () {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isPhone = window.innerWidth <= 768;

  const noopApi = {
    playBoot: () => {},
    playArduinoZap: () => {},
    playBoardHologram: () => {},
    playCopyBurst: () => {},
    playSectionWipe: () => {},
  };

  if (reducedMotion || typeof window.PixelFX === "undefined") {
    window.PFX = noopApi;
    return;
  }

  const { createFrame, clearFrame, createFx, composite, effects } = window.PixelFX;

  // Strict 3-color ramps (#050505 -> #FF6A1F -> #F2F2EA)
  const ORANGE_RAMP = [
    "#050505",
    "#281106",
    "#57230a",
    "#963c12",
    "#d45619",
    "#ff6a1f",
    "#ffb085",
    "#f2f2ea",
  ];
  const METAL_RAMP = [
    "#050505",
    "#1c1a18",
    "#3a3733",
    "#6b6760",
    "#b0aba2",
    "#f2f2ea",
  ];

  // Post-composite strict 3-color projection so NO non-palette hue (e.g. internal
  // #ffffff or #6a6680 ash/smoke) can ever appear on screen.
  function enforceThreeColorPalette(data) {
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a === 0) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      // Luminance [0..1]
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      // Map luminance strictly along #050505 -> #FF6A1F -> #F2F2EA
      let nr, ng, nb;
      if (lum < 0.62) {
        const u = lum / 0.62;
        nr = 5 + (255 - 5) * u;
        ng = 5 + (106 - 5) * u;
        nb = 5 + (31 - 5) * u;
      } else {
        const u = (lum - 0.62) / 0.38;
        nr = 255 + (242 - 255) * u;
        ng = 106 + (242 - 106) * u;
        nb = 31 + (234 - 31) * u;
      }
      data[i] = nr;
      data[i + 1] = ng;
      data[i + 2] = nb;
    }
  }

  // Low-resolution virtual canvas sizes (scaled up with image-rendering: pixelated)
  const LW = isPhone ? 200 : 320;
  const LH = isPhone ? 120 : 180;

  function makeLayer(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return null;
    canvas.width = LW;
    canvas.height = LH;
    const ctx = canvas.getContext("2d", { willReadFrequently: false });
    const frame = createFrame(LW, LH);
    const img = ctx.createImageData(LW, LH);
    return { canvas, ctx, frame, img, visible: true };
  }

  const layers = {
    transition: makeLayer("pfx-transition"),
    hero: makeLayer("pfx-hero"),
    about: makeLayer("pfx-about"),
    gallery: makeLayer("pfx-gallery"),
    contact: makeLayer("pfx-contact"),
  };

  // Pause offscreen section canvases via IntersectionObserver
  if ("IntersectionObserver" in window) {
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const key = e.target.id;
          if (layers[key]) layers[key].visible = e.isIntersecting;
        }
      },
      { threshold: 0.02 }
    );
    ["hero", "about", "gallery", "contact"].forEach((id) => {
      const sec = document.getElementById(id);
      if (sec) obs.observe(sec);
    });
  }

  // Active effects queue — strictly at most 2 playing at once
  const MAX_ACTIVE = isPhone ? 1 : 2;
  const active = [];
  let rafId = null;
  let lastTs = 0;
  let tabHidden = document.hidden;

  document.addEventListener("visibilitychange", () => {
    tabHidden = document.hidden;
    if (!tabHidden && active.length > 0 && rafId === null) {
      lastTs = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  });

  function clearLayer(layer) {
    if (!layer) return;
    layer.ctx.clearRect(0, 0, LW, LH);
  }

  function spawn(layerKey, effectId, opts = {}, config = {}) {
    const layer = layers[layerKey];
    const mod = effects[effectId];
    if (!layer || !mod) return null;

    // Enforce max 2 concurrent effects (drop oldest non-boot if full)
    while (active.length >= MAX_ACTIVE) {
      const removed = active.shift();
      if (removed && removed.onDone) removed.onDone();
      if (removed) clearLayer(removed.layer);
    }

    const fx = createFx(mod, {
      palette: ORANGE_RAMP,
      metal: METAL_RAMP,
      split: "#ff6a1f",
      color: "#050505",
      light: config.light ?? 0.9,
      ...opts,
    });

    // Optional initial time skip (e.g. CRT power-on starts at t = 1.04s)
    if (config.startOffset && config.startOffset > 0) {
      fx.update(config.startOffset);
    }

    const entry = {
      layer,
      fx,
      speed: config.speed ?? 1.0,
      maxRun: config.maxRun ?? Infinity,
      elapsed: 0,
      stopped: false,
      onDone: config.onDone || null,
    };

    active.push(entry);
    if (rafId === null && !tabHidden) {
      lastTs = performance.now();
      rafId = requestAnimationFrame(tick);
    }
    return entry;
  }

  function tick(now) {
    if (tabHidden || active.length === 0) {
      rafId = null;
      return;
    }

    const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
    lastTs = now;

    // Group active effects by layer
    const touchedLayers = new Set();

    for (let i = active.length - 1; i >= 0; i--) {
      const item = active[i];
      item.elapsed += dt;
      if (!item.stopped && item.elapsed >= item.maxRun) {
        item.stopped = true;
        item.fx.stop();
      }
      item.fx.update(dt * item.speed);

      if (item.fx.done()) {
        const doneLayer = item.layer;
        if (item.onDone) item.onDone();
        active.splice(i, 1);
        clearLayer(doneLayer);
      } else {
        touchedLayers.add(item.layer);
      }
    }

    for (const layer of touchedLayers) {
      if (!layer.visible) continue;
      clearFrame(layer.frame);
      for (const item of active) {
        if (item.layer === layer) {
          item.fx.draw(layer.frame);
        }
      }
      composite(layer.frame, layer.img.data, null, 0.9);
      enforceThreeColorPalette(layer.img.data);
      layer.ctx.putImageData(layer.img, 0, 0);
    }

    if (active.length > 0) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  }

  // ------------------------------------------------------------------------
  // 5 Catalog Accent Triggers
  // ------------------------------------------------------------------------
  const skipBtn = document.getElementById("pfx-skip-boot");
  let bootEntry = null;

  function finishBoot() {
    if (skipBtn) skipBtn.hidden = true;
    if (bootEntry) {
      const idx = active.indexOf(bootEntry);
      if (idx !== -1) active.splice(idx, 1);
      clearLayer(bootEntry.layer);
      bootEntry = null;
    }
  }

  if (skipBtn) {
    skipBtn.addEventListener("click", finishBoot);
  }
  window.addEventListener("keydown", (e) => {
    if (bootEntry && (e.key === "Escape" || e.key === " " || e.key === "Enter")) {
      finishBoot();
    }
  });

  function playBoot() {
    if (skipBtn) skipBtn.hidden = false;
    // Start at CRT power-on (t=1.05s) and run at 1.15x => ~0.85s total (< 1.2s!)
    bootEntry = spawn(
      "transition",
      "transitions/crt-off",
      { x: 0, y: 0, seed: 7 },
      {
        startOffset: 1.05,
        speed: 1.15,
        maxRun: 0.95,
        onDone: () => {
          if (skipBtn) skipBtn.hidden = true;
          bootEntry = null;
        },
      }
    );
  }

  function playArduinoZap(normX, normY) {
    const px = Math.round(Math.max(24, Math.min(LW - 24, normX * LW)));
    const py = Math.round(Math.max(24, Math.min(LH - 24, normY * LH)));
    spawn(
      "hero",
      "lightning/zap-hit",
      {
        x: px,
        y: py,
        seed: Math.floor(Math.random() * 999) + 1,
        flip: normX > 0.5,
      },
      { speed: 1.1, light: 0.95 }
    );
  }

  function playBoardHologram() {
    if (isPhone) return; // keep phones extra lightweight
    // Place hologram accent cleanly on the right side of the tank so it never covers text
    spawn(
      "hero",
      "scifi/hologram",
      { x: Math.round(LW * 0.78), y: Math.round(LH * 0.62), seed: 21 },
      { maxRun: 2.2, light: 0.75 }
    );
  }

  function playCopyBurst(btnEl) {
    const contactSec = document.getElementById("contact");
    if (!contactSec || !btnEl) return;
    const sRect = contactSec.getBoundingClientRect();
    const bRect = btnEl.getBoundingClientRect();
    const nx = (bRect.left + bRect.width * 0.5 - sRect.left) / (sRect.width || 1);
    const ny = (bRect.top + bRect.height * 0.5 - sRect.top) / (sRect.height || 1);
    spawn(
      "contact",
      "pickups/collect-burst",
      {
        x: Math.round(nx * LW),
        y: Math.round(ny * LH) + 28, // collect-burst draws centered at CY = -30
        seed: Math.floor(Math.random() * 999) + 1,
      },
      { speed: 1.15, light: 0.9 }
    );
  }

  let lastWipe = 0;
  function playSectionWipe() {
    const now = performance.now();
    if (now - lastWipe < 900 || bootEntry) return;
    lastWipe = now;
    // Fast glitch wipe (~0.62s) between sections
    spawn(
      "transition",
      "transitions/glitch-wipe",
      { x: 0, y: 0, seed: Math.floor(Math.random() * 500) + 1 },
      { speed: 2.6, maxRun: 0.58, light: 0.75 }
    );
  }

  window.PFX = {
    playBoot,
    playArduinoZap,
    playBoardHologram,
    playCopyBurst,
    playSectionWipe,
  };

  // Run skippable boot transition on first load
  requestAnimationFrame(playBoot);
})();
