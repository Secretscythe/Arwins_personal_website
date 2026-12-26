"""Streamlit wrapper for Arwin's Personal Website."""

from __future__ import annotations

import base64
from pathlib import Path

import streamlit as st
import streamlit.components.v1 as components

st.set_page_config(
    page_title="Arwin — Personal Website",
    page_icon="favicon.png",
    layout="wide",
    initial_sidebar_state="collapsed",
)

st.markdown(
    """
    <style>
    html, body, .stApp, [data-testid="stAppViewContainer"], [data-testid="stMain"] {
        background: #100904 !important;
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
script_js = (ROOT / "script.js").read_text(encoding="utf-8")

inlined = (
    html_text
    .replace('<link rel="stylesheet" href="./styles.css" />', f"<style>\n{css_text}\n</style>")
    .replace('<script src="./projects.js"></script>', f"<script>\n{projects_js}\n</script>")
    .replace('<script src="./script.js"></script>', f"<script>\n{script_js}\n</script>")
)

robot_path = ROOT / "assets" / "robot.png"
if robot_path.exists():
    b64 = base64.b64encode(robot_path.read_bytes()).decode("ascii")
    inlined = inlined.replace("./assets/robot.png", f"data:image/png;base64,{b64}")

components.html(inlined, height=900, scrolling=False)
