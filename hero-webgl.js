/* ==========================================================================
   Three.js WebGL Liquid Robotics Hero
   Strict 3-color palette: #050505 (black), #F2F2EA (off-white), #BFFF00 (lime)
   ========================================================================== */

(function () {
  // Clearly marked placeholders — replace with your own info anytime
  const CONFIG = {
    name: "ARWIN", // [PLACEHOLDER: your name]
    intro: "[One-line intro: robotics maker, Python developer, and Arduino builder.]",
    contactEmail: "arwin.racha@gmail.com", // [PLACEHOLDER: your email]
  };

  const hero = document.getElementById("hero");
  const canvas = document.getElementById("webgl-canvas");
  const introEl = document.getElementById("hero-intro");
  const contactLink = document.getElementById("nav-contact");

  if (introEl) introEl.textContent = CONFIG.intro;
  if (contactLink) contactLink.setAttribute("href", `mailto:${CONFIG.contactEmail}`);

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isPhone = window.innerWidth <= 768;

  // ------------------------------------------------------------------------
  // 1. Pixel-Tile Lettering (5x7 glowing #BFFF00 squares)
  // ------------------------------------------------------------------------
  const FONT_5X7 = {
    A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
    C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
    D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
    E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
    G: ["01111", "10000", "10000", "10111", "10001", "10001", "01110"],
    H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
    I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
    J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
    K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
    L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
    N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
    O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
    Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
    R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
    S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
    T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
    V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
    W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
    X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
    Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
    Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
    " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  };

  const pixelNameEl = document.getElementById("pixel-name");
  const particles = [];

  if (pixelNameEl) {
    pixelNameEl.setAttribute("aria-label", CONFIG.name);
    for (const ch of CONFIG.name.toUpperCase()) {
      const grid = FONT_5X7[ch] || FONT_5X7[" "];
      const lEl = document.createElement("div");
      lEl.className = "pixel-letter";
      lEl.setAttribute("aria-hidden", "true");
      for (const row of grid) {
        for (let i = 0; i < row.length; i++) {
          const cell = document.createElement("span");
          const isOn = row[i] === "1";
          cell.className = isOn ? "pixel-cell on" : "pixel-cell";
          lEl.appendChild(cell);
          if (isOn) {
            particles.push({ el: cell, bx: 0, by: 0, x: 0, y: 0, vx: 0, vy: 0 });
          }
        }
      }
      pixelNameEl.appendChild(lEl);
    }
  }

  // Interactive Particle Physics for each glowing lime square
  const REPEL_RADIUS = isPhone ? 78 : 104;
  const MAX_PUSH = isPhone ? 34 : 48;
  const SPRING_K = 195;   // spring stiffness
  const DAMPING = 14.5;   // underdamped for smooth easing + slight overshoot

  let ptrX = -9999;
  let ptrY = -9999;
  let ptrActive = false;
  let particleRaf = null;
  let lastParticleTs = 0;

  function measureParticles() {
    if (!hero || !particles.length) return;
    const hRect = hero.getBoundingClientRect();
    for (const p of particles) {
      const r = p.el.getBoundingClientRect();
      // Subtract current offset so bx/by always stay true resting positions
      p.bx = r.left - hRect.left + r.width * 0.5 - p.x;
      p.by = r.top - hRect.top + r.height * 0.5 - p.y;
    }
  }

  function wakeParticles() {
    if (reducedMotion || !particles.length || particleRaf !== null) return;
    lastParticleTs = performance.now();
    particleRaf = requestAnimationFrame(stepParticles);
  }

  function stepParticles(now) {
    const dt = Math.min(0.032, Math.max(0.004, (now - lastParticleTs) / 1000));
    lastParticleTs = now;

    let moving = false;

    for (const p of particles) {
      let tx = 0;
      let ty = 0;

      if (ptrActive) {
        const dx = p.bx - ptrX;
        const dy = p.by - ptrY;
        const dist = Math.hypot(dx, dy);
        if (dist < REPEL_RADIUS) {
          const falloff = 1 - dist / REPEL_RADIUS;
          const push = falloff * falloff * MAX_PUSH;
          const inv = dist > 0.001 ? 1 / dist : 1;
          tx = dx * inv * push;
          ty = dy * inv * push;
        }
      }

      const ax = (tx - p.x) * SPRING_K - p.vx * DAMPING;
      const ay = (ty - p.y) * SPRING_K - p.vy * DAMPING;

      p.vx += ax * dt;
      p.vy += ay * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (
        tx === 0 &&
        ty === 0 &&
        Math.abs(p.x) < 0.04 &&
        Math.abs(p.y) < 0.04 &&
        Math.abs(p.vx) < 0.04 &&
        Math.abs(p.vy) < 0.04
      ) {
        p.x = 0;
        p.y = 0;
        p.vx = 0;
        p.vy = 0;
        p.el.style.transform = "";
      } else {
        moving = true;
        p.el.style.transform = `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0)`;
      }
    }

    if (moving || ptrActive) {
      particleRaf = requestAnimationFrame(stepParticles);
    } else {
      particleRaf = null;
    }
  }

  if (!reducedMotion && hero && particles.length) {
    // Measure resting positions after layout settles
    requestAnimationFrame(measureParticles);
    window.addEventListener("resize", measureParticles);

    const updatePointer = (clientX, clientY) => {
      const hRect = hero.getBoundingClientRect();
      ptrX = clientX - hRect.left;
      ptrY = clientY - hRect.top;
      ptrActive = true;
      wakeParticles();
    };

    const clearPointer = () => {
      ptrActive = false;
      ptrX = -9999;
      ptrY = -9999;
      wakeParticles();
    };

    hero.addEventListener("pointermove", (e) => updatePointer(e.clientX, e.clientY));
    hero.addEventListener("pointerdown", (e) => updatePointer(e.clientX, e.clientY));
    hero.addEventListener("pointerleave", clearPointer);
    window.addEventListener("pointerup", clearPointer);
    window.addEventListener("pointercancel", clearPointer);

    // Touch fallback for mobile browsers where pointermove may pause during touch
    hero.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY);
      },
      { passive: true }
    );
    hero.addEventListener(
      "touchmove",
      (e) => {
        if (e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY);
      },
      { passive: true }
    );
    hero.addEventListener("touchend", clearPointer, { passive: true });
    hero.addEventListener("touchcancel", clearPointer, { passive: true });
  }

  function rippleDistortLetters() {
    // Handled directly by per-square spring particle physics
  }

  // ------------------------------------------------------------------------
  // 2. Three.js WebGL Setup + Static Fallback
  // ------------------------------------------------------------------------
  if (!hero || !canvas || typeof window.THREE === "undefined") {
    if (hero) hero.classList.add("no-webgl");
    return;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isPhone,
      alpha: false,
      powerPreference: "high-performance",
    });
  } catch {
    hero.classList.add("no-webgl");
    return;
  }

  const maxDpr = isPhone ? 1.25 : 1.75;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.setSize(hero.clientWidth, hero.clientHeight, false);
  renderer.setClearColor(0x050505, 1);

  const scene = new THREE.Scene();

  // Top-down perspective camera into the shallow black-liquid tank
  const camera = new THREE.PerspectiveCamera(
    40,
    (hero.clientWidth || 1) / (hero.clientHeight || 1),
    0.1,
    60
  );
  camera.position.set(0, 8.8, 2.2);
  camera.lookAt(0, 0.25, 0);

  // Strict 3-color lighting: off-white (#F2F2EA) + electric lime (#BFFF00)
  scene.add(new THREE.AmbientLight(0xf2f2ea, 0.22));

  const keyLight = new THREE.DirectionalLight(0xf2f2ea, 1.55);
  keyLight.position.set(3.5, 9.5, 4.5);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(0xbfff00, 3.8, 16, 1.6);
  rimLight.position.set(-3.0, 3.0, -2.2);
  scene.add(rimLight);

  const underGlow = new THREE.PointLight(0xbfff00, 2.4, 10, 1.8);
  underGlow.position.set(0, 0.55, 0.35);
  scene.add(underGlow);

  // ------------------------------------------------------------------------
  // 3. Ripple Ring Buffer & Custom GLSL Glossy Black Liquid Tank
  // ------------------------------------------------------------------------
  const MAX_RIPPLES = isPhone ? 10 : 18;
  const rippleData = [];
  for (let i = 0; i < MAX_RIPPLES; i++) {
    rippleData.push(new THREE.Vector4(0, 0, -100, 0));
  }
  let rippleIdx = 0;
  const clock = new THREE.Clock();

  function spawnRipple(uvX, uvY, strength = 1.0) {
    if (reducedMotion) return;
    rippleData[rippleIdx].set(uvX, uvY, clock.getElapsedTime(), strength);
    rippleIdx = (rippleIdx + 1) % MAX_RIPPLES;
  }

  // Hovering floating chrome-black nav icons sends a ripple across the liquid
  document.querySelectorAll(".chrome-btn").forEach((btn) => {
    btn.addEventListener("mouseenter", () => {
      const r = btn.getBoundingClientRect();
      const nx = (r.left + r.width / 2) / window.innerWidth;
      const ny = (r.top + r.height / 2) / window.innerHeight;
      spawnRipple(nx, 1.0 - ny, 1.45);
      rippleDistortLetters(nx, ny, 1.15);
    });
  });

  const liquidUniforms = {
    uTime: { value: 0 },
    uReduced: { value: reducedMotion ? 1.0 : 0.0 },
    uRipples: { value: rippleData },
  };

  const liquidVert = `
    varying vec2 vUv;
    varying vec3 vWorldPos;
    void main() {
      vUv = uv;
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `;

  const liquidFrag = `
    precision highp float;
    uniform float uTime;
    uniform float uReduced;
    uniform vec4 uRipples[${MAX_RIPPLES}];
    varying vec2 vUv;
    varying vec3 vWorldPos;

    float waveHeight(vec2 uv) {
      float t = uReduced > 0.5 ? 0.0 : uTime;
      float h = 0.0;
      h += sin(uv.x * 12.0 + t * 0.65) * 0.007;
      h += cos(uv.y * 10.5 - t * 0.55) * 0.007;
      h += sin((uv.x + uv.y) * 8.5 + t * 0.42) * 0.005;

      for (int i = 0; i < ${MAX_RIPPLES}; i++) {
        vec4 rp = uRipples[i];
        float age = t - rp.z;
        if (age > 0.0 && age < 4.6 && rp.w > 0.0) {
          float dist = distance(uv, rp.xy);
          float radius = age * 0.32;
          float band = exp(-pow((dist - radius) * 14.5, 2.0));
          float decay = exp(-age * 1.1) * rp.w;
          h += sin((dist - radius) * 44.0) * band * decay * 0.048;
        }
      }
      return h;
    }

    // Faint glowing electric-lime PCB grid beneath the liquid
    float circuitGrid(vec2 p) {
      vec2 g = p * 22.0;
      vec2 cell = fract(g);
      vec2 id = floor(g);

      float lx = smoothstep(0.038, 0.0, abs(cell.x - 0.5));
      float ly = smoothstep(0.038, 0.0, abs(cell.y - 0.5));
      float grid = max(lx, ly) * 0.34;

      float hash = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453);
      float viaPad = smoothstep(0.14, 0.055, length(cell - 0.5)) * step(0.77, hash);

      float pulse = 0.65 + 0.35 * sin(uTime * 1.2 + id.x * 0.6 + id.y * 0.5);
      return (grid + viaPad * 0.95) * pulse;
    }

    void main() {
      float eps = 0.0035;
      float hC = waveHeight(vUv);
      float hX = waveHeight(vUv + vec2(eps, 0.0));
      float hY = waveHeight(vUv + vec2(0.0, eps));

      vec3 normal = normalize(vec3((hC - hX) * 28.0, 1.0, (hC - hY) * 28.0));
      vec3 viewDir = normalize(cameraPosition - vWorldPos);

      vec2 refrUv = vUv + normal.xz * 0.026;
      float pcb = circuitGrid(refrUv);
      float centerGlow = 1.0 - smoothstep(0.15, 0.64, length(vUv - 0.5));

      // Strict 3-color blends: #050505, #F2F2EA, #BFFF00
      vec3 black = vec3(0.02, 0.02, 0.02);
      vec3 offwhite = vec3(0.949, 0.949, 0.918);
      vec3 lime = vec3(0.749, 1.0, 0.0);

      // Sharp off-white glossy reflection
      vec3 lDir = normalize(vec3(0.42, 0.88, 0.34));
      vec3 hVec = normalize(lDir + viewDir);
      float spec = pow(max(dot(normal, hVec), 0.0), 120.0);

      // Electric lime tracing the wave crests + soft bloom falloff
      float slope = length(normal.xz);
      float crest = smoothstep(0.07, 0.40, slope) + smoothstep(0.011, 0.036, hC);
      float softBloom = smoothstep(0.02, 0.28, slope) * 0.25;
      float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.0);

      vec3 col = black;
      col += lime * pcb * (0.09 + 0.13 * centerGlow);
      col += offwhite * spec * 0.72;
      col += lime * (crest * (0.5 + 0.45 * fresnel) + softBloom);

      float vig = smoothstep(0.84, 0.24, length(vUv - 0.5));
      col *= (0.42 + 0.58 * vig);

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const liquidMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 12, 1, 1),
    new THREE.ShaderMaterial({
      uniforms: liquidUniforms,
      vertexShader: liquidVert,
      fragmentShader: liquidFrag,
    })
  );
  liquidMesh.rotation.x = -Math.PI / 2;
  scene.add(liquidMesh);

  // ------------------------------------------------------------------------
  // 4. Detailed 3D Arduino Board Centerpiece with Soft Bloom Lime LEDs
  // ------------------------------------------------------------------------
  function makeGlowTexture() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, "rgba(191, 255, 0, 0.95)");
    g.addColorStop(0.35, "rgba(191, 255, 0, 0.35)");
    g.addColorStop(1, "rgba(191, 255, 0, 0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }
  const glowTex = makeGlowTexture();

  const arduino = new THREE.Group();
  scene.add(arduino);

  const pcbMat = new THREE.MeshStandardMaterial({
    color: 0x0b0b0a,
    roughness: 0.36,
    metalness: 0.28,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf2f2ea,
    roughness: 0.14,
    metalness: 0.95,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x151513,
    roughness: 0.22,
    metalness: 0.85,
  });
  const limeMat = new THREE.MeshBasicMaterial({ color: 0xbfff00 });

  // Main PCB
  arduino.add(new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.12, 2.3), pcbMat));

  // Glowing lime perimeter silkscreen
  const edgeLine = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(3.32, 0.13, 2.32)),
    new THREE.LineBasicMaterial({ color: 0xbfff00, transparent: true, opacity: 0.6 })
  );
  arduino.add(edgeLine);

  // Silver USB-B port
  const usb = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.46, 0.54), chromeMat);
  usb.position.set(-1.38, 0.29, -0.6);
  arduino.add(usb);

  // Black DC barrel power jack
  const jack = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.44, 0.44), darkMetalMat);
  jack.position.set(-1.42, 0.28, 0.66);
  arduino.add(jack);

  // ATmega328P DIP IC + metallic pins
  const mcu = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.18, 0.44), darkMetalMat);
  mcu.position.set(0.36, 0.15, 0.35);
  arduino.add(mcu);

  const pinGeo = new THREE.BoxGeometry(0.04, 0.1, 0.08);
  for (let i = 0; i < 12; i++) {
    const px = -0.25 + i * 0.11;
    const p1 = new THREE.Mesh(pinGeo, chromeMat);
    p1.position.set(px, 0.11, 0.12);
    const p2 = new THREE.Mesh(pinGeo, chromeMat);
    p2.position.set(px, 0.11, 0.58);
    arduino.add(p1, p2);
  }

  // Pin headers (digital & analog)
  const headerTop = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.24, 0.16), darkMetalMat);
  headerTop.position.set(0.3, 0.18, -0.98);
  const headerBot = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.24, 0.16), darkMetalMat);
  headerBot.position.set(0.44, 0.18, 0.98);
  arduino.add(headerTop, headerBot);

  // Crystal oscillator + voltage regulator + reset button
  const crystal = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 12), chromeMat);
  crystal.rotation.z = Math.PI / 2;
  crystal.position.set(-0.56, 0.14, 0.26);
  arduino.add(crystal);

  const cap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.26, 14), chromeMat);
  cap1.position.set(-0.88, 0.19, 0.62);
  const cap2 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.26, 14), chromeMat);
  cap2.position.set(-0.6, 0.19, 0.72);
  arduino.add(cap1, cap2);

  const resetBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.24), chromeMat);
  resetBase.position.set(-1.22, 0.12, -0.96);
  const resetCap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 12), limeMat);
  resetCap.position.set(-1.22, 0.2, -0.96);
  arduino.add(resetBase, resetCap);

  // Fine glowing lime traces
  const traces = [
    [0.95, 0.015, 0.03, -0.1, 0.068, -0.36],
    [1.15, 0.015, 0.03, 0.22, 0.068, -0.6],
    [0.03, 0.015, 0.74, -0.52, 0.068, -0.1],
    [0.03, 0.015, 0.68, 1.22, 0.068, 0.06],
  ];
  for (const [w, h, d, tx, ty, tz] of traces) {
    const tr = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), limeMat);
    tr.position.set(tx, ty, tz);
    arduino.add(tr);
  }

  // Pulsing Lime LEDs + additive soft-bloom glow sprites
  const leds = [];
  const ledCoords = [
    [-0.26, 0.11, -0.64],
    [0.02, 0.11, -0.64],
    [0.3, 0.11, -0.64],
    [1.26, 0.11, -0.54],
  ];
  ledCoords.forEach(([lx, ly, lz], idx) => {
    const lMat = new THREE.MeshBasicMaterial({ color: 0xbfff00, transparent: true, opacity: 0.9 });
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.08), lMat);
    led.position.set(lx, ly, lz);

    const sMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xbfff00,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(sMat);
    sprite.scale.set(0.68, 0.68, 1);
    sprite.position.set(lx, ly + 0.05, lz);

    arduino.add(led, sprite);
    leds.push({ led, sprite, phase: idx * 1.4 });
  });

  arduino.rotation.set(0.24, -0.26, 0.12);
  arduino.position.set(0, 0.62, -0.15);

  // ------------------------------------------------------------------------
  // 5. Glossy Black Liquid Droplets Dripping Off the Arduino Board
  // ------------------------------------------------------------------------
  const dropMat = new THREE.MeshStandardMaterial({
    color: 0x050505,
    roughness: 0.05,
    metalness: 0.92,
    emissive: 0x1e2900,
    emissiveIntensity: 0.45,
  });

  const dropCount = isPhone ? 4 : 9;
  const drops = [];
  const dropGeo = new THREE.SphereGeometry(0.065, 12, 12);

  for (let i = 0; i < dropCount; i++) {
    const mesh = new THREE.Mesh(dropGeo, dropMat);
    mesh.scale.set(0.82, 1.4, 0.82);
    const sx = (Math.random() - 0.5) * 2.5;
    const sz = (Math.random() - 0.5) * 1.5;
    scene.add(mesh);
    drops.push({
      mesh,
      sx,
      sz,
      phase: Math.random() * 2.8,
      speed: 0.5 + Math.random() * 0.32,
      lastImpact: -1,
    });
  }

  // ------------------------------------------------------------------------
  // 6. Pointer Ripples & Smooth Animation Loop
  // ------------------------------------------------------------------------
  let lastRippleTime = 0;
  let tiltX = 0;
  let tiltZ = 0;

  hero.addEventListener("pointermove", (e) => {
    const r = hero.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width;
    const ny = (e.clientY - r.top) / r.height;

    tiltX = (ny - 0.5) * 0.16;
    tiltZ = -(nx - 0.5) * 0.2;

    const now = performance.now();
    if (!reducedMotion && now - lastRippleTime > (isPhone ? 120 : 60)) {
      lastRippleTime = now;
      spawnRipple(nx, 1.0 - ny, 0.9);
      rippleDistortLetters(nx, ny, 0.65);
    }
  });

  window.addEventListener("resize", () => {
    const w = hero.clientWidth || window.innerWidth;
    const h = hero.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  });

  // Pause WebGL rendering cleanly when scrolled below the hero
  let heroVisible = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => {
        heroVisible = entries[0].isIntersecting;
      },
      { threshold: 0.02 }
    ).observe(hero);
  }

  function animate() {
    requestAnimationFrame(animate);
    if (!heroVisible) return;
    const t = clock.getElapsedTime();
    liquidUniforms.uTime.value = t;

    if (!reducedMotion) {
      // Slow, smooth rise & gentle hover of the Arduino board
      arduino.position.y = 0.56 + Math.sin(t * 0.5) * 0.22;
      arduino.rotation.x += (0.24 + tiltX + Math.sin(t * 0.4) * 0.045 - arduino.rotation.x) * 0.045;
      arduino.rotation.z += (0.12 + tiltZ + Math.cos(t * 0.35) * 0.045 - arduino.rotation.z) * 0.045;
      arduino.rotation.y = -0.26 + Math.sin(t * 0.22) * 0.14;

      // Pulse lime LEDs & soft bloom
      leds.forEach(({ led, sprite, phase }) => {
        const v = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.5 + phase));
        led.material.opacity = v;
        sprite.material.opacity = v * 0.72;
        const sc = 0.52 + v * 0.32;
        sprite.scale.set(sc, sc, 1);
      });

      // Animate dripping black liquid droplets
      for (const d of drops) {
        const cycle = (t * d.speed + d.phase) % 1.0;
        const startY = arduino.position.y - 0.1;
        const y = startY * (1.0 - cycle * cycle);
        d.mesh.position.set(d.sx, Math.max(0.02, y), d.sz - 0.1);
        d.mesh.visible = startY > 0.16;

        const iter = Math.floor(t * d.speed + d.phase);
        if (cycle > 0.96 && d.lastImpact !== iter) {
          d.lastImpact = iter;
          spawnRipple(0.5 + d.sx / 18, 0.5 - d.sz / 12, 0.48);
        }
      }
    }

    renderer.render(scene, camera);
  }

  // Gentle opening ripple on load
  setTimeout(() => spawnRipple(0.5, 0.52, 1.0), 320);
  animate();
})();
