"use client";

import { FormEvent, useState } from "react";
import { Icon } from "@/components/Icon";
import { useLocale } from "@/components/GalleryShell";
import { PUBLIC_API_BASE } from "@/lib/site";

type Source = "hero" | "footer" | "pricing";
type Status = "idle" | "pending" | "ok" | "duplicate" | "invalid" | "error";

function looksLikeEmail(value: string): boolean {
  const email = value.trim();
  return email.length > 3 && email.includes("@") && !email.startsWith("@") && !email.endsWith("@");
}

export function EarlyAccessForm({ source }: { source: Source }) {
  const { locale, t } = useLocale();
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<Status>("idle");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!looksLikeEmail(email)) {
      setStatus("invalid");
      return;
    }
    setStatus("pending");
    try {
      const response = await fetch(`${PUBLIC_API_BASE}/public/early-access`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          locale,
          source,
          website,
        }),
      });
      if (response.status === 400) {
        setStatus("invalid");
        return;
      }
      if (response.status === 200) {
        setEmail("");
        setStatus("duplicate");
        return;
      }
      if (!response.ok) {
        setStatus("error");
        return;
      }
      setEmail("");
      setStatus("ok");
    } catch {
      setStatus("error");
    }
  }

  const message =
    status === "ok"
      ? t.hero.signupSuccess
      : status === "duplicate"
        ? t.hero.signupDuplicate
        : status === "invalid"
          ? t.hero.signupInvalid
          : status === "error"
            ? t.hero.signupError
            : "";
  const feedbackClass = status === "ok" || status === "duplicate" ? "feedback ok" : "feedback";

  return (
    <>
      <form className="wait" noValidate onSubmit={onSubmit}>
        <input
          type="email"
          name="email"
          inputMode="email"
          autoComplete="email"
          required
          maxLength={255}
          aria-label={t.hero.emailPlaceholder}
          aria-invalid={status === "invalid"}
          placeholder={t.hero.emailPlaceholder}
          value={email}
          disabled={status === "pending"}
          onChange={(event) => {
            setEmail(event.target.value);
            if (status !== "idle" && status !== "pending") setStatus("idle");
          }}
        />
        <input
          className="honeypot"
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
        />
        <button className="fill" type="submit" disabled={status === "pending"}>
          <span>{t.hero.ctaPrimary}</span>
          <Icon name="arrow-right" />
        </button>
      </form>
      <p className={feedbackClass} role="status">
        {message}
      </p>
    </>
  );
}
