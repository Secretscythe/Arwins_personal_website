# Arwin — Personal Website

Warm dark editorial personal website with a full-screen Intro (floating 3D Arduino robotics centerpiece) and an endless 2D Infinite Gallery.

## Structure
- `index.html` — Fixed minimal nav (`About`, `Gallery`, `Contact`), Intro page, Infinite Gallery page, and project modal.
- `styles.css` — Warm dark editorial theme (`#100904`, `#ffedd7`, `#382416`, `#40372e`, `#dc5000`), `Inter` typography, responsive phone rules, and `prefers-reduced-motion` support.
- `projects.js` — Single data file for adding or editing gallery projects.
- `script.js` — Smooth Intro ↔ Gallery transitions, infinite 2D wrapping gallery with drag/swipe/scroll/keyboard momentum, hover/tap titles, and modal viewer.
- `assets/robot.png` — 3D Arduino robotics centerpiece (with automatic SVG fallback if missing).
- `app.py` — Streamlit Community Cloud wrapper.
