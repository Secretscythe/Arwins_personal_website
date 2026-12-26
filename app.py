"""Streamlit wrapper for Arwin's Infinite Portfolio Gallery."""

from __future__ import annotations

from pathlib import Path

import streamlit as st
import streamlit.components.v1 as components

st.set_page_config(
    page_title="Arwin — Infinite Portfolio Gallery",
    page_icon="favicon.png",
    layout="wide",
    initial_sidebar_state="collapsed",
)

st.markdown(
    """
    <style>
    html, body, .stApp, [data-testid="stAppViewContainer"], [data-testid="stMain"] {
        background: #000000 !important;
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

html_text = (Path(__file__).resolve().parent / "index.html").read_text(encoding="utf-8")
components.html(html_text, height=900, scrolling=False)
