"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/Icon";
import { useLocale } from "@/components/GalleryShell";
import { readAccessToken, subscribeSession } from "@/lib/session";

export function SiteHeader({
  homeward = false,
  skipHref = "#content",
}: {
  homeward?: boolean;
  skipHref?: string;
}) {
  const { locale, setLocale, t } = useLocale();
  const token = useSyncExternalStore(subscribeSession, readAccessToken, () => "");
  const [open, setOpen] = useState(false);
  const action = homeward
    ? { href: "/", label: t.nav.home }
    : token
      ? { href: "/account", label: t.nav.account }
      : { href: "/login", label: t.nav.login };

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  function close() {
    setOpen(false);
  }

  return (
    <header>
      <a className="skip" href={skipHref}>
        {t.skip}
      </a>
      <div className="wrap bar">
        <Link className="brand" href="/" onClick={close}>
          {/* eslint-disable-next-line @next/next/no-img-element -- wordmark is an SVG text lockup */}
          <img alt="Rayvi" src="/ui/brand/wordmark.svg" />
        </Link>
        <nav id="nav" className={open ? "open" : undefined} aria-label={t.onThisPage}>
          <Link href="/#tour" onClick={close}>
            {t.nav.demo}
          </Link>
          <Link href="/pricing" onClick={close}>
            {t.nav.pricing}
          </Link>
          <Link href="/support" onClick={close}>
            {t.nav.support}
          </Link>
        </nav>
        <div className="controls">
          <button
            id="lang"
            type="button"
            aria-label="Switch language / 切換語言"
            onClick={() => setLocale(locale === "en" ? "zh-Hant" : "en")}
          >
            {locale === "en" ? "EN / 繁中" : "繁中 / EN"}
          </button>
          <Link className="outline" href={action.href} onClick={close}>
            {action.label}
          </Link>
          <button
            id="menu"
            type="button"
            aria-label="選單 / Menu"
            aria-controls="nav"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            <Icon name="menu" />
          </button>
        </div>
      </div>
    </header>
  );
}
