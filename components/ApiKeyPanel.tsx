"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { AccountShell } from "@/components/AccountShell";
import { useLocale } from "@/components/GalleryShell";
import { apiFetch, type ApiKeyIssued, type ApiKeyStatus } from "@/lib/billing";
import { formatLongDate } from "@/lib/format";
import { readAccessToken, subscribeSession } from "@/lib/session";

export function ApiKeyPanel() {
  const { locale, t } = useLocale();
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<ApiKeyStatus | null>(null);
  const [issued, setIssued] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const token = useSyncExternalStore(subscribeSession, readAccessToken, () => "");

  useEffect(() => {
    if (!token) {
      router.replace("/login");
      return;
    }
    let cancel = false;
    void apiFetch<ApiKeyStatus>("/api-key", { token })
      .then((body) => {
        if (!cancel) setStatus(body);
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
    if (confirming && !dialog.open) dialog.showModal();
    if (!confirming && dialog.open) dialog.close();
  }, [confirming]);

  async function issue() {
    const token = readAccessToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      const body = await apiFetch<ApiKeyIssued>("/api-key", { method: "POST", token });
      setIssued(body.api_key);
      setStatus({ has_key: true, created_at: body.created_at });
      setConfirming(false);
    } catch {
      setNotice(t.account.failed);
    } finally {
      setBusy(false);
    }
  }

  async function copyKey() {
    try {
      await navigator.clipboard.writeText(issued);
      setNotice(t.apiKey.copied);
    } catch {
      setNotice(t.account.failed);
    }
  }

  if (!token) return null;

  return (
    <AccountShell section="keys">
      <h1>{t.apiKey.title}</h1>
      <p className="sub">{t.apiKey.body}</p>
      {!status ? <p className="sub">{notice || t.account.loading}</p> : null}
      {status ? (
        <div className="sheet">
          <div className="row">
            <span>{status.has_key ? t.apiKey.ready : t.apiKey.none}</span>
            {status.created_at ? <b>{t.apiKey.created.replace("{date}", formatLongDate(status.created_at, locale))}</b> : null}
          </div>
        </div>
      ) : null}
      {issued ? (
        <>
          <p className="secret">{issued}</p>
          <p className="note">{t.apiKey.once}</p>
          <button className="fill" type="button" onClick={() => void copyKey()}>
            {t.apiKey.copy}
          </button>
        </>
      ) : null}
      {status ? (
        <button
          className={issued ? "quiet" : "fill"}
          type="button"
          disabled={busy}
          onClick={() => {
            if (status.has_key) setConfirming(true);
            else void issue();
          }}
        >
          {status.has_key ? t.apiKey.rotate : t.apiKey.create}
        </button>
      ) : null}
      {notice && status ? (
        <p className="note" role="status">
          {notice}
        </p>
      ) : null}
      <dialog ref={dialogRef} onClose={() => setConfirming(false)} aria-labelledby="key-caption">
        <h2 id="key-caption">{t.apiKey.rotate}</h2>
        <p>{t.apiKey.confirm}</p>
        <div className="actions">
          <button className="fill" type="button" disabled={busy} onClick={() => void issue()}>
            {t.account.confirm}
          </button>
          <button type="button" onClick={() => setConfirming(false)}>
            {t.account.dismiss}
          </button>
        </div>
      </dialog>
    </AccountShell>
  );
}
