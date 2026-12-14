"use client";

import Link from "next/link";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { useLocale } from "@/components/GalleryShell";
import {
  applyShowcaseDom,
  clearShowcaseOverlay,
  getServerShowcase,
  getShowcase,
  pressShowcase,
  rememberShowcaseScroll,
  setShowcaseDevice,
  setShowcasePane,
  subscribeShowcase,
  toggleShowcaseZoom,
} from "@/lib/showcase";
import { renderShowcaseScreen } from "@/lib/showcase-screen";

const moodKeys = ["excited", "focused", "idle", "shy", "resting", "confused"];
const emoteKeys = ["excited", "hmmmm", "happy", "shy", "sleep", "confuse"];

function subscribeNarrow(onStoreChange: () => void) {
  const query = window.matchMedia("(max-width: 999px)");
  query.addEventListener("change", onStoreChange);
  return () => query.removeEventListener("change", onStoreChange);
}

function readNarrow() {
  return window.matchMedia("(max-width: 999px)").matches;
}

export function HomeShowcase() {
  const { locale, t } = useLocale();
  const state = useSyncExternalStore(subscribeShowcase, getShowcase, getServerShowcase);
  const narrow = useSyncExternalStore(subscribeNarrow, readNarrow, () => false);
  const mobile = state.device ? state.device === "phone" : narrow;
  const rootRef = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef<string | null>(null);
  const pendingEscape = useRef<string | null>(null);
  const pendingPane = useRef(false);
  const pendingZoom = useRef(false);
  const html = renderShowcaseScreen(state, mobile, (zh, english) => (locale === "en" ? english : zh));
  const mood = moodKeys[state.mood] ?? moodKeys[1];
  const emote = emoteKeys[state.mood] ?? emoteKeys[1];

  useEffect(() => {
    const query = window.matchMedia("(max-width: 999px)");
    const onChange = () => setShowcaseDevice("");
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    function onScroll(event: Event) {
      const node = event.target;
      if (!(node instanceof HTMLElement) || !node.matches(".railPanel:not([hidden]) .railScroll")) return;
      rememberShowcaseScroll(root);
    }
    root?.addEventListener("scroll", onScroll, true);
    return () => root?.removeEventListener("scroll", onScroll, true);
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const current = getShowcase();
      const target = event.target;
      const onPane = target instanceof Element && Boolean(target.closest("[data-pane]"));
      if ((!current.overlay || current.overlay === "daySheet") && onPane) {
        const keys: Record<string, 0 | 1> = {
          ArrowLeft: current.railPane === 0 ? 1 : 0,
          ArrowRight: current.railPane === 0 ? 1 : 0,
          Home: 0,
          End: 1,
        };
        if (event.key in keys) {
          event.preventDefault();
          rememberShowcaseScroll(rootRef.current);
          pendingPane.current = true;
          setShowcasePane(keys[event.key]);
          return;
        }
      }
      if (!current.overlay) return;
      if (event.key === "Escape") {
        pendingEscape.current = current.overlay;
        clearShowcaseOverlay();
      }
      if (event.key === "Tab") {
        const host = rootRef.current;
        if (!host) return;
        const items = Array.from(
          host.querySelectorAll<HTMLElement>(".pop button:not([hidden]), .pop input, .pop a, .pop [tabindex='0']"),
        ).filter((item) => item.tabIndex >= 0 && item.getClientRects().length > 0);
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (document.activeElement === (event.shiftKey ? first : last)) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        }
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    applyShowcaseDom(root);
    if (pendingEscape.current) {
      const old = pendingEscape.current;
      pendingEscape.current = null;
      root.querySelector<HTMLElement>(`[data-tour="${old}"]`)?.focus({ preventScroll: true });
    } else if (pendingPane.current) {
      pendingPane.current = false;
      root.querySelector<HTMLElement>(`#railTab${state.railPane}`)?.focus({ preventScroll: true });
    } else if (pendingFocus.current) {
      const plan = pendingFocus.current;
      pendingFocus.current = null;
      const target =
        plan === "day-task"
          ? root.querySelector<HTMLElement>(".daySheet .taskrow") ||
            root.querySelector<HTMLElement>(".daySheet .undoRow button") ||
            root.querySelector<HTMLElement>(".daySheet .goBoard")
          : plan === "rail-task"
            ? root.querySelector<HTMLElement>(".railPanel:not([hidden]) .taskrow") ||
              root.querySelector<HTMLElement>(".railPanel:not([hidden]) .undoRow button") ||
              root.querySelector<HTMLElement>("#railTab1")
            : plan.startsWith("sheet:")
              ? root.querySelector<HTMLElement>(`[data-tour="${plan.slice(6)}"]`) ||
                root.querySelector<HTMLElement>(".main4 button")
              : plan.startsWith("portrait:")
                ? root.querySelector<HTMLElement>(`.pop [data-tour="${plan.slice(9)}"]`) ||
                  root.querySelector<HTMLElement>(".pop button")
                : plan === "portrait-back"
                  ? root.querySelector<HTMLElement>('[data-tour="portrait"]')
                  : plan === "overlay"
                    ? root.querySelector<HTMLElement>("#findDemo") || root.querySelector<HTMLElement>(".pop button")
                    : plan === "head"
                      ? root.querySelector<HTMLElement>(".main4 .head button")
                      : root.querySelector<HTMLElement>(`[data-tour="${plan.slice(7)}"]`) ||
                        root.querySelector<HTMLElement>(".choose button") ||
                        root.querySelector<HTMLElement>(".main4 button");
      target?.focus({ preventScroll: true });
    }
    if (pendingZoom.current) {
      pendingZoom.current = false;
      const stage = root.querySelector<HTMLElement>(".stage");
      if (stage) {
        stage.scrollLeft = state.large ? Math.max(0, (stage.scrollWidth - stage.clientWidth) / 2) : 0;
      }
    }
  }, [state]);

  function onClick(event: React.MouseEvent<HTMLDivElement>) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    rememberShowcaseScroll(rootRef.current);
    if (target.closest("#zoom4")) {
      pendingZoom.current = true;
      toggleShowcaseZoom();
      return;
    }
    const pane = target.closest<HTMLElement>("[data-pane]");
    if (pane) {
      const next = Number(pane.dataset.pane);
      if (next === 0 || next === 1) {
        pendingPane.current = true;
        setShowcasePane(next);
      }
      return;
    }
    if (target.closest(".menuSheet a, .whoSheet a")) {
      clearShowcaseOverlay();
      return;
    }
    const view = target.closest<HTMLElement>("[data-view]");
    if (view) {
      const next = view.dataset.view;
      if (next === "wide" || next === "phone") setShowcaseDevice(next);
      return;
    }
    const button = target.closest<HTMLElement>("[data-tour]");
    if (!button) {
      if (target.matches(".scrim")) clearShowcaseOverlay();
      return;
    }
    const action = button.dataset.tour || "";
    const previous = getShowcase().overlay;
    const keyboard = event.detail === 0;
    const inRail = Boolean(button.closest(".railPanel"));
    if (action === "language") {
      clearShowcaseOverlay();
      document.getElementById("lang")?.click();
      return;
    }
    pressShowcase(action);
    const next = getShowcase();
    const taskAction = action === "task" || action === "proof" || action === "restoreTask";
    if (next.overlay === "daySheet" && taskAction) {
      if (keyboard) pendingFocus.current = "day-task";
      return;
    }
    if (previous === "daySheet" || previous === "menuSheet" || previous === "whoSheet") {
      if (keyboard) pendingFocus.current = `sheet:${previous}`;
      return;
    }
    if (!next.overlay && keyboard && taskAction && next.railPane === 1 && inRail) {
      pendingFocus.current = "rail-task";
      return;
    }
    if (keyboard || next.overlay === "portrait" || previous === "portrait") {
      pendingFocus.current =
        next.overlay === "portrait"
          ? `portrait:${action}`
          : previous === "portrait"
            ? "portrait-back"
            : next.overlay
              ? "overlay"
              : previous
                ? "head"
                : `action:${action}`;
    }
  }

  function onInput(event: React.FormEvent<HTMLDivElement>) {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || target.id !== "findDemo") return;
    const query = target.value.trim().toLowerCase();
    target.parentElement?.querySelectorAll<HTMLElement>(".navitem").forEach((item) => {
      item.hidden = !(item.textContent || "").toLowerCase().includes(query);
    });
  }

  return (
    <div ref={rootRef} onClick={onClick} onInput={onInput}>
      <section className="feature" id="tour">
        <div className="wrap">
          <div className="tourintro">
            <small>{t.showcase.tourKicker}</small>
            <h2>{t.showcase.tourTitle}</h2>
            <p>{t.showcase.tourLede}</p>
          </div>
          <div id="tourWindow" className={`${mobile ? "phone" : ""}${state.large ? " large" : ""}`.trim()}>
            <div className="tourbar">
              <div role="group" aria-label="預覽裝置 / Device">
                <button type="button" data-view="wide" aria-pressed={!mobile}>
                  {t.showcase.desktop}
                </button>
                <button type="button" data-view="phone" aria-pressed={mobile}>
                  {t.showcase.mobile}
                </button>
              </div>
              <button type="button" data-tour="reset">
                ↻　{t.showcase.reset}
              </button>
            </div>
            <button type="button" id="zoom4">
              <span>{state.large ? t.showcase.zoomOut : t.showcase.zoomIn}</span>
            </button>
            <div className="stage">
              <div id="screen2" dangerouslySetInnerHTML={{ __html: html }} />
            </div>
          </div>
          <p className="muted2" style={{ marginTop: 14 }}>
            {t.showcase.tourNote}
          </p>
        </div>
      </section>
      <section className="feature" id="character">
        <div className="wrap person2">
          <div className="illustration" id="art2">
            {/* eslint-disable-next-line @next/next/no-img-element -- mood art is a local webp */}
            <img src={`/ui/show/${state.look}-moods-${mood}.webp`} alt="" />
            {/* eslint-disable-next-line @next/next/no-img-element -- sticker art is a local webp */}
            <img className="stamp" src={`/ui/show/${state.look}-emotes-${emote}.webp`} alt="" />
          </div>
          <div>
            <small>{t.showcase.charKicker}</small>
            <h2>{t.showcase.charTitle}</h2>
            <p>{t.showcase.charLede}</p>
            <h4>{t.showcase.chooseLook}</h4>
            <div className="personaBtns" id="looks2">
              {t.showcase.looks.map((name, index) => (
                <button key={name} type="button" data-tour={`look${index}`} aria-pressed={state.look === index}>
                  {name}
                </button>
              ))}
            </div>
            <h4>{t.showcase.previewMoods}</h4>
            <div className="personaBtns" id="moods2">
              {t.showcase.moods.map((name, index) => (
                <button key={name} type="button" data-tour={`mood${index}`} aria-pressed={state.mood === index}>
                  {name}
                </button>
              ))}
            </div>
            <h4>{t.showcase.umbrella}</h4>
            <div className="personaBtns" id="voices2">
              {t.showcase.voices.map((name, index) => (
                <button key={name} type="button" data-tour={`voice${index}`} aria-pressed={state.voice === index}>
                  {name}
                </button>
              ))}
            </div>
            <div className="preview2" aria-live="polite" id="quote2">
              {`Rayvi　“${t.showcase.samples[state.voice]}”`}
            </div>
          </div>
        </div>
      </section>
      <section className="feature">
        <div className="wrap">
          <small>{t.showcase.devicesKicker}</small>
          <h2>{t.showcase.devicesTitle}</h2>
          <div className="devicegrid">
            <article>
              {/* eslint-disable-next-line @next/next/no-img-element -- device icon is a local SVG */}
              <img alt="" src="/ui/icons/calendar-days.svg" />
              <h3>{t.showcase.deskTitle}</h3>
              <p>{t.showcase.deskBody}</p>
            </article>
            <article>
              {/* eslint-disable-next-line @next/next/no-img-element -- device icon is a local SVG */}
              <img alt="" src="/ui/icons/bell.svg" />
              <h3>{t.showcase.phoneTitle}</h3>
              <p>{t.showcase.phoneBody}</p>
            </article>
            <article>
              {/* eslint-disable-next-line @next/next/no-img-element -- device icon is a local SVG */}
              <img alt="" src="/ui/icons/wallet.svg" />
              <h3>{t.showcase.watchTitle}</h3>
              <p>{t.showcase.watchBody}</p>
            </article>
          </div>
          <Link className="cta2" href="/pricing">
            {t.showcase.compare} <span>→</span>
          </Link>
          {"\u3000 "}
          <a className="cta2" href="#demo">
            {t.showcase.backWaitlist} <span>→</span>
          </a>
        </div>
      </section>
    </div>
  );
}
