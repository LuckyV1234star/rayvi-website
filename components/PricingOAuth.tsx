"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLocale } from "@/components/GalleryShell";
import { ApiError, apiFetch } from "@/lib/billing";

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || "";
const APPLE_CLIENT_ID = process.env.NEXT_PUBLIC_APPLE_CLIENT_ID?.trim() || "";

type GoogleAccounts = {
  id: {
    initialize: (config: {
      client_id: string;
      callback: (response: { credential?: string }) => void;
      auto_select: boolean;
      cancel_on_tap_outside: boolean;
    }) => void;
    renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void;
  };
};

type AppleAuth = {
  auth: {
    init: (config: {
      clientId: string;
      scope: string;
      redirectURI: string;
      usePopup: boolean;
    }) => void;
    signIn: () => Promise<{
      authorization?: { id_token?: string; code?: string };
      user?: { name?: { firstName?: string; lastName?: string } };
    }>;
  };
};

declare global {
  interface Window {
    google?: { accounts: GoogleAccounts };
    AppleID?: AppleAuth;
  }
}

function subscribeHttps() {
  return () => {};
}

function httpsNow() {
  return window.location.protocol === "https:";
}

function httpsOnServer() {
  return true;
}

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
    if (existing?.dataset.loaded === "1") {
      resolve();
      return;
    }
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("script")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => {
      script.dataset.loaded = "1";
      resolve();
    };
    script.onerror = () => reject(new Error("script"));
    document.head.appendChild(script);
  });
}

export function PricingOAuth({ onSuccess }: { onSuccess: (accessToken: string) => void }) {
  const { t } = useLocale();
  const googleHost = useRef<HTMLDivElement>(null);
  const onSuccessRef = useRef(onSuccess);
  const copyRef = useRef(t.pricing);
  const finishRef = useRef<
    (
      provider: "google" | "apple",
      token: string,
      extra?: { authorization_code?: string; full_name?: string },
    ) => Promise<void>
  >(async () => {});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const appleHttps = useSyncExternalStore(subscribeHttps, httpsNow, httpsOnServer);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
    copyRef.current = t.pricing;
    finishRef.current = finish;
  });

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let cancel = false;
    void loadScript("https://accounts.google.com/gsi/client")
      .then(() => {
        const host = googleHost.current;
        const google = window.google;
        if (cancel || !host || !google) return;
        google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          auto_select: false,
          cancel_on_tap_outside: true,
          callback: (response) => {
            const credential = response.credential;
            if (!credential) {
              setNotice(copyRef.current.oauthFailed);
              return;
            }
            void finishRef.current("google", credential);
          },
        });
        host.replaceChildren();
        google.accounts.id.renderButton(host, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "pill",
          width: 320,
        });
      })
      .catch(() => {
        if (!cancel) setNotice(copyRef.current.googleUnavailable);
      });
    return () => {
      cancel = true;
    };
  }, []);

  async function finish(
    provider: "google" | "apple",
    token: string,
    extra?: { authorization_code?: string; full_name?: string },
  ) {
    setBusy(true);
    setNotice("");
    const copy = copyRef.current;
    const unavailable = provider === "google" ? copy.googleUnavailable : copy.appleUnavailable;
    try {
      const out =
        provider === "google"
          ? await apiFetch<{ access_token: string }>("/auth/google", {
              method: "POST",
              body: { id_token: token },
            })
          : await apiFetch<{ access_token: string }>("/auth/apple", {
              method: "POST",
              body: {
                identity_token: token,
                authorization_code: extra?.authorization_code,
                full_name: extra?.full_name,
              },
            });
      onSuccessRef.current(out.access_token);
    } catch (error) {
      if (error instanceof ApiError && error.status === 503) setNotice(unavailable);
      else setNotice(copy.oauthFailed);
    } finally {
      setBusy(false);
    }
  }

  async function continueApple() {
    if (!APPLE_CLIENT_ID || window.location.protocol !== "https:") {
      setNotice(t.pricing.appleUnavailable);
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      await loadScript(
        "https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js",
      );
      const apple = window.AppleID;
      if (!apple) {
        setNotice(t.pricing.appleUnavailable);
        return;
      }
      apple.auth.init({
        clientId: APPLE_CLIENT_ID,
        scope: "name email",
        redirectURI: `${window.location.origin}/pricing`,
        usePopup: true,
      });
      const result = await apple.auth.signIn();
      const identity = result.authorization?.id_token || "";
      if (!identity) {
        setNotice(t.pricing.oauthFailed);
        return;
      }
      const name = result.user?.name;
      const fullName = [name?.firstName, name?.lastName].filter(Boolean).join(" ");
      await finish("apple", identity, {
        authorization_code: result.authorization?.code,
        full_name: fullName || undefined,
      });
    } catch (error) {
      const code =
        error && typeof error === "object" && "error" in error
          ? String((error as { error?: string }).error || "")
          : "";
      if (code !== "popup_closed_by_user") setNotice(t.pricing.oauthFailed);
    } finally {
      setBusy(false);
    }
  }

  if (!GOOGLE_CLIENT_ID && !APPLE_CLIENT_ID) return null;

  const appleBlocked = Boolean(APPLE_CLIENT_ID) && !appleHttps;

  return (
    <div className="space-y-2">
      {GOOGLE_CLIENT_ID ? (
        <div className="relative min-h-11 overflow-hidden rounded-full border border-white/15">
          <div className="pointer-events-none flex min-h-11 items-center justify-center px-4 text-sm">
            {t.pricing.continueGoogle}
          </div>
          <div ref={googleHost} className="absolute inset-0 opacity-[0.02]" />
        </div>
      ) : null}
      {APPLE_CLIENT_ID ? (
        <button
          type="button"
          disabled={busy || appleBlocked}
          onClick={() => void continueApple()}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-full border border-white/15 px-4 text-sm disabled:opacity-40"
        >
          {t.pricing.continueApple}
        </button>
      ) : null}
      {appleBlocked ? <p className="text-sm text-(--demo-secondary)">{t.pricing.appleUnavailable}</p> : null}
      {notice ? <p className="text-sm text-(--demo-secondary)">{notice}</p> : null}
    </div>
  );
}
