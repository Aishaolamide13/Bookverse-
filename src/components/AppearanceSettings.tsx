"use client";

import { useEffect, useState } from "react";
import { DEFAULT_FONT, DEFAULT_THEME, FONT_PAIRS, FONT_STORAGE_KEY, THEMES, THEME_STORAGE_KEY, isFontId, isThemeId } from "@/lib/themes";
import { Icon } from "./Icon";
import { setMimoHidden } from "./mimo/MimoContext";

export function AppearanceSettings() {
  const [theme, setTheme] = useState(DEFAULT_THEME);
  const [font, setFont] = useState(DEFAULT_FONT);
  const [ready, setReady] = useState(false);
  const [mimoHidden, setMimoHiddenState] = useState(false);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      const savedFont = localStorage.getItem(FONT_STORAGE_KEY);
      if (isThemeId(savedTheme)) setTheme(savedTheme);
      if (isFontId(savedFont)) setFont(savedFont);
    } catch {
      // Private mode may block storage. Defaults still work.
    }
    try {
      setMimoHiddenState(localStorage.getItem("mimo:hidden") === "1");
    } catch {
      setMimoHiddenState(false);
    }
    setReady(true);
  }, []);

  function toggleMimo(show: boolean) {
    setMimoHiddenState(!show);
    try {
      localStorage.setItem("mimo:hidden", show ? "0" : "1");
    } catch {
      // The toggle still works for this visit.
    }
    setMimoHidden(!show);
  }

  function applyTheme(id: string) {
    setTheme(id);
    applyAndSave(THEME_STORAGE_KEY, id);
  }

  function applyFont(id: string) {
    setFont(id);
    applyAndSave(FONT_STORAGE_KEY, id);
  }

  return (
    <div className="stack" style={{ gap: 26 }}>
      <section className="card card-pad stack" style={{ gap: 14 }}>
        <div>
          <h2 style={{ fontSize: 22 }}>App colours</h2>
          <p className="hint" style={{ marginTop: 4 }}>Pick one of twelve themes. The change shows at once and stays on this device.</p>
        </div>
        <div className="theme-grid" role="radiogroup" aria-label="Colour theme">
          {THEMES.map((item) => {
            const active = theme === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => applyTheme(item.id)}
                className={`theme-card ${active ? "active" : ""}`}
              >
                <span className="theme-swatch" aria-hidden="true">
                  <i style={{ background: item.swatch[0] }} />
                  <i style={{ background: item.swatch[1] }} />
                  <i style={{ background: item.swatch[2] }} />
                </span>
                <span className="theme-name">{item.name}</span>
                <span className="tiny muted">{item.mode === "dark" ? "Evening" : "Daylight"}</span>
                {active && <span className="theme-tick" aria-hidden="true"><Icon name="check" size={12} /></span>}
              </button>
            );
          })}
        </div>
        {ready && theme !== DEFAULT_THEME && (
          <button type="button" className="btn btn-ghost btn-sm" style={{ alignSelf: "flex-start" }} onClick={() => applyTheme(DEFAULT_THEME)}>
            Reset to Cream &amp; Espresso
          </button>
        )}
      </section>

      <section className="card card-pad stack" style={{ gap: 14 }}>
        <div>
          <h2 style={{ fontSize: 22 }}>Fonts</h2>
          <p className="hint" style={{ marginTop: 4 }}>Each choice sets a heading font and a reading font. Text stays easy to read on phones.</p>
        </div>
        <div className="stack" style={{ gap: 10 }} role="radiogroup" aria-label="Font pair">
          {FONT_PAIRS.map((pair) => {
            const active = font === pair.id;
            return (
              <button
                key={pair.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => applyFont(pair.id)}
                className={`font-card ${active ? "active" : ""}`}
              >
                <span className={`font-preview font-preview-${pair.id}`} aria-hidden="true">
                  <b>Aa</b>
                  <em>The quiet page</em>
                </span>
                <span className="stack" style={{ gap: 2, minWidth: 0, textAlign: "left" }}>
                  <b style={{ fontSize: 14 }}>{pair.name}</b>
                  <span className="tiny muted">{pair.note}</span>
                </span>
                {active && <span className="theme-tick" aria-hidden="true"><Icon name="check" size={12} /></span>}
              </button>
            );
          })}
        </div>
        {ready && font !== DEFAULT_FONT && (
          <button type="button" className="btn btn-ghost btn-sm" style={{ alignSelf: "flex-start" }} onClick={() => applyFont(DEFAULT_FONT)}>
            Reset to Fraunces &amp; Inter
          </button>
        )}
      </section>

      <section className="card card-pad stack" style={{ gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 22 }}>Mimo assistant</h2>
          <p className="hint" style={{ marginTop: 4 }}>
            Mimo is the small helper in the corner. Hide it when you want a quiet screen. You can bring it back here at any time.
          </p>
        </div>
        <div className="row wrap" style={{ gap: 8 }}>
          <button type="button" className={`tag ${!mimoHidden ? "" : "tag-plain"}`} style={{ cursor: "pointer" }} onClick={() => toggleMimo(true)} aria-pressed={!mimoHidden}>
            Show Mimo
          </button>
          <button type="button" className={`tag ${mimoHidden ? "" : "tag-plain"}`} style={{ cursor: "pointer" }} onClick={() => toggleMimo(false)} aria-pressed={mimoHidden}>
            Hide Mimo
          </button>
        </div>
      </section>
    </div>
  );
}

function applyAndSave(key: string, value: string) {
  const root = document.documentElement;
  if (key === THEME_STORAGE_KEY) {
    const info = THEMES.find((t) => t.id === value);
    root.setAttribute("data-theme", value);
    root.setAttribute("data-dark", info?.mode === "dark" ? "true" : "false");
  } else {
    root.setAttribute("data-font", value);
  }
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked. The theme still applies for this visit.
  }
}
