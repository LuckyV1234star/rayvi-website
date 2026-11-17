"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "@/components/GalleryShell";
import {
  ApiError,
  apiFetch,
  type BillingStatus,
  type InvoiceRow,
  type PaymentCard,
} from "@/lib/billing";
import { LOGIN_FOR_BILLING } from "@/lib/login-next";
import { readAccessToken } from "@/lib/session";

const RANKS: Record<string, number> = { "38": 1, "48": 2, "68": 3 };
const PLANS = [
  { id: "38", price: "38", allowance: "1x" },
  { id: "48", price: "48", allowance: "2x" },
  { id: "68", price: "68", allowance: "4x" },
] as const;

type Confirm =
  | { kind: "upgrade" | "downgrade"; plan: string }
  | { kind: "cancel" };

export function BillingDesk() {
  const { t } = useLocale();
  const router = useRouter();
  const [status, setStatus] = useState<BillingStatus | null>(null);
  const [card, setCard] = useState<PaymentCard | null>(null);
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [notice, setNotice] = useState("");
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const token = readAccessToken();
    if (!token) {
      router.replace(LOGIN_FOR_BILLING);
      return;
    }
    const [nextStatus, nextCard, nextInvoices] = await Promise.all([
      apiFetch<BillingStatus>("/billing/status", { token }),
      apiFetch<PaymentCard | null>("/billing/payment-method", { token }).catch(() => null),
      apiFetch<InvoiceRow[]>("/billing/invoices", { token }).catch(() => []),
    ]);
    setStatus(nextStatus);
    setCard(nextCard);
    setInvoices(nextInvoices);
  }, [router]);

  useEffect(() => {
    const token = readAccessToken();
    if (!token) {
      router.replace(LOGIN_FOR_BILLING);
      return;
    }
    let cancel = false;
    void Promise.all([
      apiFetch<BillingStatus>("/billing/status", { token }),
      apiFetch<PaymentCard | null>("/billing/payment-method", { token }).catch(() => null),
      apiFetch<InvoiceRow[]>("/billing/invoices", { token }).catch(() => []),
    ])
      .then(([nextStatus, nextCard, nextInvoices]) => {
        if (cancel) return;
        setStatus(nextStatus);
        setCard(nextCard);
        setInvoices(nextInvoices);
      })
      .catch(() => {
        if (!cancel) setNotice(t.account.failed);
      });
    return () => {
      cancel = true;
    };
  }, [router, t.account.failed]);

  function planLabel(tier: string | null | undefined) {
    if (tier === "38") return t.pricing.planPlus;
    if (tier === "48") return t.pricing.planPro;
    if (tier === "68") return t.pricing.planUltra;
    if (tier === "owner") return t.account.owner;
    if (tier === "free" || !tier) return t.account.free;
    return tier;
  }

  function when(iso: string | null | undefined) {
    if (!iso) return "";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleDateString();
  }

  function explain(error: unknown) {
    if (!(error instanceof ApiError)) return t.account.failed;
    if (error.code === "upgrade_payment_failed") return t.account.upgradeFailed;
    if (error.code === "same_plan") return t.account.samePlan;
    if (error.code === "owner_plan") return t.account.ownerNote;
    if (error.code === "email_not_verified") return t.account.needVerify;
    if (error.code === "no_live_subscription") return t.account.noLive;
    if (error.code === "not_stripe") return t.account.notStripe;
    if (error.code === "stripe_not_configured") return t.account.unavailable;
    return t.account.failed;
  }

  async function run(path: string, body?: unknown) {
    const token = readAccessToken();
    if (!token) {
      router.replace(LOGIN_FOR_BILLING);
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      if (path === "/billing/checkout" || path === "/billing/portal") {
        const out = await apiFetch<{ url: string }>(path, { method: "POST", token, body });
        window.location.assign(out.url);
        return;
      }
      await apiFetch(path, { method: "POST", token, body });
      setConfirm(null);
      await load();
    } catch (error) {
      setNotice(explain(error));
    } finally {
      setBusy(false);
    }
  }

  const tier = status?.plan_tier || "";
  const paid = tier === "38" || tier === "48" || tier === "68";
  const provider = status?.provider || null;
  const appStore = Boolean(provider && provider !== "stripe" && paid);
  const pending = status?.pending_plan_tier || null;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-4xl font-medium tracking-tight">{t.account.billingTitle}</h1>
        <button type="button" className="min-h-11 text-sm underline" onClick={() => void load()}>
          {t.account.refresh}
        </button>
      </div>
      {!status ? <p className="text-muted">{t.account.loading}</p> : null}
      {status ? (
        <section className="rounded-3xl border border-white/10 bg-container-high p-6">
          <h2 className="text-2xl font-medium">{planLabel(tier)}</h2>
          {paid ? (
            <p className="mt-2 text-on-surface/80">
              {t.pricing.perMonth.replace("{price}", tier)}
            </p>
          ) : null}
          {status.current_period_end ? (
            <p className="mt-2 text-sm">
              {t.account.periodEnd.replace("{date}", when(status.current_period_end))}
            </p>
          ) : null}
          {pending && pending !== "free" ? (
            <p className="mt-2 text-sm">
              {t.account.pendingDowngrade
                .replace("{plan}", planLabel(pending))
                .replace("{date}", when(status.current_period_end))}
            </p>
          ) : null}
          {status.cancel_at_period_end || pending === "free" ? (
            <p className="mt-2 text-sm">
              {t.account.pendingCancel.replace("{date}", when(status.current_period_end))}
            </p>
          ) : null}
          {tier === "owner" ? <p className="mt-3 text-sm">{t.account.ownerNote}</p> : null}
          {appStore ? <p className="mt-3 text-sm">{t.account.appStore}</p> : null}
        </section>
      ) : null}

      {confirm ? (
        <section className="rounded-3xl border border-white/15 p-6">
          <p>{confirm.kind === "upgrade" ? t.account.upgradeConfirm : t.account.periodConfirm}</p>
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              disabled={busy}
              className="inline-flex min-h-11 items-center rounded-full bg-(--demo-accent) px-5 text-sm font-semibold text-(--demo-on) disabled:opacity-40"
              onClick={() =>
                void run(
                  confirm.kind === "cancel" ? "/billing/cancel" : "/billing/change",
                  confirm.kind === "cancel" ? undefined : { plan: confirm.plan },
                )
              }
            >
              {t.account.confirm}
            </button>
            <button type="button" className="min-h-11 text-sm underline" onClick={() => setConfirm(null)}>
              {t.account.dismiss}
            </button>
          </div>
        </section>
      ) : null}

      {status && !appStore && tier !== "owner" && paid ? (
        <div className="flex flex-col gap-3">
          {PLANS.filter((plan) => plan.id !== tier).map((plan) => {
            const higher = (RANKS[plan.id] || 0) > (RANKS[tier] || 0);
            return (
              <button
                key={plan.id}
                type="button"
                className="min-h-11 self-start text-sm underline"
                onClick={() => setConfirm({ kind: higher ? "upgrade" : "downgrade", plan: plan.id })}
              >
                {higher ? t.account.upgrade : t.account.downgrade} {planLabel(plan.id)}
              </button>
            );
          })}
          {!status.cancel_at_period_end && pending !== "free" ? (
            <button
              type="button"
              className="min-h-11 self-start text-sm underline"
              onClick={() => setConfirm({ kind: "cancel" })}
            >
              {t.account.cancel}
            </button>
          ) : null}
          {pending || status.cancel_at_period_end ? (
            <button
              type="button"
              className="min-h-11 self-start text-sm underline"
              onClick={() => void run("/billing/resume")}
            >
              {t.account.resume}
            </button>
          ) : null}
        </div>
      ) : null}

      {status?.can_subscribe && !appStore ? (
        <div className="grid gap-4 md:grid-cols-3">
          {PLANS.map((plan) => (
            <article key={plan.id} className="rounded-3xl border border-white/10 p-6">
              <h2 className="text-xl font-medium">{planLabel(plan.id)}</h2>
              <p className="mt-2">{t.pricing.perMonth.replace("{price}", plan.price)}</p>
              <p className="mt-1 text-sm text-(--demo-secondary)">{t.pricing.firstMonth}</p>
              <p className="mt-2 text-sm">{t.pricing.allowance.replace("{allowance}", plan.allowance)}</p>
              <button
                type="button"
                disabled={busy}
                className="mt-4 inline-flex min-h-11 items-center rounded-full bg-(--demo-accent) px-5 text-sm font-semibold text-(--demo-on) disabled:opacity-40"
                onClick={() => void run("/billing/checkout", { plan: plan.id })}
              >
                {t.account.subscribe}
              </button>
            </article>
          ))}
        </div>
      ) : null}

      {status && !appStore ? (
        <section>
          <h2 className="text-xl font-medium">{t.account.paymentTitle}</h2>
          {card?.last4 ? (
            <p className="mt-2">
              {(card.brand || "").toUpperCase()} ···· {card.last4}
              {card.exp_month && card.exp_year ? ` · ${card.exp_month}/${card.exp_year}` : ""}
            </p>
          ) : (
            <p className="mt-2 text-muted">{t.account.noCard}</p>
          )}
          {status.can_manage ? (
            <button
              type="button"
              className="mt-3 min-h-11 text-sm underline"
              onClick={() => void run("/billing/portal")}
            >
              {t.account.updateCard}
            </button>
          ) : null}
        </section>
      ) : null}

      {status && !appStore ? (
        <section>
          <h2 className="text-xl font-medium">{t.account.invoicesTitle}</h2>
          {invoices.length === 0 ? <p className="mt-2 text-muted">{t.account.noInvoices}</p> : null}
          <ul className="mt-3 space-y-2 text-sm">
            {invoices.map((invoice) => {
              const href = invoice.hosted_invoice_url || invoice.invoice_pdf;
              const amount =
                invoice.amount == null
                  ? ""
                  : (invoice.currency || "").toLowerCase() === "hkd"
                    ? `HK$${Math.round(invoice.amount / 100)}`
                    : `${(invoice.amount / 100).toFixed(2)} ${invoice.currency || ""}`.trim();
              return (
                <li key={invoice.id || amount}>
                  {when(invoice.created)} {amount} {invoice.status || ""}
                  {href ? (
                    <>
                      {" "}
                      <a href={href} className="underline">
                        {t.account.invoiceLink}
                      </a>
                    </>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
      {notice ? <p className="text-sm text-(--demo-secondary)">{notice}</p> : null}
    </div>
  );
}
