"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "@/components/GalleryShell";
import { PricingOAuth } from "@/components/PricingOAuth";
import { ApiError, apiFetch } from "@/lib/billing";
import { pathAfterLogin } from "@/lib/login-next";
import { readAccessToken, writeAccessToken } from "@/lib/session";

type Mode = "login" | "register" | "verify";

export function LoginPanel() {
  const { t } = useLocale();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  function destination() {
    if (typeof window === "undefined") return "/account";
    return pathAfterLogin(new URLSearchParams(window.location.search).get("next"));
  }

  useEffect(() => {
    if (readAccessToken()) router.replace(destination());
  }, [router]);

  function signedIn(accessToken: string) {
    writeAccessToken(accessToken);
    router.replace(destination());
  }

  async function onAuth(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      if (mode === "register") {
        await apiFetch("/auth/register", {
          method: "POST",
          body: { email, password },
        });
        setMode("verify");
        setNotice(t.pricing.unverified);
        return;
      }
      if (mode === "verify") {
        const out = await apiFetch<{ access_token: string }>("/auth/verify-email", {
          method: "POST",
          body: { email, code },
        });
        signedIn(out.access_token);
        return;
      }
      const out = await apiFetch<{ access_token: string }>("/auth/login", {
        method: "POST",
        body: { email, password },
      });
      signedIn(out.access_token);
    } catch (error) {
      if (error instanceof ApiError && error.code === "email_unverified") {
        setMode("verify");
        setNotice(t.pricing.unverified);
      } else {
        setNotice(t.pricing.authError);
      }
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setBusy(true);
    setNotice("");
    try {
      await apiFetch("/auth/resend-verification", {
        method: "POST",
        body: { email, password },
      });
      setNotice(t.pricing.unverified);
    } catch {
      setNotice(t.pricing.authError);
    } finally {
      setBusy(false);
    }
  }

  const heading = mode === "verify" ? t.pricing.verify : mode === "register" ? t.pricing.register : t.nav.login;

  return (
    <>
      <h1>{heading}</h1>
      <form className="auth" onSubmit={(event) => void onAuth(event)}>
        <div className="modes">
          <button type="button" aria-pressed={mode === "login"} onClick={() => setMode("login")}>
            {t.pricing.login}
          </button>
          <button type="button" aria-pressed={mode === "register"} onClick={() => setMode("register")}>
            {t.pricing.register}
          </button>
        </div>
        {mode !== "verify" ? <PricingOAuth onSuccess={signedIn} /> : null}
        <label>
          {t.pricing.email}
          <input
            type="email"
            required
            value={email}
            autoComplete="email"
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        {mode !== "verify" ? (
          <label>
            {t.pricing.password}
            <input
              type="password"
              required
              minLength={8}
              value={password}
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
        ) : (
          <label>
            {t.pricing.code}
            <input inputMode="numeric" required value={code} onChange={(event) => setCode(event.target.value)} />
          </label>
        )}
        <button className="fill" type="submit" disabled={busy}>
          {mode === "verify" ? t.pricing.verify : mode === "register" ? t.pricing.register : t.pricing.login}
        </button>
        {mode === "verify" ? (
          <button className="quiet" type="button" onClick={() => void resend()}>
            {t.pricing.resend}
          </button>
        ) : null}
        {notice ? (
          <p className="feedback" role="status">
            {notice}
          </p>
        ) : null}
      </form>
    </>
  );
}
