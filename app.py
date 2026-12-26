"""Streamlit wrapper for the MedLoop static website."""

from __future__ import annotations

import base64
from pathlib import Path

import streamlit as st
import streamlit.components.v1 as components

st.set_page_config(
    page_title="MedLoop — Medicine Waste Reduction",
    page_icon="logo_mark.svg",
    layout="wide",
    initial_sidebar_state="collapsed",
)

# Hide Streamlit chrome so the site fills the viewport cleanly
st.markdown(
    """
    <style>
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
js_text = (ROOT / "script.js").read_text(encoding="utf-8")
svg_b64 = base64.b64encode((ROOT / "logo_mark.svg").read_bytes()).decode("ascii")
svg_data_uri = f"data:image/svg+xml;base64,{svg_b64}"

# Inline CSS, JS, and SVG logo so everything renders reliably inside Streamlit's iframe
inlined = (
    html_text
    .replace('<link rel="stylesheet" href="./styles.css" />', f"<style>\n{css_text}\n</style>")
    .replace('<script src="./script.js"></script>', f"<script>\n{js_text}\n</script>")
    .replace("./logo_mark.svg", svg_data_uri)
)

components.html(inlined, height=900, scrolling=True)
