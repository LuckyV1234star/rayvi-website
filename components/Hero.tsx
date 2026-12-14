"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { EarlyAccessForm } from "@/components/EarlyAccessForm";
import { Icon } from "@/components/Icon";
import { useLocale } from "@/components/GalleryShell";
import {
  budgetLabel,
  chooseShowcase,
  getServerShowcase,
  getShowcase,
  setShowcaseMode,
  subscribeShowcase,
  type Mode,
} from "@/lib/showcase";

export function Hero() {
  const { t } = useLocale();
  const stage = useSyncExternalStore(subscribeShowcase, getShowcase, getServerShowcase);
  const mode = stage.mode;
  const choice = stage.choice;
  const cardRef = useRef<HTMLDivElement>(null);
  const focusChoice = useRef<number | null>(null);

  useEffect(() => {
    if (focusChoice.current === null) return;
    const next = focusChoice.current;
    focusChoice.current = null;
    const root = cardRef.current;
    const target =
      root?.querySelector<HTMLButtonElement>(`[data-choice="${next}"]`) ||
      root?.querySelector("button");
    target?.focus({ preventScroll: true });
  }, [choice, mode]);

  function pick(next: number) {
    focusChoice.current = next;
    chooseShowcase(next);
  }

  function switchMode(next: Mode) {
    setShowcaseMode(next);
  }

  const bubble = [t.stage.bubbleSchedule, t.stage.bubbleExpense, t.stage.bubblePersona][mode];
  const modes = [
    { id: 0 as const, icon: "calendar-days", label: t.stage.schedule },
    { id: 1 as const, icon: "wallet", label: t.stage.expense },
    { id: 2 as const, icon: "user-round", label: t.stage.persona },
  ];

  return (
    <main className="wrap hero" id="demo">
      <div className="lead">
        <p className="eyebrow">{t.hero.kicker}</p>
        <h1>
          <span>{t.hero.titleLead}</span>
          <br />
          <em>
            <span>{t.hero.titleEm}</span>
          </em>
        </h1>
        <p className="sub">{t.hero.lede}</p>
        <EarlyAccessForm source="hero" />
        <p className="platforms">
          Windows <b>·</b> macOS <b>·</b> iPhone <b>·</b> Apple Watch
        </p>
        <a className="cta2" href="#tour">
          {t.showcase.tryDemo} <span>→</span>
        </a>
        {"\u3000"}
        <a className="cta2" href="#character">
          {t.showcase.meet} <span>→</span>
        </a>
      </div>
      <div className="switch" role="group" aria-label={t.stage.group}>
        {modes.map((item) => (
          <button
            key={item.id}
            type="button"
            data-mode={item.id}
            aria-pressed={mode === item.id}
            onClick={() => switchMode(item.id)}
          >
            <Icon name={item.icon} />
            <span>{item.label}</span>
          </button>
        ))}
      </div>
      <section className="scene">
        <picture>
          <source srcSet="/ui/characters/rayvi-hero.webp" type="image/webp" />
          <img
            className="hero-img"
            src="/ui/characters/rayvi-hero.png"
            width={1254}
            height={1254}
            alt="Rayvi"
          />
        </picture>
        <div className="sample" aria-live="polite">
          <p className="bubble">{bubble}</p>
          <div className="panel" id="card" ref={cardRef}>
            {mode === 0 ? (
              <ScheduleCard choice={choice} onPick={pick} />
            ) : mode === 1 ? (
              <ExpenseCard choice={choice} amount={budgetLabel(stage)} onPick={pick} />
            ) : (
              <PersonaCard choice={choice} onPick={pick} />
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

function ScheduleCard({ choice, onPick }: { choice: number; onPick: (next: number) => void }) {
  const { t } = useLocale();
  const status = [t.stage.pending, t.stage.unchanged, t.stage.moved][choice] ?? t.stage.pending;
  return (
    <>
      <div className="row">
        <strong>
          <Icon name="calendar-days" />
          {t.stage.review}
        </strong>
        <span className={choice ? "success" : "pending"}>{status}</span>
      </div>
      <div className="detail">
        {t.stage.today}
        {choice ? (
          <em>{choice === 1 ? "15:00 – 16:00" : "16:00 – 17:00"}</em>
        ) : (
          <>
            <span>15:00</span>
            <Icon name="arrow-right" />
            <em>16:00</em>
          </>
        )}
      </div>
      <div className="actions">
        {choice ? (
          <button type="button" data-choice="0" onClick={() => onPick(0)}>
            <Icon name="refresh-ccw" />
            {t.stage.again}
          </button>
        ) : (
          <>
            <button type="button" data-choice="1" onClick={() => onPick(1)}>
              {t.stage.keep}
            </button>
            <button className="fill" type="button" data-choice="2" onClick={() => onPick(2)}>
              {t.stage.confirm}
            </button>
          </>
        )}
      </div>
    </>
  );
}

function ExpenseCard({
  choice,
  amount,
  onPick,
}: {
  choice: number;
  amount: string;
  onPick: (next: number) => void;
}) {
  const { t } = useLocale();
  return (
    <>
      <div className="row">
        <strong>
          <Icon name="wallet" />
          {t.stage.lunch}
        </strong>
        <span className="success">{t.stage.logged}</span>
      </div>
      <div className="detail">
        {choice ? t.stage.budget : t.stage.food}
        <em>{choice ? amount : t.stage.lunchAmount}</em>
      </div>
      <div className="actions">
        <button className="fill" type="button" data-choice={choice ? 0 : 1} onClick={() => onPick(choice ? 0 : 1)}>
          {choice ? t.stage.backReceipt : t.stage.seeBudget}
        </button>
      </div>
    </>
  );
}

function PersonaCard({ choice, onPick }: { choice: number; onPick: (next: number) => void }) {
  const { t } = useLocale();
  const sailor = choice === 1;
  return (
    <>
      <div className="row">
        <strong>
          <Icon name="user-round" />
          {t.stage.choose}
        </strong>
        <span className="success">{t.stage.preview}</span>
      </div>
      <div className="detail">
        {/* eslint-disable-next-line @next/next/no-img-element -- small webp avatar inside the demo card */}
        <img
          className="avatar"
          alt=""
          src={sailor ? "/ui/characters/sailor.webp" : "/ui/characters/rayvi.webp"}
        />
        <b>{sailor ? t.stage.sailor : "Rayvi"}</b>
        <Icon name="circle-check" />
      </div>
      <div className="actions">
        <button className={sailor ? undefined : "fill"} type="button" data-choice="0" onClick={() => onPick(0)}>
          Rayvi
        </button>
        <button className={sailor ? "fill" : undefined} type="button" data-choice="1" onClick={() => onPick(1)}>
          {t.stage.sailor}
        </button>
      </div>
    </>
  );
}
