/* ==========================================================================
   Section Navigation, Infinite 2D Gallery & Contact Fallbacks
   Strict 3-color palette: #050505, #F2F2EA, #FF6A1F
   ========================================================================== */

(function () {
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const prefersReducedMotion = () => reducedMotionQuery.matches;

  const page = document.getElementById("page");
  const heroSection = document.getElementById("hero");
  const aboutSection = document.getElementById("about");
  const gallerySection = document.getElementById("gallery");
  const contactSection = document.getElementById("contact");
  const wall = document.getElementById("wall");
  const modal = document.getElementById("project-modal");
  const modalBody = document.getElementById("modal-body");

  function scrollToSection(el, withWipe = false) {
    if (!el) return;
    if (withWipe && window.PFX && typeof window.PFX.playSectionWipe === "function") {
      window.PFX.playSectionWipe();
    }
    el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }

  document.querySelectorAll("[data-nav-target]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-nav-target");
      const target = document.getElementById(id);
      scrollToSection(target, true);
      if (id === "gallery" && wall) {
        setTimeout(() => wall.focus({ preventScroll: true }), 280);
      }
    });
  });

  // Copy Email with iframe-safe fallback + PixelFX burst
  const copyEmailBtn = document.getElementById("copy-email-btn");
  const copyFallbackInput = document.getElementById("copy-fallback-input");

  if (copyEmailBtn) {
    copyEmailBtn.addEventListener("click", async () => {
      const email = "arwin.racha@gmail.com";
      let copied = false;

      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(email);
          copied = true;
        } catch {
          copied = false;
        }
      }

      if (!copied && copyFallbackInput) {
        try {
          copyFallbackInput.hidden = false;
          copyFallbackInput.select();
          copyFallbackInput.setSelectionRange(0, email.length);
          copied = document.execCommand("copy");
          if (copied) copyFallbackInput.hidden = true;
        } catch {
          copied = false;
        }
      }

      if (window.PFX && typeof window.PFX.playCopyBurst === "function") {
        window.PFX.playCopyBurst(copyEmailBtn);
      }

      if (copied) {
        copyEmailBtn.textContent = "Copied";
        setTimeout(() => {
          copyEmailBtn.textContent = "Copy";
        }, 1600);
      } else if (copyFallbackInput) {
        copyFallbackInput.hidden = false;
        copyFallbackInput.focus();
        copyFallbackInput.select();
        copyEmailBtn.textContent = "Select & Copy";
      }
    });
  }

  // Infinite 2D Wrapping Project Gallery (strictly #050505 / #F2F2EA / #FF6A1F)
  const projects = Array.isArray(window.PROJECTS) && window.PROJECTS.length
    ? window.PROJECTS
    : [
        {
          title: "Project 01",
          category: "Robotics",
          status: "In progress",
          description: "[Placeholder] Add projects in projects.js.",
          image: "",
          url: "",
          pattern: 0,
        },
      ];

  function makePlaceholderSvg(project, seed) {
    const pat = (Number(project.pattern || 0) + seed) % 4;
    const black = "#050505";
    const s1 = "#110e0d";
    const s2 = "#1d1714";
    const edge = "rgba(242,242,234,0.2)";
    const orange = "#ff6a1f";

    const motifs = [
      `<circle cx="50" cy="48" r="28" fill="${s1}" stroke="${edge}" stroke-width="1" stroke-dasharray="3 3"/>
       <circle cx="50" cy="48" r="10" fill="${s2}" stroke="${orange}" stroke-width="1"/>
       <line x1="12" y1="84" x2="88" y2="84" stroke="${edge}" stroke-width="1" stroke-dasharray="3 3"/>`,
      `<rect x="16" y="18" width="68" height="44" rx="6" fill="${s1}" stroke="${edge}" stroke-width="1"/>
       <circle cx="36" cy="40" r="7" fill="${s2}" stroke="${orange}" stroke-width="1"/>
       <circle cx="64" cy="40" r="7" fill="${s2}" stroke="${orange}" stroke-width="1"/>
       <rect x="28" y="72" width="44" height="8" rx="4" fill="${s2}"/>`,
      `<path d="M12 86 L44 26 L74 86 Z" fill="${s1}" stroke="${edge}" stroke-width="1"/>
       <path d="M42 86 L68 42 L92 86 Z" fill="${s2}"/>
       <circle cx="74" cy="24" r="5" fill="${orange}"/>`,
      `<rect x="14" y="16" width="32" height="32" rx="4" fill="${s1}" stroke="${edge}" stroke-width="1"/>
       <rect x="54" y="16" width="32" height="32" rx="16" fill="${s2}" stroke="${orange}" stroke-width="0.9"/>
       <rect x="14" y="56" width="72" height="24" rx="12" fill="${s1}" stroke="${edge}" stroke-width="1" stroke-dasharray="3 3"/>`,
    ][pat];

    return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${project.title}">
      <rect width="100" height="100" fill="${black}"/>
      ${motifs}
    </svg>`;
  }

  function renderMedia(project, seed) {
    if (project.image) {
      return `<img src="${project.image}" alt="${project.title}" loading="lazy">`;
    }
    return makePlaceholderSvg(project, seed);
  }

  function openModal(project, mediaHtml) {
    // Hide repo link cleanly if url is empty
    const hasUrl = Boolean(project.url && project.url.trim());
    const linkBtn = hasUrl
      ? `<a class="pill-btn pill-btn-accent" href="${project.url}" target="_blank" rel="noopener noreferrer">Open Repo ↗</a>`
      : "";
    const statusLabel = project.status ? ` · ${project.status}` : "";

    modalBody.innerHTML = `
      <div class="modal-media">${mediaHtml}</div>
      <div class="modal-head">
        <h3 class="modal-title">${project.title}</h3>
        <span class="mono-label">${project.category}${statusLabel}</span>
      </div>
      <p class="modal-desc">${project.description}</p>
      <div class="modal-actions">
        ${linkBtn}
        <form method="dialog" style="margin:0">
          <button class="pill-btn" type="submit">Close</button>
        </form>
      </div>
    `;
    if (typeof modal.showModal === "function") {
      modal.showModal();
    } else {
      modal.setAttribute("open", "");
    }
  }

  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.close();
    });
  }

  const CW = 264;
  const CH = 304;
  let x = 0, y = 0, vx = 0, vy = 0;
  let tiles = [], cols = 0, rows = 0;
  let down = null, moved = 0, lastTappedEl = null;

  const isTouchDevice = () =>
    window.matchMedia("(hover: none)").matches || "ontouchstart" in window;

  function buildWall() {
    if (!wall) return;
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
        const badgeHtml = project.status
          ? `<span class="tile-status-badge">${project.status}</span>`
          : "";

        el.style.width = `${w}px`;
        el.style.height = `${h}px`;
        el.setAttribute("aria-label", `${project.title} — ${project.category}. Open details.`);
        el.innerHTML = `
          <div class="tile-media">
            ${mediaHtml}
            ${badgeHtml}
            <div class="tile-overlay">
              <span class="tile-meta">${project.category}</span>
              <span class="tile-title">${project.title}</span>
              <span class="tile-cue">Tap to view</span>
            </div>
          </div>
        `;

        el.addEventListener("click", () => {
          if (moved >= 8) return;
          if (isTouchDevice() && lastTappedEl !== el) {
            if (lastTappedEl) lastTappedEl.classList.remove("is-tapped");
            el.classList.add("is-tapped");
            lastTappedEl = el;
            return;
          }
          openModal(project, mediaHtml);
        });

        wall.append(el);
        tiles.push({ el, c, r, dx: (CW - w) / 2, dy: (CH - h) / 2 + (c % 2) * 68 });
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

  if (wall) {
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

    // Bidirectional wheel exit: up returns to About, down moves to Contact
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
          page.scrollTop >= galTop - 12 &&
          page.scrollTop <= galTop + 12;
        if (!inGallery || sectionLock) return;

        const mostlyVertical = Math.abs(e.deltaY) >= Math.abs(e.deltaX);

        if (mostlyVertical && e.deltaY < 0) {
          if (wheelDepth <= 0) {
            lockTransition();
            scrollToSection(aboutSection, true);
            return;
          }
          wheelDepth = Math.max(0, wheelDepth + e.deltaY);
        } else if (mostlyVertical && e.deltaY > 0) {
          if (wheelDepth >= MAX_WHEEL_DEPTH) {
            lockTransition();
            scrollToSection(contactSection, true);
            return;
          }
          wheelDepth = Math.min(MAX_WHEEL_DEPTH, wheelDepth + e.deltaY);
        }

        e.preventDefault();
        move(-e.deltaX, -e.deltaY);
      },
      { passive: false }
    );

    page.addEventListener("scroll", () => {
      const top = page.scrollTop;
      const galTop = gallerySection.offsetTop;
      const conTop = contactSection.offsetTop;
      if (top < galTop - 40) {
        wheelDepth = 0;
      } else if (top > (galTop + conTop) * 0.5) {
        wheelDepth = MAX_WHEEL_DEPTH;
      }
    });

    wall.addEventListener("keydown", (e) => {
      if (e.key === "Home") {
        e.preventDefault();
        scrollToSection(heroSection, true);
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
  }
})();
