"""Streamlit wrapper for Arwin's WebGL Robotics Portfolio."""

from __future__ import annotations

from pathlib import Path

import streamlit as st
import streamlit.components.v1 as components

st.set_page_config(
    page_title="Arwin — Robotics & Software Portfolio",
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
html_text = (ROOT / "index.html").read_text(encoding="utf-8")
css_text = (ROOT / "styles.css").read_text(encoding="utf-8")
projects_js = (ROOT / "projects.js").read_text(encoding="utf-8")
hero_webgl_js = (ROOT / "hero-webgl.js").read_text(encoding="utf-8")
script_js = (ROOT / "script.js").read_text(encoding="utf-8")

inlined = (
    html_text
    .replace('<link rel="stylesheet" href="./styles.css" />', f"<style>\n{css_text}\n</style>")
    .replace('<script src="./projects.js"></script>', f"<script>\n{projects_js}\n</script>")
    .replace('<script src="./hero-webgl.js"></script>', f"<script>\n{hero_webgl_js}\n</script>")
    .replace('<script src="./script.js"></script>', f"<script>\n{script_js}\n</script>")
)

components.html(inlined, height=900, scrolling=False)
