"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { ApiError, apiFetch, type BillingStatus } from "@/lib/billing";
import { useLocale } from "@/components/GalleryShell";
import { PricingOAuth } from "@/components/PricingOAuth";
import { EarlyAccessForm } from "@/components/EarlyAccessForm";
import { clearAccessToken, readAccessToken, writeAccessToken } from "@/lib/session";
import { PUBLIC_API_BASE, PUBLIC_CHECKOUT } from "@/lib/site";

const PLANS = [
  { id: "38", price: "38", allowance: "1x", characters: "one" as const },
  { id: "48", price: "48", allowance: "2x", characters: "three" as const },
  { id: "68", price: "68", allowance: "4x", characters: "unlimited" as const },
];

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
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <div>
        <p className="font-mono text-[11px] tracking-[0.28em] text-muted uppercase">{t.pricing.kicker}</p>
        <h1 className="mt-4 text-4xl font-medium tracking-tight">{t.pricing.title}</h1>
        <p className="mt-4 max-w-xl text-on-surface/80">{t.pricing.lede}</p>
      </div>

      {pending ? <p className="text-sm text-(--demo-secondary)">{t.pricing.pending}</p> : null}
      {notice ? <p className="text-sm text-(--demo-secondary)">{notice}</p> : null}

      {status ? (
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <p>
            {t.pricing.current}: {status.plan_tier}
            {status.trial_active && status.trial_ends_at
              ? ` · ${t.pricing.trialUntil.replace("{date}", status.trial_ends_at.slice(0, 10))}`
              : ""}
          </p>
          {status.can_manage ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void manage()}
              className="inline-flex min-h-11 items-center rounded-full bg-(--demo-accent) px-4 font-medium text-(--demo-on) disabled:opacity-40"
            >
              {t.pricing.manage}
            </button>
          ) : null}
          <button type="button" onClick={() => void logout()} className="min-h-11 text-muted underline">
            {t.pricing.logout}
          </button>
        </div>
      ) : token ? (
        <button type="button" onClick={() => void logout()} className="min-h-11 self-start text-muted underline">
          {t.pricing.logout}
        </button>
      ) : (
        <form onSubmit={(event) => void onAuth(event)} className="max-w-md space-y-3">
          <div className="flex gap-3 text-sm">
            <button type="button" className="min-h-11 underline" onClick={() => setMode("login")}>
              {t.pricing.login}
            </button>
            <button type="button" className="min-h-11 underline" onClick={() => setMode("register")}>
              {t.pricing.register}
            </button>
          </div>
          {mode !== "verify" ? <PricingOAuth onSuccess={remember} /> : null}
          <label className="block text-sm">
            {t.pricing.email}
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1 w-full rounded-xl border border-white/15 bg-container px-3 py-3"
            />
          </label>
          {mode !== "verify" ? (
            <label className="block text-sm">
              {t.pricing.password}
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-container px-3 py-3"
              />
            </label>
          ) : (
            <label className="block text-sm">
              {t.pricing.code}
              <input
                inputMode="numeric"
                required
                value={code}
                onChange={(event) => setCode(event.target.value)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-container px-3 py-3"
              />
            </label>
          )}
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-11 items-center rounded-full bg-(--demo-accent) px-4 font-medium text-(--demo-on)"
            >
              {mode === "verify" ? t.pricing.verify : mode === "register" ? t.pricing.register : t.pricing.login}
            </button>
            {mode === "verify" ? (
              <button type="button" disabled={busy} onClick={() => void resend()} className="min-h-11 underline">
                {t.pricing.resend}
              </button>
            ) : null}
          </div>
        </form>
      )}

      {owner ? <p className="text-sm text-on-surface/80">{t.pricing.ownerNote}</p> : null}
      {confirm ? (
        <Link href="/pricing" className="text-sm underline">
          {t.pricing.back}
        </Link>
      ) : null}

      <div className="grid gap-4 md:grid-cols-3">
        {PLANS.map((plan) => {
          const characters =
            plan.characters === "one"
              ? t.pricing.charactersOne
              : plan.characters === "three"
                ? t.pricing.charactersThree
                : t.pricing.charactersUnlimited;
          const current = status?.plan_tier === plan.id;
          return (
            <article key={plan.id} className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-container-high p-6">
              <h2 className="text-2xl font-medium">{t.pricing.perMonth.replace("{price}", plan.price)}</h2>
              <p className="text-sm text-(--demo-secondary)">{t.pricing.firstMonth}</p>
              <ul className="space-y-2 text-sm text-on-surface/85">
                <li>{t.pricing.allowance.replace("{allowance}", plan.allowance)}</li>
                <li>{characters}</li>
                {plan.id === "68" ? <li>{t.pricing.extraArt}</li> : null}
              </ul>
              {status?.can_subscribe ? (
                <button
                  type="button"
                  disabled={busy || current}
                  onClick={() => void subscribe(plan.id)}
                  className="mt-auto inline-flex min-h-11 items-center justify-center rounded-full border border-white/15 px-4 disabled:opacity-40"
                >
                  {current ? t.pricing.current : t.pricing.subscribe}
                </button>
              ) : null}
            </article>
          );
        })}
      </div>
    </div>
  );
}

function PublicPlans() {
  const { t } = useLocale();
  const router = useRouter();

  useEffect(() => {
    if (readAccessToken()) router.replace("/account/billing");
  }, [router]);
  const names = {
    "38": t.pricing.planPlus,
    "48": t.pricing.planPro,
    "68": t.pricing.planUltra,
  } as const;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <div>
        <p className="font-mono text-[11px] tracking-[0.28em] text-muted uppercase">{t.pricing.kicker}</p>
        <h1 className="mt-4 text-4xl font-medium tracking-tight">{t.pricing.title}</h1>
        <p className="mt-4 max-w-xl text-on-surface/80">{t.pricing.lede}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {PLANS.map((plan) => {
          const characters =
            plan.characters === "one"
              ? t.pricing.charactersOne
              : plan.characters === "three"
                ? t.pricing.charactersThree
                : t.pricing.charactersUnlimited;
          return (
            <article key={plan.id} className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-container-high p-6">
              <h2 className="text-2xl font-medium">{names[plan.id as "38" | "48" | "68"]}</h2>
              <p className="text-on-surface/80">{t.pricing.perMonth.replace("{price}", plan.price)}</p>
              <p className="text-sm text-(--demo-secondary)">{t.pricing.firstMonth}</p>
              <ul className="space-y-2 text-sm text-on-surface/85">
                <li>{t.pricing.allowance.replace("{allowance}", plan.allowance)}</li>
                <li>{characters}</li>
                {plan.id === "68" ? <li>{t.pricing.extraArt}</li> : null}
              </ul>
            </article>
          );
        })}
      </div>
      <EarlyAccessForm source="pricing" />
    </div>
  );
}
