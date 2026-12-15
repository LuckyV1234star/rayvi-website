"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { ApiError, apiFetch, type BillingStatus } from "@/lib/billing";
import { useLocale } from "@/components/GalleryShell";
import { PlanCards } from "@/components/PlanCards";
import { PricingOAuth } from "@/components/PricingOAuth";
import { EarlyAccessForm } from "@/components/EarlyAccessForm";
import { clearAccessToken, readAccessToken, writeAccessToken } from "@/lib/session";
import { PUBLIC_API_BASE, PUBLIC_CHECKOUT } from "@/lib/site";

type Mode = "login" | "register" | "verify";

export function PricingPanel({ confirm = false }: { confirm?: boolean }) {
  const { t } = useLocale();
  const [token, setToken] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<BillingStatus | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!PUBLIC_CHECKOUT) return;
    const saved = readAccessToken();
    queueMicrotask(() => {
      setToken(saved);
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!PUBLIC_CHECKOUT || !hydrated || !token) return;
    let stop = false;
    async function load(attempt: number) {
      try {
        const next = await apiFetch<BillingStatus>("/billing/status", { token });
        if (!stop) setStatus(next);
        if (confirm && next.plan_tier === "free" && !next.stripe_active && attempt < 5) {
          window.setTimeout(() => {
            if (!stop) void load(attempt + 1);
          }, 2000);
        }
      } catch (error) {
        if (stop) return;
        if (error instanceof ApiError && error.status === 401) {
          clearAccessToken();
          setToken("");
          setStatus(null);
          return;
        }
        setNotice(t.pricing.authError);
      }
    }
    void load(0);
    return () => {
      stop = true;
    };
  }, [hydrated, token, confirm, t.pricing.authError]);

  function remember(accessToken: string) {
    writeAccessToken(accessToken);
    setToken(accessToken);
    setPassword("");
    setCode("");
    setNotice("");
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
        remember(out.access_token);
        return;
      }
      const out = await apiFetch<{ access_token: string }>("/auth/login", {
        method: "POST",
        body: { email, password },
      });
      remember(out.access_token);
    } catch (error) {
      if (error instanceof ApiError && (error.code === "email_unverified" || error.code === "email_not_verified")) {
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

  async function logout() {
    const current = token;
    clearAccessToken();
    setToken("");
    setStatus(null);
    if (!current) return;
    try {
      await fetch(`${PUBLIC_API_BASE}/auth/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${current}` },
      });
    } catch {
      // The local session is already gone.
    }
  }

  async function subscribe(plan: string) {
    setBusy(true);
    setNotice("");
    try {
      const out = await apiFetch<{ url: string }>("/billing/checkout", {
        method: "POST",
        token,
        body: { plan },
      });
      window.location.assign(out.url);
    } catch (error) {
      if (error instanceof ApiError && error.code === "email_not_verified") {
        setMode("verify");
        setNotice(t.pricing.unverified);
      } else if (error instanceof ApiError && error.code === "subscription_active") {
        await manage();
      } else if (error instanceof ApiError && error.code === "stripe_not_configured") {
        setNotice(t.pricing.configured);
      } else {
        setNotice(t.pricing.authError);
      }
    } finally {
      setBusy(false);
    }
  }

  async function manage() {
    setBusy(true);
    setNotice("");
    try {
      const out = await apiFetch<{ url: string }>("/billing/portal", {
        method: "POST",
        token,
      });
      window.location.assign(out.url);
    } catch (error) {
      if (error instanceof ApiError && error.code === "stripe_not_configured") {
        setNotice(t.pricing.configured);
      } else {
        setNotice(t.pricing.authError);
      }
      setBusy(false);
    }
  }

  function planName(tier: string) {
    if (tier === "28") return t.pricing.planBasic;
    if (tier === "38") return t.pricing.planPlus;
    if (tier === "48") return t.pricing.planPro;
    if (tier === "68") return t.pricing.planUltra;
    return tier;
  }

  const owner = status?.plan_tier === "owner";
  const pending =
    PUBLIC_CHECKOUT &&
    confirm &&
    Boolean(token) &&
    (status === null || (status.plan_tier === "free" && !status.stripe_active));

  if (!PUBLIC_CHECKOUT) {
    return <PublicPlans />;
  }

  return (
    <>
      <p className="eyebrow">{t.pricing.kicker}</p>
      <h1>{t.pricing.title}</h1>
      <p className="sub">{t.pricing.lede}</p>
      {pending ? <p className="note">{t.pricing.pending}</p> : null}
      {notice ? <p className="note">{notice}</p> : null}
      {status ? (
        <div className="modes">
          <p>
            {t.pricing.current}: {planName(status.plan_tier)}
            {status.trial_active && status.trial_ends_at
              ? ` · ${t.pricing.trialUntil.replace("{date}", status.trial_ends_at.slice(0, 10))}`
              : ""}
          </p>
          {status.can_manage ? (
            <button type="button" className="fill" disabled={busy} onClick={() => void manage()}>
              {t.pricing.manage}
            </button>
          ) : null}
          <button type="button" className="quiet" onClick={() => void logout()}>
            {t.pricing.logout}
          </button>
        </div>
      ) : token ? (
        <button type="button" className="quiet" onClick={() => void logout()}>
          {t.pricing.logout}
        </button>
      ) : (
        <form className="auth" onSubmit={(event) => void onAuth(event)}>
          <div className="modes">
            <button type="button" aria-pressed={mode === "login"} onClick={() => setMode("login")}>
              {t.pricing.login}
            </button>
            <button type="button" aria-pressed={mode === "register"} onClick={() => setMode("register")}>
              {t.pricing.register}
            </button>
          </div>
          {mode !== "verify" ? <PricingOAuth onSuccess={remember} /> : null}
          <label>
            {t.pricing.email}
            <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          {mode !== "verify" ? (
            <label>
              {t.pricing.password}
              <input
                type="password"
                required
                minLength={8}
                value={password}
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
            <button type="button" className="quiet" disabled={busy} onClick={() => void resend()}>
              {t.pricing.resend}
            </button>
          ) : null}
        </form>
      )}
      {owner ? <p className="note">{t.pricing.ownerNote}</p> : null}
      {confirm ? <Link href="/pricing">{t.pricing.back}</Link> : null}
      <PlanCards
        busy={busy}
        current={status?.plan_tier}
        onSubscribe={status?.can_subscribe ? (plan) => void subscribe(plan) : undefined}
      />
    </>
  );
}

function PublicPlans() {
  const { t } = useLocale();
  const router = useRouter();

  useEffect(() => {
    if (readAccessToken()) router.replace("/account/billing");
  }, [router]);

  return (
    <>
      <p className="eyebrow">{t.pricing.kicker}</p>
      <h1>{t.pricing.title}</h1>
      <p className="sub">{t.pricing.lede}</p>
      <PlanCards />
      <div className="signup">
        <h2>{t.pricing.notify}</h2>
        <EarlyAccessForm source="pricing" />
      </div>
    </>
  );
}
