"""Streamlit wrapper for Arwin's Robotics Portfolio (Three.js + PixelFX)."""

from __future__ import annotations

import base64
import mimetypes
import re
from pathlib import Path

import streamlit as st
import streamlit.components.v1 as components

st.set_page_config(
    page_title="Arwin — Robotics Portfolio",
    page_icon="favicon.png",
    layout="wide",
    initial_sidebar_state="collapsed",
)

st.markdown(
    """
    <style>
    html, body, .stApp, [data-testid="stAppViewContainer"], [data-testid="stMain"] {
        background: #050505 !important;
        overflow: hidden !important;
        height: 100vh !important;
    }
    header[data-testid="stHeader"],
    #MainMenu,
    footer {
        display: none !important;
    }
    .block-container,
    [data-testid="stMainBlockContainer"] {
        max-width: 100% !important;
        width: 100% !important;
        padding: 0 !important;
        margin: 0 !important;
    }
    iframe[title="streamlit_components_v1.html"],
    [data-testid="stCustomComponentV1"] iframe {
        width: 100vw !important;
        max-width: 100% !important;
        height: 100vh !important;
        border: none !important;
        display: block !important;
    }
    </style>
    """,
    unsafe_allow_html=True,
)

ROOT = Path(__file__).resolve().parent


def _to_data_uri(path: Path) -> str:
    mime, _ = mimetypes.guess_type(path.name)
    mime = mime or "application/octet-stream"
    b64 = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{mime};base64,{b64}"


def _inline_local_images(text: str) -> str:
    """Inline any local ./assets/... or favicon.png image paths as data URIs."""
    def repl(match: re.Match[str]) -> str:
        rel = match.group(1)
        candidate = (ROOT / rel.lstrip("./")).resolve()
        if candidate.exists() and candidate.is_file() and ROOT in candidate.parents:
            return _to_data_uri(candidate)
        return match.group(0)

    return re.sub(r"(\.?/?(?:assets/[^\s\"'<>]+|favicon\.png))", repl, text)


html_text = (ROOT / "index.html").read_text(encoding="utf-8")
css_text = (ROOT / "styles.css").read_text(encoding="utf-8")
pixelfx_bundle = (ROOT / "pixelfx.bundle.js").read_text(encoding="utf-8")
projects_js = _inline_local_images((ROOT / "projects.js").read_text(encoding="utf-8"))
pixelfx_layer_js = (ROOT / "pixelfx-layer.js").read_text(encoding="utf-8")
hero_webgl_js = (ROOT / "hero-webgl.js").read_text(encoding="utf-8")
script_js = (ROOT / "script.js").read_text(encoding="utf-8")

inlined = (
    _inline_local_images(html_text)
    .replace('<link rel="stylesheet" href="./styles.css" />', f"<style>\n{css_text}\n</style>")
    .replace('<script src="./pixelfx.bundle.js"></script>', f"<script>\n{pixelfx_bundle}\n</script>")
    .replace('<script src="./projects.js"></script>', f"<script>\n{projects_js}\n</script>")
    .replace('<script src="./pixelfx-layer.js"></script>', f"<script>\n{pixelfx_layer_js}\n</script>")
    .replace('<script src="./hero-webgl.js"></script>', f"<script>\n{hero_webgl_js}\n</script>")
    .replace('<script src="./script.js"></script>', f"<script>\n{script_js}\n</script>")
)

components.html(inlined, height=900, scrolling=False)
