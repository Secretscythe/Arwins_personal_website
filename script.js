/* ==========================================================================
   Arwin — Infinite Gallery & Smooth Intro ↔ Gallery Navigation
   ========================================================================== */

(function () {
  const projects = Array.isArray(window.PROJECTS) && window.PROJECTS.length
    ? window.PROJECTS
    : [
        {
          title: "Sample Project",
          category: "Work",
          year: "2026",
          description: "Add projects in projects.js to populate this gallery.",
          image: "",
          url: "",
          tone: "espresso",
          pattern: 0,
        },
      ];

  const page = document.getElementById("page");
  const introSection = document.getElementById("intro");
  const gallerySection = document.getElementById("gallery");
  const contactSection = document.getElementById("contact");
  const wall = document.getElementById("wall");
  const modal = document.getElementById("project-modal");
  const modalBody = document.getElementById("modal-body");

  const navAbout = document.getElementById("nav-about");
  const navGallery = document.getElementById("nav-gallery");
  const navContact = document.getElementById("nav-contact");
  const brandBtn = document.getElementById("nav-brand");
  const scrollHint = document.getElementById("scroll-hint");
  const enterGalleryBtn = document.getElementById("enter-gallery-btn");
  const backToIntroBtn = document.getElementById("back-to-intro");
  const goToContactBtn = document.getElementById("go-to-contact");
  const contactBackTopBtn = document.getElementById("contact-back-top");
  const copyEmailBtn = document.getElementById("copy-email-btn");

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const prefersReducedMotion = () => reducedMotionQuery.matches;

  // Smooth section navigation (Intro <-> Gallery <-> Contact)
  function goToIntro() {
    introSection.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
    updateNavState("intro");
  }

  function goToGallery() {
    gallerySection.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
    updateNavState("gallery");
    setTimeout(() => wall.focus({ preventScroll: true }), 250);
  }

  function goToContact() {
    contactSection.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
    updateNavState("contact");
  }

  function updateNavState(active) {
    navAbout.setAttribute("aria-current", active === "intro" ? "true" : "false");
    navGallery.setAttribute("aria-current", active === "gallery" ? "true" : "false");
    navContact.setAttribute("aria-current", active === "contact" ? "true" : "false");
  }

  brandBtn.addEventListener("click", goToIntro);
  navAbout.addEventListener("click", goToIntro);
  navGallery.addEventListener("click", goToGallery);
  navContact.addEventListener("click", goToContact);
  scrollHint.addEventListener("click", goToGallery);
  enterGalleryBtn.addEventListener("click", goToGallery);
  backToIntroBtn.addEventListener("click", goToIntro);
  goToContactBtn.addEventListener("click", goToContact);
  contactBackTopBtn.addEventListener("click", goToIntro);

  if (copyEmailBtn) {
    copyEmailBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText("arwin.racha@gmail.com");
        copyEmailBtn.textContent = "Copied";
        setTimeout(() => {
          copyEmailBtn.textContent = "Copy";
        }, 1600);
      } catch {
        copyEmailBtn.textContent = "arwin.racha@gmail.com";
      }
    });
  }

  page.addEventListener("scroll", () => {
    const top = page.scrollTop;
    const galTop = gallerySection.offsetTop;
    const conTop = contactSection.offsetTop;
    if (top >= conTop - gallerySection.offsetHeight * 0.45) {
      updateNavState("contact");
    } else if (top >= galTop * 0.5) {
      updateNavState("gallery");
    } else {
      updateNavState("intro");
    }
  });

  // Warm editorial placeholder SVG generator (strictly within palette: no pure white/black)
  const TONES = {
    espresso: ["#1c1109", "#382416", "#543823", "#734d32"],
    umber: ["#1a1008", "#322014", "#4d3320", "#69462d"],
    terracotta: ["#21120a", "#3d2415", "#5c3620", "#7c492b"],
    amber: ["#1f1309", "#3b2615", "#593b21", "#78512e"],
  };

  function makePlaceholderSvg(project, seed) {
    const pal = TONES[project.tone] || TONES.espresso;
    const pat = (Number(project.pattern || 0) + seed) % 4;
    const cream = "#ffedd7";
    const line = "#40372e";

    const motifs = [
      `<circle cx="50" cy="48" r="28" fill="${pal[2]}" stroke="${line}" stroke-width="1" stroke-dasharray="3 3"/>
       <circle cx="50" cy="48" r="12" fill="${pal[3]}"/>
       <line x1="12" y1="84" x2="88" y2="84" stroke="${line}" stroke-width="1" stroke-dasharray="3 3"/>`,
      `<rect x="16" y="18" width="68" height="44" rx="6" fill="${pal[2]}" stroke="${line}" stroke-width="1" stroke-dasharray="3 3"/>
       <circle cx="36" cy="40" r="8" fill="${pal[3]}"/>
       <circle cx="64" cy="40" r="8" fill="${pal[3]}"/>
       <rect x="28" y="72" width="44" height="10" rx="5" fill="${pal[1]}"/>`,
      `<path d="M12 86 L44 26 L74 86 Z" fill="${pal[2]}" stroke="${line}" stroke-width="1"/>
       <path d="M42 86 L68 42 L92 86 Z" fill="${pal[3]}"/>
       <circle cx="74" cy="24" r="7" fill="${cream}" fill-opacity="0.22"/>`,
      `<rect x="14" y="16" width="32" height="32" rx="4" fill="${pal[2]}"/>
       <rect x="54" y="16" width="32" height="32" rx="16" fill="${pal[3]}"/>
       <rect x="14" y="56" width="72" height="26" rx="13" fill="${pal[1]}" stroke="${line}" stroke-width="1" stroke-dasharray="3 3"/>`,
    ][pat];

    return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${project.title}">
      <rect width="100" height="100" fill="${pal[0]}"/>
      ${motifs}
    </svg>`;
  }

  function renderMedia(project, seed) {
    if (project.image) {
      return `<img src="${project.image}" alt="${project.title}" loading="lazy">`;
    }
    return makePlaceholderSvg(project, seed);
  }

  // Modal view
  function openModal(project, mediaHtml) {
    const linkBtn = project.url
      ? `<a class="pill-btn" href="${project.url}" target="_blank" rel="noopener noreferrer">Open Project ↗</a>`
      : "";

    modalBody.innerHTML = `
      <div class="modal-media">${mediaHtml}</div>
      <div class="modal-head">
        <h3 class="modal-title">${project.title}</h3>
        <span class="credit-line">${project.category} · ${project.year}</span>
      </div>
      <p class="modal-desc">${project.description}</p>
      <div class="modal-actions">
        ${linkBtn}
        <form method="dialog" style="margin:0">
          <button class="pill-btn pill-btn-ghost" type="submit">Close</button>
        </form>
      </div>
    `;
    modal.showModal();
  }

  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.close();
  });

  // Infinite 2D Wrapping Gallery Engine
  const CW = 264;
  const CH = 304;
  let x = 0;
  let y = 0;
  let vx = 0;
  let vy = 0;
  let tiles = [];
  let cols = 0;
  let rows = 0;
  let down = null;
  let moved = 0;
  let lastTappedEl = null;

  const isTouchDevice = () =>
    window.matchMedia("(hover: none)").matches || "ontouchstart" in window;

  function buildWall() {
    wall.innerHTML = "";
    tiles = [];
    const wallW = wall.clientWidth || window.innerWidth;
    const wallH = wall.clientHeight || window.innerHeight;
    cols = Math.ceil(wallW / CW) + 2;
    rows = Math.ceil(wallH / CH) + 2;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "tile";

        const idx = (r * 5 + c) % 24;
        const project = projects[idx % projects.length];
        const seed = Math.floor(idx / projects.length);
        const w = 196 + (idx % 3) * 18;
        const h = 212 + (idx % 4) * 20;
        const mediaHtml = renderMedia(project, seed);

        el.style.width = `${w}px`;
        el.style.height = `${h}px`;
        el.setAttribute("aria-label", `${project.title} — ${project.category}. Open details.`);
        el.innerHTML = `
          <div class="tile-media">
            ${mediaHtml}
            <div class="tile-overlay">
              <span class="tile-meta">${project.category} · ${project.year}</span>
              <span class="tile-title">${project.title}</span>
              <span class="tile-tap-cue">Open details</span>
            </div>
          </div>
        `;

        el.addEventListener("click", () => {
          if (moved >= 8) return;
          // On touch devices, first tap reveals the title overlay; second tap opens modal
          if (isTouchDevice() && lastTappedEl !== el) {
            if (lastTappedEl) lastTappedEl.classList.remove("is-tapped");
            el.classList.add("is-tapped");
            lastTappedEl = el;
            return;
          }
          openModal(project, mediaHtml);
        });

        wall.append(el);
        tiles.push({
          el,
          c,
          r,
          dx: (CW - w) / 2,
          dy: (CH - h) / 2 + (c % 2) * 68,
        });
      }
    }
    draw();
  }

  const wrap = (n, m) => ((n % m) + m) % m;

  function draw() {
    for (const t of tiles) {
      const px = wrap(t.c * CW + x + CW, cols * CW) - CW + t.dx;
      const py = wrap(t.r * CH + y + CH, rows * CH) - CH + t.dy;
      t.el.style.transform = `translate3d(${px}px, ${py}px, 0)`;
    }
  }

  function move(dx, dy) {
    x += dx;
    y += dy;
    draw();
  }

  wall.addEventListener("pointerdown", (e) => {
    down = { x: e.clientX, y: e.clientY };
    moved = 0;
    vx = 0;
    vy = 0;
  });

  window.addEventListener("pointermove", (e) => {
    if (!down) return;
    vx = e.clientX - down.x;
    vy = e.clientY - down.y;
    moved += Math.abs(vx) + Math.abs(vy);
    down = { x: e.clientX, y: e.clientY };
    move(vx, vy);
  });

  function releasePointer() {
    if (!down) return;
    down = null;
    if (!prefersReducedMotion()) {
      requestAnimationFrame(glide);
    }
  }

  function glide() {
    if (down || prefersReducedMotion() || Math.abs(vx) + Math.abs(vy) < 0.5) return;
    vx *= 0.93;
    vy *= 0.93;
    move(vx, vy);
    requestAnimationFrame(glide);
  }

  window.addEventListener("pointerup", releasePointer);
  window.addEventListener("pointercancel", releasePointer);

  // Wheel pans the gallery once snapped into view; scrolling up returns to Intro,
  // scrolling down past the gallery depth moves smoothly to Contact
  let wheelDepth = 0;
  const MAX_WHEEL_DEPTH = 360;
  let sectionLock = false;

  function lockTransition() {
    sectionLock = true;
    setTimeout(() => {
      sectionLock = false;
    }, 550);
  }

  wall.addEventListener(
    "wheel",
    (e) => {
      const galTop = gallerySection.offsetTop;
      const inGallery =
        page.scrollTop >= galTop - 8 &&
        page.scrollTop <= galTop + 8;
      if (!inGallery || sectionLock) return;

      const mostlyVertical = Math.abs(e.deltaY) >= Math.abs(e.deltaX);

      if (mostlyVertical && e.deltaY < 0) {
        if (wheelDepth <= 0) {
          lockTransition();
          goToIntro();
          return;
        }
        wheelDepth = Math.max(0, wheelDepth + e.deltaY);
      } else if (mostlyVertical && e.deltaY > 0) {
        if (wheelDepth >= MAX_WHEEL_DEPTH) {
          lockTransition();
          goToContact();
          return;
        }
        wheelDepth = Math.min(MAX_WHEEL_DEPTH, wheelDepth + e.deltaY);
      }

      e.preventDefault();
      move(-e.deltaX, -e.deltaY);
    },
    { passive: false }
  );

  // Sync wheelDepth when entering gallery from Intro (0) or from Contact (MAX_WHEEL_DEPTH)
  page.addEventListener("scroll", () => {
    const top = page.scrollTop;
    const galTop = gallerySection.offsetTop;
    const conTop = contactSection.offsetTop;
    if (top < galTop * 0.5) {
      wheelDepth = 0;
    } else if (top > (galTop + conTop) * 0.5) {
      wheelDepth = MAX_WHEEL_DEPTH;
    }
  });

  // Keyboard navigation inside gallery (Arrow keys pan, Home returns to Intro)
  wall.addEventListener("keydown", (e) => {
    if (e.key === "Home") {
      e.preventDefault();
      goToIntro();
      return;
    }
    const step = 88;
    const dirs = {
      ArrowLeft: [step, 0],
      ArrowRight: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const d = dirs[e.key];
    if (d) {
      e.preventDefault();
      moved = 0;
      move(d[0], d[1]);
    }
  });

  wall.addEventListener("scroll", () => {
    wall.scrollTop = 0;
    wall.scrollLeft = 0;
  });

  window.addEventListener("resize", buildWall);
  buildWall();
})();
