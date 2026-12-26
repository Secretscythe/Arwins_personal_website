/* ==========================================================================
   Three.js WebGL Robotics Hero:
   - Top-down glossy black liquid tank with custom GLSL interactive ripples
   - Electric lime (#BFFF00) crest lighting + faint glowing PCB grid beneath
   - Detailed 3D Arduino board rising gently out of the liquid with black
     liquid droplets dripping off it and pulsing lime LEDs
   ========================================================================== */

(function () {
  const hero = document.getElementById("hero");
  const canvas = document.getElementById("webgl-canvas");
  if (!hero || !canvas) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isPhone = window.innerWidth <= 768;

  if (typeof window.THREE === "undefined") {
    hero.classList.add("no-webgl");
    window.triggerLiquidRipple = () => {};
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
    window.triggerLiquidRipple = () => {};
    return;
  }

  const maxDpr = isPhone ? 1.25 : 1.75;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.setSize(hero.clientWidth, hero.clientHeight, false);
  renderer.setClearColor(0x050505, 1);

  const scene = new THREE.Scene();

  // Slightly angled top-down camera looking into the shallow tank
  const camera = new THREE.PerspectiveCamera(
    42,
    (hero.clientWidth || 1) / (hero.clientHeight || 1),
    0.1,
    60
  );
  camera.position.set(0, 8.6, 2.35);
  camera.lookAt(0, 0.25, 0);

  // Subtle studio lighting for the 3D Arduino board (lime + cool white rim only)
  const ambient = new THREE.AmbientLight(0x1b1e16, 1.3);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xf4f7ec, 1.6);
  keyLight.position.set(4, 9, 5);
  scene.add(keyLight);

  const limeRim = new THREE.PointLight(0xbfff00, 3.4, 16, 1.6);
  limeRim.position.set(-3.2, 3.2, -2.0);
  scene.add(limeRim);

  const limeUnder = new THREE.PointLight(0xbfff00, 2.2, 10, 1.8);
  limeUnder.position.set(0, 0.6, 0.4);
  scene.add(limeUnder);

  // ------------------------------------------------------------------------
  // Interactive Ripple Ring Buffer (passed into GLSL liquid shader)
  // ------------------------------------------------------------------------
  const MAX_RIPPLES = isPhone ? 10 : 18;
  const rippleData = [];
  for (let i = 0; i < MAX_RIPPLES; i++) {
    rippleData.push(new THREE.Vector4(0, 0, -100, 0)); // xy = uv, z = startTime, w = strength
  }
  let rippleIndex = 0;
  const clock = new THREE.Clock();

  function addRipple(uvX, uvY, strength = 1.0) {
    if (reducedMotion) return;
    const t = clock.getElapsedTime();
    rippleData[rippleIndex].set(uvX, uvY, t, strength);
    rippleIndex = (rippleIndex + 1) % MAX_RIPPLES;
  }

  window.triggerLiquidRipple = (normX, normY, strength = 1.1) => {
    addRipple(normX, 1.0 - normY, strength);
    if (typeof window.nudgePixelTitle === "function") {
      window.nudgePixelTitle(normX, normY, strength);
    }
  };

  // ------------------------------------------------------------------------
  // Glossy Black Liquid Tank with Glowing Lime Circuit-Board Grid Beneath
  // ------------------------------------------------------------------------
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

    // Evaluate liquid height & gradient from ambient waves + interactive ripples
    float waveHeight(vec2 uv) {
      float t = uReduced > 0.5 ? 0.0 : uTime;
      float h = 0.0;
      // Slow organic tank swells
      h += sin(uv.x * 13.0 + t * 0.75) * 0.008;
      h += cos(uv.y * 11.0 - t * 0.62) * 0.008;
      h += sin((uv.x + uv.y) * 9.0 + t * 0.48) * 0.006;

      for (int i = 0; i < ${MAX_RIPPLES}; i++) {
        vec4 rp = uRipples[i];
        float age = t - rp.z;
        if (age > 0.0 && age < 4.5 && rp.w > 0.0) {
          float dist = distance(uv, rp.xy);
          float radius = age * 0.34;
          float band = exp(-pow((dist - radius) * 14.0, 2.0));
          float decay = exp(-age * 1.15) * rp.w;
          h += sin((dist - radius) * 46.0) * band * decay * 0.045;
        }
      }
      return h;
    }

    // Faint glowing electric-lime PCB circuit grid beneath the liquid
    float circuitGrid(vec2 p) {
      vec2 g = p * 22.0;
      vec2 cell = fract(g);
      vec2 id = floor(g);

      // Major & minor PCB trace lines
      float lineX = smoothstep(0.04, 0.0, abs(cell.x - 0.5));
      float lineY = smoothstep(0.04, 0.0, abs(cell.y - 0.5));
      float grid = max(lineX, lineY) * 0.35;

      // Occasional glowing PCB vias / solder pads
      float hash = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453);
      float pad = smoothstep(0.14, 0.06, length(cell - 0.5)) * step(0.76, hash);

      // Subtle animated signal pulse along traces
      float pulse = 0.65 + 0.35 * sin(uTime * 1.4 + id.x * 0.7 + id.y * 0.5);
      return (grid + pad * 0.9) * pulse;
    }

    void main() {
      float eps = 0.0035;
      float hC = waveHeight(vUv);
      float hX = waveHeight(vUv + vec2(eps, 0.0));
      float hY = waveHeight(vUv + vec2(0.0, eps));

      vec3 normal = normalize(vec3((hC - hX) * 28.0, 1.0, (hC - hY) * 28.0));
      vec3 viewDir = normalize(cameraPosition - vWorldPos);

      // Refracted PCB grid beneath the glossy black oil
      vec2 refrUv = vUv + normal.xz * 0.025;
      float pcb = circuitGrid(refrUv);
      float radialFade = 1.0 - smoothstep(0.18, 0.62, length(vUv - 0.5));

      vec3 lime = vec3(0.749, 1.0, 0.0); // #BFFF00
      vec3 baseBlack = vec3(0.02, 0.022, 0.018);

      // Sharp glossy specular reflection
      vec3 lightDir1 = normalize(vec3(0.45, 0.85, 0.35));
      vec3 halfVec1 = normalize(lightDir1 + viewDir);
      float specSharp = pow(max(dot(normal, halfVec1), 0.0), 110.0);

      // Electric lime light tracing the wave crests
      float slope = length(normal.xz);
      float crest = smoothstep(0.08, 0.42, slope) + smoothstep(0.012, 0.038, hC);
      float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.0);

      vec3 col = baseBlack;
      col += lime * pcb * (0.11 + 0.14 * radialFade);
      col += vec3(0.85, 0.92, 0.78) * specSharp * 0.75;
      col += lime * crest * (0.48 + 0.5 * fresnel);

      // Soft dark vignette at tank edges
      float vig = smoothstep(0.82, 0.25, length(vUv - 0.5));
      col *= (0.42 + 0.58 * vig);

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const liquidPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 12, 1, 1),
    new THREE.ShaderMaterial({
      uniforms: liquidUniforms,
      vertexShader: liquidVert,
      fragmentShader: liquidFrag,
    })
  );
  liquidPlane.rotation.x = -Math.PI / 2;
  liquidPlane.position.y = 0;
  scene.add(liquidPlane);

  // ------------------------------------------------------------------------
  // Detailed 3D Arduino Board Centerpiece Rising Out of the Liquid
  // ------------------------------------------------------------------------
  const arduinoGroup = new THREE.Group();
  scene.add(arduinoGroup);

  const pcbMat = new THREE.MeshStandardMaterial({
    color: 0x0d100a,
    roughness: 0.38,
    metalness: 0.25,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd0d4cc,
    roughness: 0.16,
    metalness: 0.95,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x161814,
    roughness: 0.22,
    metalness: 0.85,
  });
  const limeTraceMat = new THREE.MeshBasicMaterial({ color: 0xbfff00 });

  // Main PCB board
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 2.25), pcbMat);
  arduinoGroup.add(pcb);

  // Glowing lime edge trace around PCB perimeter
  const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(3.22, 0.13, 2.27));
  const edgeLine = new THREE.LineSegments(
    edgeGeo,
    new THREE.LineBasicMaterial({ color: 0xbfff00, transparent: true, opacity: 0.55 })
  );
  arduinoGroup.add(edgeLine);

  // Silver USB-B connector (left top)
  const usb = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.52), chromeMat);
  usb.position.set(-1.35, 0.28, -0.58);
  arduinoGroup.add(usb);

  // Black DC barrel power jack (left bottom)
  const jack = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.42), darkMetalMat);
  jack.position.set(-1.38, 0.27, 0.65);
  arduinoGroup.add(jack);

  // ATmega328P DIP microcontroller IC (center-right)
  const mcu = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.18, 0.42), darkMetalMat);
  mcu.position.set(0.35, 0.15, 0.34);
  arduinoGroup.add(mcu);

  // Metallic IC pins along both sides of the MCU
  const pinGeo = new THREE.BoxGeometry(0.04, 0.1, 0.08);
  for (let i = 0; i < 12; i++) {
    const px = -0.25 + i * 0.11;
    const p1 = new THREE.Mesh(pinGeo, chromeMat);
    p1.position.set(px, 0.11, 0.12);
    const p2 = new THREE.Mesh(pinGeo, chromeMat);
    p2.position.set(px, 0.11, 0.56);
    arduinoGroup.add(p1, p2);
  }

  // Top & bottom female pin headers
  const headerTop = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.24, 0.16), darkMetalMat);
  headerTop.position.set(0.28, 0.18, -0.96);
  const headerBot = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.24, 0.16), darkMetalMat);
  headerBot.position.set(0.42, 0.18, 0.96);
  arduinoGroup.add(headerTop, headerBot);

  // Crystal oscillator + tactile reset button
  const crystal = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.28, 12), chromeMat);
  crystal.rotation.z = Math.PI / 2;
  crystal.position.set(-0.55, 0.14, 0.25);
  arduinoGroup.add(crystal);

  const resetBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.22), chromeMat);
  resetBase.position.set(-1.2, 0.12, -0.95);
  const resetCap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 12), limeTraceMat);
  resetCap.position.set(-1.2, 0.2, -0.95);
  arduinoGroup.add(resetBase, resetCap);

  // Fine glowing lime traces on top of PCB
  const traceSpecs = [
    [0.9, 0.015, 0.03, -0.1, 0.068, -0.35],
    [1.1, 0.015, 0.03, 0.2, 0.068, -0.58],
    [0.03, 0.015, 0.72, -0.52, 0.068, -0.1],
    [0.03, 0.015, 0.65, 1.18, 0.068, 0.05],
  ];
  for (const [w, h, d, tx, ty, tz] of traceSpecs) {
    const tr = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), limeTraceMat);
    tr.position.set(tx, ty, tz);
    arduinoGroup.add(tr);
  }

  // Pulsing Electric Lime LEDs (ON, TX, RX, L)
  const ledMeshes = [];
  const ledPositions = [
    [-0.25, 0.11, -0.62],
    [0.02, 0.11, -0.62],
    [0.29, 0.11, -0.62],
    [1.24, 0.11, -0.52],
  ];
  ledPositions.forEach(([lx, ly, lz], idx) => {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xbfff00,
      transparent: true,
      opacity: 0.9,
    });
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.08), mat);
    led.position.set(lx, ly, lz);
    arduinoGroup.add(led);
    ledMeshes.push({ mesh: led, phase: idx * 1.35 });
  });

  // Initial pose (tilted gently like it's rising from the black liquid)
  arduinoGroup.rotation.set(0.24, -0.28, 0.12);
  arduinoGroup.position.set(0, 0.62, -0.2);

  // ------------------------------------------------------------------------
  // Glossy Black Liquid Droplets Dripping Off the Arduino Board
  // ------------------------------------------------------------------------
  const dropMat = new THREE.MeshStandardMaterial({
    color: 0x070806,
    roughness: 0.06,
    metalness: 0.9,
    emissive: 0x263300,
    emissiveIntensity: 0.4,
  });

  const dropCount = isPhone ? 4 : 8;
  const drops = [];
  const dropGeo = new THREE.SphereGeometry(0.065, 12, 12);

  for (let i = 0; i < dropCount; i++) {
    const mesh = new THREE.Mesh(dropGeo, dropMat);
    mesh.scale.set(0.85, 1.35, 0.85);
    const sx = (Math.random() - 0.5) * 2.4;
    const sz = (Math.random() - 0.5) * 1.5;
    scene.add(mesh);
    drops.push({
      mesh,
      sx,
      sz,
      phase: Math.random() * 2.6,
      speed: 0.55 + Math.random() * 0.35,
    });
  }

  // ------------------------------------------------------------------------
  // Pointer Interaction (Mouse Move Ripples + Subtle Parallax)
  // ------------------------------------------------------------------------
  let lastPointerRipple = 0;
  let targetTiltX = 0;
  let targetTiltZ = 0;

  hero.addEventListener("pointermove", (e) => {
    const rect = hero.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;

    targetTiltX = (ny - 0.5) * 0.18;
    targetTiltZ = -(nx - 0.5) * 0.22;

    const now = performance.now();
    if (!reducedMotion && now - lastPointerRipple > (isPhone ? 120 : 65)) {
      lastPointerRipple = now;
      addRipple(nx, 1.0 - ny, 0.85);
      if (typeof window.nudgePixelTitle === "function") {
        window.nudgePixelTitle(nx, ny, 0.55);
      }
    }
  });

  // Resize handler
  function onResize() {
    const w = hero.clientWidth || window.innerWidth;
    const h = hero.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  window.addEventListener("resize", onResize);

  // ------------------------------------------------------------------------
  // Render Loop (Pauses cleanly when hero is scrolled out of view)
  // ------------------------------------------------------------------------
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
      // Slow rise & hover of the 3D Arduino board out of the tank
      const rise = 0.56 + Math.sin(t * 0.55) * 0.22;
      arduinoGroup.position.y = rise;
      arduinoGroup.rotation.x += (0.24 + targetTiltX + Math.sin(t * 0.42) * 0.05 - arduinoGroup.rotation.x) * 0.05;
      arduinoGroup.rotation.z += (0.12 + targetTiltZ + Math.cos(t * 0.38) * 0.05 - arduinoGroup.rotation.z) * 0.05;
      arduinoGroup.rotation.y = -0.28 + Math.sin(t * 0.25) * 0.14;

      // Pulse lime LEDs
      ledMeshes.forEach(({ mesh, phase }) => {
        mesh.material.opacity = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.8 + phase));
      });

      // Animate black liquid droplets dripping from board into the tank
      for (const d of drops) {
        const cycle = (t * d.speed + d.phase) % 1.0;
        const startY = arduinoGroup.position.y - 0.1;
        const y = startY * (1.0 - cycle * cycle);
        d.mesh.position.set(d.sx, Math.max(0.02, y), d.sz - 0.15);
        d.mesh.visible = startY > 0.18;
        if (cycle > 0.96 && d.lastImpact !== Math.floor(t * d.speed + d.phase)) {
          d.lastImpact = Math.floor(t * d.speed + d.phase);
          addRipple(0.5 + d.sx / 18, 0.5 - d.sz / 12, 0.45);
        }
      }
    }

    renderer.render(scene, camera);
  }

  // Trigger one gentle welcome ripple on load
  setTimeout(() => addRipple(0.5, 0.52, 0.95), 350);
  animate();
})();
