"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { AccountShell } from "@/components/AccountShell";
import { useLocale } from "@/components/GalleryShell";
import { apiFetch, type AccountProfile } from "@/lib/billing";
import { PUBLIC_API_BASE } from "@/lib/site";
import { clearAccessToken, readAccessToken, subscribeSession } from "@/lib/session";

export function AccountPanel() {
  const { t } = useLocale();
  const router = useRouter();
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [notice, setNotice] = useState("");
  const token = useSyncExternalStore(subscribeSession, readAccessToken, () => "");

  useEffect(() => {
    if (!token) {
      router.replace("/login");
      return;
    }
    let cancel = false;
    void apiFetch<AccountProfile>("/auth/me", { token })
      .then((body) => {
        if (!cancel) setProfile(body);
      })
      .catch(() => {
        if (!cancel) setNotice(t.account.failed);
      });
    return () => {
      cancel = true;
    };
  }, [router, t.account.failed, token]);

  async function logout() {
    const token = readAccessToken();
    clearAccessToken();
    if (token) {
      try {
        await fetch(`${PUBLIC_API_BASE}/auth/logout`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // The local session is already gone.
      }
    }
    router.replace("/");
  }

  const methods = (profile?.sign_in_methods || []).map((method) => {
    if (method === "email") return t.account.methodEmail;
    if (method === "google") return t.account.methodGoogle;
    if (method === "apple") return t.account.methodApple;
    return method;
  });

  if (!token) return null;

  return (
    <AccountShell section="profile">
      <h1>{t.account.profile}</h1>
      {profile ? (
        <div className="sheet">
          <div className="row">
            <span>{t.account.email}</span>
            <b>{profile.email || "—"}</b>
          </div>
          <div className="row">
            <span>{t.account.methods}</span>
            <b>{methods.join(" · ") || "—"}</b>
          </div>
        </div>
      ) : (
        <p className="sub">{notice || t.account.loading}</p>
      )}
      <button className="quiet" type="button" onClick={() => void logout()}>
        {t.account.logout}
      </button>
    </AccountShell>
  );
}
