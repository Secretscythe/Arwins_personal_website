/* ==========================================================================
   Three.js WebGL Liquid Robotics Hero + Interactive 3D Voxel Particle Arduino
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
  // 1. Pixel-Tile Particle Lettering for Name (5x7 glowing #BFFF00 squares)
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

  const REPEL_RADIUS = isPhone ? 78 : 104;
  const MAX_PUSH = isPhone ? 34 : 48;
  const SPRING_K = 195;
  const DAMPING = 14.5;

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

  // ------------------------------------------------------------------------
  // 2. Three.js WebGL Setup + Soft Shadows + Static Fallback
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
  renderer.shadowMap.enabled = !isPhone;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    40,
    (hero.clientWidth || 1) / (hero.clientHeight || 1),
    0.1,
    60
  );
  camera.position.set(0, 8.6, 2.55);
  camera.lookAt(0, 0.28, -0.08);

  // Strict 3-color lighting: off-white (#F2F2EA) + electric lime (#BFFF00)
  scene.add(new THREE.AmbientLight(0xf2f2ea, 0.34));

  const keyLight = new THREE.DirectionalLight(0xf2f2ea, 1.85);
  keyLight.position.set(3.8, 9.5, 4.4);
  if (!isPhone) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 18;
    const d = 4.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.radius = 4;
    keyLight.shadow.bias = -0.0005;
  }
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(0xbfff00, 3.6, 16, 1.5);
  rimLight.position.set(-3.2, 3.4, -2.4);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0xf2f2ea, 0.45);
  fillLight.position.set(-4.5, 5.0, 3.5);
  scene.add(fillLight);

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

  document.querySelectorAll(".chrome-btn").forEach((btn) => {
    btn.addEventListener("mouseenter", () => {
      const r = btn.getBoundingClientRect();
      const nx = (r.left + r.width / 2) / window.innerWidth;
      const ny = (r.top + r.height / 2) / window.innerHeight;
      spawnRipple(nx, 1.0 - ny, 1.45);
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

      vec3 black = vec3(0.02, 0.02, 0.02);
      vec3 offwhite = vec3(0.949, 0.949, 0.918);
      vec3 lime = vec3(0.749, 1.0, 0.0);

      vec3 lDir = normalize(vec3(0.42, 0.88, 0.34));
      vec3 hVec = normalize(lDir + viewDir);
      float spec = pow(max(dot(normal, hVec), 0.0), 120.0);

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

  // Subtle shadow-catcher plane just above liquid for soft 3D shadow under the voxel Arduino
  if (!isPhone) {
    const shadowCatcher = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 8),
      new THREE.ShadowMaterial({ opacity: 0.45 })
    );
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.y = 0.008;
    shadowCatcher.receiveShadow = true;
    scene.add(shadowCatcher);
  }

  // ------------------------------------------------------------------------
  // 4. Interactive 3D Voxel Particle Arduino Uno (MeshSurfaceSampler-style)
  //    28,000 tiny cubes on desktop/laptop, 11,000 on phones.
  //    Shades of #050505 (black), #F2F2EA (off-white metal/lettering), #BFFF00 (LEDs/traces).
  // ------------------------------------------------------------------------
  const VOXEL_TOTAL = isPhone ? 11000 : 28000;
  const CUBE_SIZE = isPhone ? 0.034 : 0.0245;

  // Area-weighted triangle surface sampler (mirrors Three.js MeshSurfaceSampler)
  function sampleGeometrySurface(geo, matrix, count, outPos, offsetIdx) {
    const posAttr = geo.attributes.position;
    const idxAttr = geo.index;
    const triCount = idxAttr ? idxAttr.count / 3 : posAttr.count / 3;

    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const c = new THREE.Vector3();
    const ab = new THREE.Vector3();
    const ac = new THREE.Vector3();
    const cross = new THREE.Vector3();

    const cdf = new Float32Array(triCount);
    let totalArea = 0;

    for (let i = 0; i < triCount; i++) {
      const i0 = idxAttr ? idxAttr.getX(i * 3) : i * 3;
      const i1 = idxAttr ? idxAttr.getX(i * 3 + 1) : i * 3 + 1;
      const i2 = idxAttr ? idxAttr.getX(i * 3 + 2) : i * 3 + 2;
      a.fromBufferAttribute(posAttr, i0);
      b.fromBufferAttribute(posAttr, i1);
      c.fromBufferAttribute(posAttr, i2);
      ab.subVectors(b, a);
      ac.subVectors(c, a);
      cross.crossVectors(ab, ac);
      totalArea += cross.length() * 0.5;
      cdf[i] = totalArea;
    }

    const pt = new THREE.Vector3();
    for (let s = 0; s < count; s++) {
      const r = Math.random() * totalArea;
      // Binary search triangle by cumulative area
      let lo = 0;
      let hi = triCount - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (cdf[mid] < r) lo = mid + 1;
        else hi = mid;
      }
      const i0 = idxAttr ? idxAttr.getX(lo * 3) : lo * 3;
      const i1 = idxAttr ? idxAttr.getX(lo * 3 + 1) : lo * 3 + 1;
      const i2 = idxAttr ? idxAttr.getX(lo * 3 + 2) : lo * 3 + 2;
      a.fromBufferAttribute(posAttr, i0);
      b.fromBufferAttribute(posAttr, i1);
      c.fromBufferAttribute(posAttr, i2);

      let u = Math.random();
      let v = Math.random();
      if (u + v > 1) {
        u = 1 - u;
        v = 1 - v;
      }
      const w = 1 - u - v;
      pt.set(
        a.x * w + b.x * u + c.x * v,
        a.y * w + b.y * u + c.y * v,
        a.z * w + b.z * u + c.z * v
      ).applyMatrix4(matrix);

      const base = (offsetIdx + s) * 3;
      outPos[base] = pt.x;
      outPos[base + 1] = pt.y;
      outPos[base + 2] = pt.z;
    }
  }

  // Build detailed Arduino Uno sub-parts with explicit small-part cube budgets
  function buildArduinoParts() {
    const parts = [];
    const addPart = (geo, x, y, z, rx, ry, rz, weight, colorHex, isEmissive = 0) => {
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
      m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1));
      parts.push({ geo, matrix: m, weight, colorHex, isEmissive });
    };

    // 1. Main PCB slab (matte dark charcoal)
    addPart(new THREE.BoxGeometry(3.45, 0.12, 2.38), 0, 0, 0, 0, 0, 0, 0.28, 0x161614, 0);
    // Mounting holes rings (off-white metal)
    for (const [hx, hz] of [[-1.5, -1.0], [1.5, -1.0], [1.45, 0.96], [-0.95, 1.0]]) {
      addPart(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 12), hx, 0.005, hz, 0, 0, 0, 0.005, 0xd8d8d0, 0);
    }

    // 2. USB-B Connector (brushed off-white metal + dark interior cavity)
    addPart(new THREE.BoxGeometry(0.76, 0.48, 0.56), -1.42, 0.30, -0.62, 0, 0, 0, 0.09, 0xf2f2ea, 0);
    addPart(new THREE.BoxGeometry(0.12, 0.32, 0.36), -1.78, 0.30, -0.62, 0, 0, 0, 0.015, 0x080807, 0);

    // 3. DC Barrel Power Jack (matte black housing + off-white metal pin)
    addPart(new THREE.BoxGeometry(0.68, 0.46, 0.44), -1.46, 0.29, 0.68, 0, 0, 0, 0.055, 0x0f0f0e, 0);
    addPart(new THREE.CylinderGeometry(0.055, 0.055, 0.22, 10), -1.72, 0.30, 0.68, 0, 0, Math.PI / 2, 0.008, 0xf2f2ea, 0);

    // 4. ATmega328P DIP Microcontroller + 28 metallic legs
    addPart(new THREE.BoxGeometry(1.52, 0.20, 0.44), 0.38, 0.16, 0.36, 0, 0, 0, 0.065, 0x0b0b0a, 0);
    for (let i = 0; i < 14; i++) {
      const px = -0.29 + i * 0.102;
      addPart(new THREE.BoxGeometry(0.042, 0.14, 0.08), px, 0.12, 0.11, 0, 0, 0, 0.0022, 0xf2f2ea, 0);
      addPart(new THREE.BoxGeometry(0.042, 0.14, 0.08), px, 0.12, 0.61, 0, 0, 0, 0.0022, 0xf2f2ea, 0);
    }

    // 5. Digital & Analog Pin Headers (black plastic shrouds + off-white pins)
    addPart(new THREE.BoxGeometry(1.08, 0.30, 0.17), -0.18, 0.21, -1.02, 0, 0, 0, 0.035, 0x10100f, 0);
    addPart(new THREE.BoxGeometry(1.02, 0.30, 0.17), 0.96, 0.21, -1.02, 0, 0, 0, 0.035, 0x10100f, 0);
    addPart(new THREE.BoxGeometry(0.84, 0.30, 0.17), -0.02, 0.21, 1.02, 0, 0, 0, 0.028, 0x10100f, 0);
    addPart(new THREE.BoxGeometry(0.86, 0.30, 0.17), 0.96, 0.21, 1.02, 0, 0, 0, 0.028, 0x10100f, 0);
    // Metallic header sockets/pins along top & bottom rows
    for (let i = 0; i < 16; i++) {
      const hx = -0.66 + i * 0.142;
      addPart(new THREE.BoxGeometry(0.045, 0.06, 0.045), hx, 0.37, -1.02, 0, 0, 0, 0.0014, 0xf2f2ea, 0);
    }
    for (let i = 0; i < 12; i++) {
      const hx = -0.36 + i * 0.156;
      addPart(new THREE.BoxGeometry(0.045, 0.06, 0.045), hx, 0.37, 1.02, 0, 0, 0, 0.0014, 0xf2f2ea, 0);
    }
    // ICSP 2x3 metallic pin header (right edge)
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        addPart(
          new THREE.CylinderGeometry(0.024, 0.024, 0.28, 8),
          1.46 + r * 0.11,
          0.20,
          -0.14 + c * 0.12,
          0, 0, 0,
          0.003,
          0xf2f2ea,
          0
        );
      }
    }

    // 6. Electrolytic Capacitors (2x brushed off-white cans), Crystal, Voltage Regulator, Reset Button
    addPart(new THREE.CylinderGeometry(0.14, 0.14, 0.32, 16), -0.88, 0.22, 0.60, 0, 0, 0, 0.026, 0xf2f2ea, 0);
    addPart(new THREE.CylinderGeometry(0.14, 0.14, 0.32, 16), -0.54, 0.22, 0.72, 0, 0, 0, 0.026, 0xf2f2ea, 0);
    addPart(new THREE.BoxGeometry(0.28, 0.14, 0.24), -1.02, 0.13, 0.26, 0, 0, 0, 0.015, 0x10100f, 0);
    addPart(new THREE.BoxGeometry(0.18, 0.05, 0.16), -1.02, 0.22, 0.26, 0, 0, 0, 0.008, 0xf2f2ea, 0);
    // 16MHz metallic crystal oscillator
    addPart(new THREE.CylinderGeometry(0.085, 0.085, 0.34, 14), -0.56, 0.15, -0.05, 0, 0, Math.PI / 2, 0.018, 0xf2f2ea, 0);
    // ATmega16U2 USB-serial QFN chip
    addPart(new THREE.BoxGeometry(0.32, 0.09, 0.32), -0.78, 0.11, -0.55, 0, Math.PI / 4, 0, 0.014, 0x0b0b0a, 0);
    // Tactile Reset Switch (metallic frame + glowing lime button cap)
    addPart(new THREE.BoxGeometry(0.26, 0.14, 0.26), -1.24, 0.13, -0.98, 0, 0, 0, 0.016, 0xf2f2ea, 0);
    addPart(new THREE.CylinderGeometry(0.075, 0.075, 0.12, 12), -1.24, 0.23, -0.98, 0, 0, 0, 0.012, 0xbfff00, 1);

    // 7. Glowing Electric Lime PCB Traces & Perimeter Bus
    const traceDefs = [
      [3.42, 0.022, 0.032, 0, 0.068, -1.16],
      [3.42, 0.022, 0.032, 0, 0.068, 1.16],
      [0.032, 0.022, 2.34, 1.70, 0.068, 0],
      [1.25, 0.022, 0.032, 0.10, 0.068, -0.40],
      [1.42, 0.022, 0.032, 0.22, 0.068, -0.66],
      [0.032, 0.022, 0.84, -0.44, 0.068, -0.22],
      [0.032, 0.022, 0.78, 1.24, 0.068, 0.05],
      [0.88, 0.022, 0.032, 0.65, 0.068, -0.14],
    ];
    for (const [w, h, d, tx, ty, tz] of traceDefs) {
      addPart(new THREE.BoxGeometry(w, h, d), tx, ty, tz, 0, 0, 0, 0.011, 0xbfff00, 1);
    }

    // 8. Off-white Silkscreen "UNO" Lettering on the PCB
    const unoLetters = ["U", "N", "O"];
    unoLetters.forEach((ch, lIdx) => {
      const grid = FONT_5X7[ch];
      for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          if (grid[r][c] === "1") {
            const lx = 0.05 + lIdx * 0.34 + c * 0.052;
            const lz = -0.34 + r * 0.048;
            addPart(new THREE.BoxGeometry(0.044, 0.022, 0.042), lx, 0.07, lz, 0, 0, 0, 0.001, 0xf2f2ea, 0);
          }
        }
      }
    });

    // 9. Pulsing Electric Lime LEDs (ON, TX, RX, L)
    const ledCoords = [
      [-0.24, 0.12, -0.64],
      [0.04, 0.12, -0.64],
      [0.32, 0.12, -0.64],
      [1.28, 0.12, -0.54],
    ];
    for (const [lx, ly, lz] of ledCoords) {
      addPart(new THREE.BoxGeometry(0.14, 0.10, 0.09), lx, ly, lz, 0, 0, 0, 0.014, 0xbfff00, 1);
    }

    return parts;
  }

  // Build InstancedMesh with custom GPU offset + emissive attribute
  const arduinoGroup = new THREE.Group();
  arduinoGroup.rotation.set(0.24, -0.26, 0.11);
  arduinoGroup.position.set(0, 0.62, -0.14);
  scene.add(arduinoGroup);

  const parts = buildArduinoParts();
  const totalWeight = parts.reduce((sum, p) => sum + p.weight, 0);

  const basePos = new Float32Array(VOXEL_TOTAL * 3);
  const offsets = new Float32Array(VOXEL_TOTAL * 3);
  const vels = new Float32Array(VOXEL_TOTAL * 3);
  const emissiveFlags = new Float32Array(VOXEL_TOTAL);

  const voxelGeo = new THREE.BoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE);
  const offsetAttr = new THREE.InstancedBufferAttribute(offsets, 3);
  offsetAttr.setUsage(THREE.DynamicDrawUsage);
  voxelGeo.setAttribute("aOffset", offsetAttr);

  const emissiveAttr = new THREE.InstancedBufferAttribute(emissiveFlags, 1);
  voxelGeo.setAttribute("aEmissive", emissiveAttr);

  const voxelUniforms = {
    uLedPulse: { value: 1.0 },
  };

  const voxelMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.34,
    metalness: 0.45,
  });

  voxelMat.onBeforeCompile = (shader) => {
    shader.uniforms.uLedPulse = voxelUniforms.uLedPulse;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        attribute vec3 aOffset;
        attribute float aEmissive;
        varying float vEmissive;`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vEmissive = aEmissive;
        transformed += aOffset;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uLedPulse;
        varying float vEmissive;`
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        if (vEmissive > 0.5) {
          totalEmissiveRadiance += vec3(0.749, 1.0, 0.0) * (0.65 + 0.55 * uLedPulse);
        }`
      );
  };

  const voxelMesh = new THREE.InstancedMesh(voxelGeo, voxelMat, VOXEL_TOTAL);
  voxelMesh.castShadow = !isPhone;
  voxelMesh.receiveShadow = !isPhone;

  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  let cursorIdx = 0;

  parts.forEach((part, pIdx) => {
    const isLast = pIdx === parts.length - 1;
    const count = isLast
      ? VOXEL_TOTAL - cursorIdx
      : Math.max(12, Math.round((part.weight / totalWeight) * VOXEL_TOTAL));
    const clamped = Math.min(count, VOXEL_TOTAL - cursorIdx);
    if (clamped <= 0) return;

    sampleGeometrySurface(part.geo, part.matrix, clamped, basePos, cursorIdx);

    tmpColor.setHex(part.colorHex);
    for (let i = 0; i < clamped; i++) {
      const idx = cursorIdx + i;
      const b3 = idx * 3;
      dummy.position.set(basePos[b3], basePos[b3 + 1], basePos[b3 + 2]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      voxelMesh.setMatrixAt(idx, dummy.matrix);

      // Subtle per-cube brightness variation strictly within the 3-color palette
      const shade = part.isEmissive ? 1.0 : 0.88 + Math.random() * 0.2;
      voxelMesh.setColorAt(
        idx,
        new THREE.Color(
          Math.min(1, tmpColor.r * shade),
          Math.min(1, tmpColor.g * shade),
          Math.min(1, tmpColor.b * shade)
        )
      );
      emissiveFlags[idx] = part.isEmissive;
    }
    part.geo.dispose();
    cursorIdx += clamped;
  });

  voxelMesh.instanceMatrix.needsUpdate = true;
  if (voxelMesh.instanceColor) voxelMesh.instanceColor.needsUpdate = true;
  emissiveAttr.needsUpdate = true;
  arduinoGroup.add(voxelMesh);

  // Soft additive bloom glow sprites over the 4 pulsing lime LEDs
  function makeGlowTexture() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, "rgba(191, 255, 0, 0.92)");
    g.addColorStop(0.35, "rgba(191, 255, 0, 0.3)");
    g.addColorStop(1, "rgba(191, 255, 0, 0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }
  const glowTex = makeGlowTexture();
  const ledSprites = [];
  [
    [-0.24, 0.20, -0.64],
    [0.04, 0.20, -0.64],
    [0.32, 0.20, -0.64],
    [1.28, 0.20, -0.54],
  ].forEach(([lx, ly, lz], idx) => {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xbfff00,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sp.scale.set(0.62, 0.62, 1);
    sp.position.set(lx, ly, lz);
    arduinoGroup.add(sp);
    ledSprites.push({ sp, phase: idx * 1.35 });
  });

  // ------------------------------------------------------------------------
  // 5. Glossy Black Liquid Droplets Dripping Off the Arduino
  // ------------------------------------------------------------------------
  const dropMat = new THREE.MeshStandardMaterial({
    color: 0x050505,
    roughness: 0.05,
    metalness: 0.92,
    emissive: 0x1e2900,
    emissiveIntensity: 0.45,
  });

  const dropCount = isPhone ? 4 : 8;
  const drops = [];
  const dropGeo = new THREE.SphereGeometry(0.06, 12, 12);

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
  // 6. 3D Pointer Raycasting & Voxel Spring-Damper Repulsion
  // ------------------------------------------------------------------------
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const boardPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.62);
  const worldHit = new THREE.Vector3();
  const localHit = new THREE.Vector3();
  const invBoardMatrix = new THREE.Matrix4();

  let has3DPointer = false;
  let voxelsActive = false;
  let lastRippleTime = 0;
  let tiltX = 0;
  let tiltZ = 0;

  const VOXEL_RADIUS = isPhone ? 0.72 : 0.88;
  const VOXEL_RADIUS_SQ = VOXEL_RADIUS * VOXEL_RADIUS;
  const VOXEL_MAX_PUSH = isPhone ? 0.42 : 0.58;
  const VOXEL_SPRING = 140;
  const VOXEL_DAMPING = 13.0;

  function update3DPointer(clientX, clientY, triggerLiquid) {
    const r = hero.getBoundingClientRect();
    const nx = (clientX - r.left) / r.width;
    const ny = (clientY - r.top) / r.height;

    tiltX = (ny - 0.5) * 0.14;
    tiltZ = -(nx - 0.5) * 0.18;

    ndc.set(nx * 2 - 1, -(ny * 2 - 1));
    boardPlane.constant = -arduinoGroup.position.y;
    raycaster.setFromCamera(ndc, camera);
    if (raycaster.ray.intersectPlane(boardPlane, worldHit)) {
      arduinoGroup.updateMatrixWorld();
      invBoardMatrix.copy(arduinoGroup.matrixWorld).invert();
      localHit.copy(worldHit).applyMatrix4(invBoardMatrix);
      has3DPointer = true;
      voxelsActive = true;
    }

    if (triggerLiquid) {
      const now = performance.now();
      if (!reducedMotion && now - lastRippleTime > (isPhone ? 120 : 60)) {
        lastRippleTime = now;
        spawnRipple(nx, 1.0 - ny, 0.9);
      }
    }
  }

  function clear3DPointer() {
    has3DPointer = false;
  }

  hero.addEventListener("pointermove", (e) => update3DPointer(e.clientX, e.clientY, true));
  hero.addEventListener("pointerdown", (e) => update3DPointer(e.clientX, e.clientY, true));
  hero.addEventListener("pointerleave", clear3DPointer);
  window.addEventListener("pointerup", clear3DPointer);
  window.addEventListener("pointercancel", clear3DPointer);

  hero.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches[0]) update3DPointer(e.touches[0].clientX, e.touches[0].clientY, true);
    },
    { passive: true }
  );
  hero.addEventListener(
    "touchmove",
    (e) => {
      if (e.touches[0]) update3DPointer(e.touches[0].clientX, e.touches[0].clientY, true);
    },
    { passive: true }
  );
  hero.addEventListener("touchend", clear3DPointer, { passive: true });
  hero.addEventListener("touchcancel", clear3DPointer, { passive: true });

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

  let prevFrameTime = performance.now();

  function stepVoxelPhysics(dt) {
    if (reducedMotion || (!voxelsActive && !has3DPointer)) return;

    const hx = localHit.x;
    const hy = localHit.y;
    const hz = localHit.z;

    let anyMoving = false;

    for (let i = 0; i < VOXEL_TOTAL; i++) {
      const i3 = i * 3;
      let tx = 0;
      let ty = 0;
      let tz = 0;

      if (has3DPointer) {
        const dx = basePos[i3] - hx;
        const dy = basePos[i3 + 1] - hy;
        const dz = basePos[i3 + 2] - hz;
        const distSq = dx * dx + dy * dy + dz * dz;
        if (distSq < VOXEL_RADIUS_SQ) {
          const dist = Math.sqrt(distSq);
          const falloff = 1 - dist / VOXEL_RADIUS;
          const push = falloff * falloff * VOXEL_MAX_PUSH;
          const inv = dist > 0.001 ? 1 / dist : 1;
          tx = dx * inv * push;
          ty = (dy * inv + 0.55) * push; // subtle upward 3D lift
          tz = dz * inv * push;
        }
      }

      const ox = offsets[i3];
      const oy = offsets[i3 + 1];
      const oz = offsets[i3 + 2];
      const vx = vels[i3];
      const vy = vels[i3 + 1];
      const vz = vels[i3 + 2];

      if (tx === 0 && ty === 0 && tz === 0 && ox === 0 && oy === 0 && oz === 0 && vx === 0 && vy === 0 && vz === 0) {
        continue;
      }

      const nvx = vx + ((tx - ox) * VOXEL_SPRING - vx * VOXEL_DAMPING) * dt;
      const nvy = vy + ((ty - oy) * VOXEL_SPRING - vy * VOXEL_DAMPING) * dt;
      const nvz = vz + ((tz - oz) * VOXEL_SPRING - vz * VOXEL_DAMPING) * dt;

      const nox = ox + nvx * dt;
      const noy = oy + nvy * dt;
      const noz = oz + nvz * dt;

      if (
        tx === 0 && ty === 0 && tz === 0 &&
        Math.abs(nox) + Math.abs(noy) + Math.abs(noz) < 0.002 &&
        Math.abs(nvx) + Math.abs(nvy) + Math.abs(nvz) < 0.005
      ) {
        offsets[i3] = offsets[i3 + 1] = offsets[i3 + 2] = 0;
        vels[i3] = vels[i3 + 1] = vels[i3 + 2] = 0;
      } else {
        offsets[i3] = nox;
        offsets[i3 + 1] = noy;
        offsets[i3 + 2] = noz;
        vels[i3] = nvx;
        vels[i3 + 1] = nvy;
        vels[i3 + 2] = nvz;
        anyMoving = true;
      }
    }

    offsetAttr.needsUpdate = true;
    voxelsActive = anyMoving || has3DPointer;
  }

  function animate(now) {
    requestAnimationFrame(animate);
    if (!heroVisible) return;

    const dt = Math.min(0.032, Math.max(0.004, (now - prevFrameTime) / 1000));
    prevFrameTime = now;

    const t = clock.getElapsedTime();
    liquidUniforms.uTime.value = t;

    if (!reducedMotion) {
      // Slow rise & hover of the voxel Arduino out of the black liquid
      arduinoGroup.position.y = 0.56 + Math.sin(t * 0.5) * 0.20;
      arduinoGroup.rotation.x += (0.24 + tiltX + Math.sin(t * 0.4) * 0.04 - arduinoGroup.rotation.x) * 0.045;
      arduinoGroup.rotation.z += (0.11 + tiltZ + Math.cos(t * 0.35) * 0.04 - arduinoGroup.rotation.z) * 0.045;
      arduinoGroup.rotation.y = -0.26 + Math.sin(t * 0.22) * 0.13;

      // Pulse lime LEDs & shader emissive
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.6);
      voxelUniforms.uLedPulse.value = pulse;
      ledSprites.forEach(({ sp, phase }) => {
        const v = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.5 + phase));
        sp.material.opacity = v * 0.68;
        const sc = 0.48 + v * 0.28;
        sp.scale.set(sc, sc, 1);
      });

      // Animate black liquid droplets dripping from board
      for (const d of drops) {
        const cycle = (t * d.speed + d.phase) % 1.0;
        const startY = arduinoGroup.position.y - 0.1;
        const y = startY * (1.0 - cycle * cycle);
        d.mesh.position.set(d.sx, Math.max(0.02, y), d.sz - 0.1);
        d.mesh.visible = startY > 0.16;

        const iter = Math.floor(t * d.speed + d.phase);
        if (cycle > 0.96 && d.lastImpact !== iter) {
          d.lastImpact = iter;
          spawnRipple(0.5 + d.sx / 18, 0.5 - d.sz / 12, 0.48);
        }
      }

      stepVoxelPhysics(dt);
    }

    renderer.render(scene, camera);
  }

  setTimeout(() => spawnRipple(0.5, 0.52, 1.0), 320);
  requestAnimationFrame(animate);
})();
