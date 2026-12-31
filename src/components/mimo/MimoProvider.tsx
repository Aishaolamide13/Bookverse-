"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { stopSpeaking } from "@/lib/speech";
import {
  MIMO_CONTEXT,
  contextMessage,
  isMimoHiddenPath,
  stateForPath,
  timeGreeting,
  type MimoConfig,
  type MimoState,
} from "@/lib/mimoShared";
import { MimoCtx, type MimoBubble, type MimoContextValue, type MimoUser, type MimoRoleGroup } from "./MimoContext";
import { MimoAssistant } from "./MimoAssistant";
import { MimoOnboarding } from "./MimoOnboarding";
import { groupForRole } from "@/lib/mimoHelp";

const LS_HIDDEN = "mimo:hidden";
const LS_VOICE = "mimo:voice";
const LS_SEED = "mimo:seed";
const SS_WELCOME = "mimo:welcome-played";
const SS_TOUR = "mimo:tour-done";

function safeGet(store: Storage | undefined, key: string): string | null {
  try {
    return store ? store.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeSet(store: Storage | undefined, key: string, value: string): void {
  try {
    store?.setItem(key, value);
  } catch {
    // Storage can be blocked in private mode. Mimo still works.
  }
}

export function MimoProvider({
  config: serverConfig,
  user: serverUser,
  children,
}: {
  config: MimoConfig;
  user: MimoUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "/";
  const [config, setConfig] = useState(serverConfig);
  const [user, setUser] = useState<MimoUser>(serverUser);
  const [prefs, setPrefs] = useState<Record<string, unknown>>(serverUser?.prefs ?? {});
  const [mounted, setMounted] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [paused, setPaused] = useState(false);
  const [open, setOpen] = useState(false);
  const [voiceOn, setVoiceOnState] = useState(false);
  const [bubble, setBubble] = useState<MimoBubble | null>(null);
  const [tourOpen, setTourOpen] = useState(false);

  const baseState = stateForPath(pathname);
  const [state, setState] = useState<MimoState>(baseState);
  const baseRef = useRef<MimoState>(baseState);
  baseRef.current = baseState;
  const timerRef = useRef<number | null>(null);
  const bubbleTimerRef = useRef<number | null>(null);
  const configRef = useRef(config);
  configRef.current = config;
  const userRef = useRef(user);
  userRef.current = user;
  const hiddenRef = useRef(hidden);
  hiddenRef.current = hidden;
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;

  const hiddenPath = isMimoHiddenPath(pathname);
  const active = config.enabled && !hiddenPath && (Boolean(user) || config.settings.showPublicPages);
  const activeRef = useRef(active);
  activeRef.current = active;

  const roleGroup: MimoRoleGroup = groupForRole(user?.roles ?? [], user?.primaryRole ?? "reader");

  // Server props change after router.refresh (login, admin save, profile edit).
  useEffect(() => {
    setConfig(serverConfig);
  }, [serverConfig]);
  useEffect(() => {
    setUser(serverUser);
    setPrefs(serverUser?.prefs ?? {});
  }, [serverUser]);

  // Mount flag avoids a flash of the widget before local preferences are read.
  useEffect(() => {
    setMounted(true);
    setHidden(safeGet(window.localStorage, LS_HIDDEN) === "1");
    const voiceStored = safeGet(window.localStorage, LS_VOICE);
    if (voiceStored === "1" || voiceStored === "0") {
      setVoiceOnState(voiceStored === "1");
    } else if (userRef.current) {
      setVoiceOnState(Boolean(prefsRef.current.voice ?? serverConfig.settings.voiceDefault));
    }
  }, [serverConfig.settings.voiceDefault]);

  // When a user signs in, pick up their saved voice preference.
  useEffect(() => {
    if (!serverUser) return;
    const voiceStored = safeGet(window.localStorage, LS_VOICE);
    if (voiceStored === null) setVoiceOnState(Boolean(serverUser.prefs.voice ?? configRef.current.settings.voiceDefault));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverUser?.id]);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const playState = useCallback(
    (next: MimoState, ms?: number) => {
      clearTimer();
      setState(next);
      if (ms && ms > 0) {
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          setState(baseRef.current);
        }, ms);
      }
    },
    [clearTimer],
  );

  const dismissBubble = useCallback(() => {
    if (bubbleTimerRef.current !== null) {
      window.clearTimeout(bubbleTimerRef.current);
      bubbleTimerRef.current = null;
    }
    setBubble(null);
  }, []);

  const showBubble = useCallback(
    (text: string, stateForIcon: MimoState = "explaining", durationMs?: number) => {
      if (!text) return;
      if (bubbleTimerRef.current !== null) window.clearTimeout(bubbleTimerRef.current);
      setBubble({ text, key: Date.now(), state: stateForIcon });
      bubbleTimerRef.current = window.setTimeout(
        () => {
          bubbleTimerRef.current = null;
          setBubble(null);
        },
        durationMs ?? Math.max(3000, configRef.current.settings.bubbleSeconds * 1000),
      );
    },
    [],
  );

  const nextSeed = useCallback((): number => {
    const current = Number(safeGet(window.localStorage, LS_SEED) || "0");
    const next = Number.isFinite(current) ? current + 1 : 1;
    safeSet(window.localStorage, LS_SEED, String(next));
    if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
      const arr = new Uint32Array(1);
      window.crypto.getRandomValues(arr);
      return next + (arr[0] % 997);
    }
    return next;
  }, []);

  const savePrefs = useCallback((patch: Record<string, unknown>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
    if (!userRef.current) return;
    fetch("/api/mimo/prefs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
      keepalive: true,
    }).catch(() => {
      // Local state already holds the preference for this visit.
    });
  }, []);

  const setVoiceOn = useCallback(
    (value: boolean) => {
      setVoiceOnState(value);
      safeSet(window.localStorage, LS_VOICE, value ? "1" : "0");
      if (!value) stopSpeaking();
      savePrefs({ voice: value });
    },
    [savePrefs],
  );

  const hideMimo = useCallback(() => {
    setHidden(true);
    safeSet(window.localStorage, LS_HIDDEN, "1");
    setOpen(false);
    setTourOpen(false);
    dismissBubble();
    stopSpeaking();
  }, [dismissBubble]);

  const unhideMimo = useCallback(() => {
    setHidden(false);
    safeSet(window.localStorage, LS_HIDDEN, "0");
  }, []);

  const react = useCallback(
    (event: string, vars: Record<string, string> = {}) => {
      if (!activeRef.current) return;
      if (event === "idle" || event === "done" || event === "stop_thinking") {
        clearTimer();
        setState(baseRef.current);
        return;
      }
      const meta = MIMO_CONTEXT.find((item) => item.key === event);
      if (!meta) return;
      const seed = nextSeed();
      const text = contextMessage(
        configRef.current,
        event,
        { firstName: userRef.current?.firstName, ...vars },
        seed,
      );
      const duration = event === "thinking" ? 60000 : Math.max(5000, configRef.current.settings.bubbleSeconds * 1000);
      showBubble(text, meta.state, event === "thinking" ? 6000 : duration);
      playState(meta.state, event === "thinking" ? 60000 : meta.state === "celebration" || meta.state === "error" || meta.state === "welcome" ? 3800 : 6000);
    },
    [clearTimer, nextSeed, playState, showBubble],
  );

  const reactRef = useRef(react);
  reactRef.current = react;

  // Page changes reset the natural animation state.
  useEffect(() => {
    clearTimer();
    setState(stateForPath(pathname));
    setOpen(false);
  }, [pathname, clearTimer]);

  // Pause idle animations while the tab is in the background.
  useEffect(() => {
    const update = () => setPaused(document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  // App events (book uploaded, sale, errors) and the settings visibility switch.
  useEffect(() => {
    const onEvent = (raw: Event) => {
      const detail = (raw as CustomEvent<{ event?: string; vars?: Record<string, string> }>).detail;
      if (detail?.event) reactRef.current(detail.event, detail.vars || {});
    };
    const onVisibility = (raw: Event) => {
      const detail = (raw as CustomEvent<{ hidden?: boolean }>).detail;
      if (detail?.hidden) hideMimo();
      else unhideMimo();
    };
    window.addEventListener("mimo:event", onEvent);
    window.addEventListener("mimo:visibility", onVisibility);
    return () => {
      window.removeEventListener("mimo:event", onEvent);
      window.removeEventListener("mimo:visibility", onVisibility);
    };
  }, [hideMimo, unhideMimo]);

  // Welcome animation: once per browser session.
  useEffect(() => {
    if (!mounted || !active) return;
    if (safeGet(window.sessionStorage, SS_WELCOME) === "1") return;
    safeSet(window.sessionStorage, SS_WELCOME, "1");
    playState("welcome", 3200);
  }, [mounted, active, playState]);

  // Greeting speech bubble: once per route per session, time based, rotating lines.
  useEffect(() => {
    if (!mounted || !active || !config.settings.greetingBubble) return;
    const key = `mimo:bubble:${pathname}`;
    if (safeGet(window.sessionStorage, key) === "1") return;
    safeSet(window.sessionStorage, key, "1");
    const delay = pathname === "/" ? 3200 : 1500;
    const timer = window.setTimeout(() => {
      if (document.hidden || !activeRef.current) return;
      const seed = nextSeed();
      const text = timeGreeting(configRef.current, {
        firstName: userRef.current?.firstName,
        hour: new Date().getHours(),
        seed,
      });
      showBubble(text, "welcome", Math.max(4000, configRef.current.settings.bubbleSeconds * 1000));
      playState("welcome", 2800);
    }, delay);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, mounted, active]);

  // Guided onboarding for signed-in users who have not finished it yet.
  useEffect(() => {
    if (!mounted || !active || !user || hidden) {
      setTourOpen(false);
      return;
    }
    if (pathname.startsWith("/admin") || pathname.startsWith("/read/")) return;
    if (prefsRef.current.onboardingDone === true) return;
    if (safeGet(window.sessionStorage, SS_TOUR) === "1") return;
    if (!pathname.startsWith("/dashboard")) return;
    const timer = window.setTimeout(() => setTourOpen(true), 1100);
    return () => window.clearTimeout(timer);
  }, [mounted, active, user, hidden, pathname]);

  const finishTour = useCallback(
    (intent?: string) => {
      setTourOpen(false);
      safeSet(window.sessionStorage, SS_TOUR, "1");
      savePrefs({ onboardingDone: true, ...(intent ? { intent } : {}) });
      setState(baseRef.current);
      dismissBubble();
    },
    [dismissBubble, savePrefs],
  );

  // Stop audio when Mimo unmounts.
  useEffect(() => () => stopSpeaking(), []);

  const value = useMemo<MimoContextValue>(() => {
    const mergedUser: MimoUser = user ? { ...user, prefs } : null;
    return {
      config,
      user: mergedUser,
      state,
      paused,
      hidden,
      open,
      voiceOn,
      bubble,
      roleGroup,
      playState,
      react,
      showBubble,
      dismissBubble,
      setOpen,
      hideMimo,
      unhideMimo,
      setVoiceOn,
      savePrefs,
    };
  }, [
    config,
    user,
    prefs,
    state,
    paused,
    hidden,
    open,
    voiceOn,
    bubble,
    roleGroup,
    playState,
    react,
    showBubble,
    dismissBubble,
    hideMimo,
    unhideMimo,
    setVoiceOn,
    savePrefs,
  ]);

  return (
    <MimoCtx.Provider value={value}>
      {children}
      {mounted && active && !hidden && <MimoAssistant />}
      {mounted && tourOpen && active && !hidden && <MimoOnboarding onDone={finishTour} />}
    </MimoCtx.Provider>
  );
}
