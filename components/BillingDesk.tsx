"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { AccountShell } from "@/components/AccountShell";
import { Icon } from "@/components/Icon";
import { useLocale } from "@/components/GalleryShell";
import { PlanCards, PLANS } from "@/components/PlanCards";
import {
  ApiError,
  apiFetch,
  type BillingStatus,
  type CharacterList,
  type InvoiceRow,
  type PaymentCard,
  type UsageSummary,
  type UsageWeekly,
} from "@/lib/billing";
import { formatLongDate, formatMonthDay } from "@/lib/format";
import { LOGIN_FOR_BILLING } from "@/lib/login-next";
import { readAccessToken, subscribeSession } from "@/lib/session";

const RANKS: Record<string, number> = { "28": 1, "38": 2, "48": 3, "68": 4 };

type Confirm =
  | { kind: "pick" }
  | { kind: "upgrade" | "downgrade"; plan: string }
  | { kind: "cancel" };

function capForTier(tier: string): number | null {
  if (tier === "48") return 3;
  if (tier === "68" || tier === "owner") return null;
  return 1;
}

export function BillingDesk() {
  const { locale, t } = useLocale();
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<BillingStatus | null>(null);
  const [card, setCard] = useState<PaymentCard | null>(null);
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [weekly, setWeekly] = useState<UsageWeekly | null>(null);
  const [characters, setCharacters] = useState<CharacterList | null>(null);
  const [notice, setNotice] = useState("");
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [busy, setBusy] = useState(false);
  const token = useSyncExternalStore(subscribeSession, readAccessToken, () => "");

  useEffect(() => {
    if (!token) {
      router.replace(LOGIN_FOR_BILLING);
      return;
    }
    let cancel = false;
    void Promise.all([
      apiFetch<BillingStatus>("/billing/status", { token }),
      apiFetch<PaymentCard | null>("/billing/payment-method", { token }).catch(() => null),
      apiFetch<InvoiceRow[]>("/billing/invoices", { token }).catch(() => []),
      apiFetch<UsageSummary>("/usage/summary", { token }).catch(() => null),
      apiFetch<CharacterList>("/persona/characters", { token }).catch(() => null),
    ])
      .then(([nextStatus, nextCard, nextInvoices, nextUsage, nextCharacters]) => {
        if (cancel) return;
        setStatus(nextStatus);
        setCard(nextCard);
        setInvoices(nextInvoices);
        setWeekly(nextUsage?.weekly ?? null);
        setCharacters(nextCharacters);
      })
      .catch(() => {
        if (!cancel) setNotice(t.account.failed);
      });
    return () => {
      cancel = true;
    };
  }, [router, t.account.failed, token]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (confirm && !dialog.open) dialog.showModal();
    if (!confirm && dialog.open) dialog.close();
  }, [confirm]);

  async function load() {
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
  }

  function planLabel(tier: string | null | undefined) {
    if (tier === "28") return t.pricing.planBasic;
    if (tier === "38") return t.pricing.planPlus;
    if (tier === "48") return t.pricing.planPro;
    if (tier === "68") return t.pricing.planUltra;
    if (tier === "owner") return t.account.owner;
    if (tier === "free" || !tier) return t.account.free;
    return tier;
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
  const paid = tier === "28" || tier === "38" || tier === "48" || tier === "68";
  const provider = status?.provider || null;
  const appStore = Boolean(provider && provider !== "stripe" && paid);
  const pending = status?.pending_plan_tier || null;
  const ending = Boolean(status?.cancel_at_period_end || pending === "free");
  const stripePlan = Boolean(status && !appStore && tier !== "owner" && paid);
  const pastDue = status?.status === "past_due" || status?.status === "unpaid";
  const channel = appStore ? "App Store" : provider === "stripe" || status?.stripe_active ? t.account.webStripe : "";

  const cap = characters ? characters.max_custom_characters : status ? capForTier(tier) : null;
  const used = characters ? characters.characters.filter((row) => row.kind === "custom").length : null;
  const capLabel = cap === null ? "∞" : String(cap);
  const usedLabel =
    used === null ? "—" : t.account.charactersCount.replace("{used}", String(used)).replace("{cap}", capLabel);
  const slotCount = typeof cap === "number" && cap > 0 && cap <= 12 ? cap : 0;

  let usageLabel = "—";
  let usageValue: number | null = null;
  if (weekly?.unlimited || (weekly && weekly.limit_tokens == null)) {
    usageLabel = t.account.unlimited;
  } else if (weekly && weekly.limit_tokens !== null) {
    usageValue =
      weekly.limit_tokens <= 0
        ? 100
        : Math.round(Math.min(100, (weekly.used_tokens / weekly.limit_tokens) * 100));
    usageLabel = `${usageValue}%`;
  }

  function invoiceStatus(value: string | null) {
    const key = (value || "").toLowerCase();
    if (key === "paid") return { label: t.account.paid, ok: true };
    if (key === "open") return { label: t.account.openInvoice, ok: false };
    if (key === "void") return { label: t.account.voidInvoice, ok: false };
    if (key === "uncollectible") return { label: t.account.uncollectible, ok: false };
    if (key === "draft") return { label: t.account.draft, ok: false };
    return { label: value || "", ok: false };
  }

  function money(invoice: InvoiceRow) {
    if (invoice.amount == null) return "";
    const major = invoice.amount / 100;
    const currency = (invoice.currency || "").toUpperCase();
    if (!currency || currency === "HKD") return `HK$${major.toFixed(2)}`;
    return `${major.toFixed(2)} ${currency}`.trim();
  }

  const brand = (card?.brand || "Card").replace(/^./, (letter) => letter.toUpperCase());

  if (!token) return null;

  return (
    <AccountShell section="billing">
      <div className="row heading">
        <h1>{t.account.planAndBilling}</h1>
        {channel ? <small>{channel}</small> : null}
      </div>
      {!status ? <p className="sub">{notice || t.account.loading}</p> : null}
      {status ? (
        <section className="bill">
          <div>
            <h2>
              {planLabel(tier)}
              {paid && !pastDue ? <span className="success">{t.account.active}</span> : null}
              {pastDue ? <span className="pending">{t.account.pastDue}</span> : null}
            </h2>
            {paid ? (
              <p className="price">
                HK${tier}
                <small>{t.pricing.perMonthSuffix}</small>
              </p>
            ) : null}
            {status.current_period_end ? (
              <p>
                {(ending ? t.account.availableUntil : t.account.nextPayment).replace(
                  "{date}",
                  formatLongDate(status.current_period_end, locale),
                )}
              </p>
            ) : null}
            {pending && pending !== "free" ? (
              <p>
                {t.account.pendingDowngrade
                  .replace("{plan}", planLabel(pending))
                  .replace("{date}", formatLongDate(status.current_period_end || "", locale))}
              </p>
            ) : null}
            {status.trial_active && status.trial_ends_at ? (
              <p>{t.pricing.trialUntil.replace("{date}", formatLongDate(status.trial_ends_at, locale))}</p>
            ) : null}
            {tier === "owner" ? <p>{t.account.ownerNote}</p> : null}
            {appStore ? <p>{t.account.appStore}</p> : null}
            {stripePlan ? (
              <div className="actions">
                {ending ? (
                  <button className="fill" type="button" disabled={busy} onClick={() => void run("/billing/resume")}>
                    {t.account.resume}
                  </button>
                ) : (
                  <button className="fill" type="button" disabled={busy} onClick={() => setConfirm({ kind: "pick" })}>
                    {t.account.changePlan}
                  </button>
                )}
                {ending ? (
                  <button type="button" disabled={busy} onClick={() => setConfirm({ kind: "pick" })}>
                    {t.account.changePlan}
                  </button>
                ) : (
                  <button type="button" disabled={busy} onClick={() => setConfirm({ kind: "cancel" })}>
                    {t.account.cancelSub}
                  </button>
                )}
              </div>
            ) : null}
          </div>
          <div className="usage">
            <div className="row">
              <span>{t.account.usage}</span>
              <em>{usageLabel}</em>
            </div>
            {usageValue !== null ? (
              <meter value={usageValue} min={0} max={100} aria-label={`${usageValue}%`} />
            ) : null}
            {weekly?.reset_at ? <small>{t.account.resets.replace("{date}", formatMonthDay(weekly.reset_at, locale))}</small> : <small />}
            <div className="row">
              <span>{t.account.characters}</span>
              <em>{usedLabel}</em>
            </div>
            {slotCount ? (
              <div className="slots" aria-hidden="true">
                {Array.from({ length: slotCount }, (_, index) => (
                  <b key={index} className={used !== null && index < used ? "on" : undefined} />
                ))}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {status?.can_subscribe && !appStore ? (
        <PlanCards busy={busy} onSubscribe={(plan) => void run("/billing/checkout", { plan })} />
      ) : null}

      {status && !appStore ? (
        <>
          <h2>{t.account.paymentTitle}</h2>
          <div className="payment row">
            <b>
              <Icon name="credit-card" />
              {card?.last4 ? `${brand} •••• ${card.last4}` : t.account.noCard}
            </b>
            {status.can_manage ? (
              <button type="button" disabled={busy} onClick={() => void run("/billing/portal")}>
                <span>{t.account.updateCard}</span>
                <Icon name="arrow-up-right" />
              </button>
            ) : null}
          </div>
          <h2>{t.account.invoicesTitle}</h2>
          {invoices.length === 0 ? <p className="sub">{t.account.noInvoices}</p> : null}
          {invoices.length > 0 ? (
            <table>
              <thead>
                <tr>
                  <th>{t.account.invoiceDate}</th>
                  <th>{t.account.invoicePlan}</th>
                  <th>{t.account.invoiceTotal}</th>
                  <th>{t.account.invoiceStatus}</th>
                  <th>{t.account.invoiceFile}</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => {
                  const href = invoice.invoice_pdf || invoice.hosted_invoice_url;
                  const state = invoiceStatus(invoice.status);
                  return (
                    <tr key={invoice.id || `${invoice.created}-${invoice.amount}`}>
                      <td>{invoice.created ? formatLongDate(invoice.created, locale) : ""}</td>
                      <td>{paid ? planLabel(tier) : "—"}</td>
                      <td>{money(invoice)}</td>
                      <td>{state.ok ? <span className="success">{state.label}</span> : state.label}</td>
                      <td>
                        {href ? (
                          <a href={href}>
                            <Icon name="download" />
                            <span>{t.account.download}</span>
                          </a>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : null}
        </>
      ) : null}
      {notice && status ? (
        <p className="note" role="status">
          {notice}
        </p>
      ) : null}

      <dialog
        ref={dialogRef}
        onClose={() => setConfirm(null)}
        aria-labelledby="bill-caption"
      >
        {confirm?.kind === "pick" ? (
          <>
            <h2 id="bill-caption">{t.account.changePlan}</h2>
            <div className="choices">
              {PLANS.filter((plan) => plan.id !== tier).map((plan) => {
                const higher = (RANKS[plan.id] || 0) > (RANKS[tier] || 0);
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => setConfirm({ kind: higher ? "upgrade" : "downgrade", plan: plan.id })}
                  >
                    {higher ? t.account.upgrade : t.account.downgrade} {planLabel(plan.id)} · HK${plan.price}
                    {t.pricing.perMonthSuffix}
                  </button>
                );
              })}
            </div>
            <div className="actions">
              <button type="button" onClick={() => setConfirm(null)}>
                {t.account.dismiss}
              </button>
            </div>
          </>
        ) : null}
        {confirm && confirm.kind !== "pick" ? (
          <>
            <h2 id="bill-caption">
              {confirm.kind === "cancel"
                ? t.account.cancelSub
                : `${confirm.kind === "upgrade" ? t.account.upgrade : t.account.downgrade} ${planLabel(confirm.plan)}`}
            </h2>
            <p>{confirm.kind === "upgrade" ? t.account.upgradeConfirm : t.account.periodConfirm}</p>
            <div className="actions">
              <button
                className="fill"
                type="button"
                disabled={busy}
                onClick={() =>
                  void run(
                    confirm.kind === "cancel" ? "/billing/cancel" : "/billing/change",
                    confirm.kind === "cancel" ? undefined : { plan: confirm.plan },
                  )
                }
              >
                {t.account.confirm}
              </button>
              <button type="button" onClick={() => setConfirm(confirm.kind === "cancel" ? null : { kind: "pick" })}>
                {t.account.dismiss}
              </button>
            </div>
          </>
        ) : null}
      </dialog>
    </AccountShell>
  );
}
