"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "@/components/GalleryShell";
import { apiFetch, type AccountProfile } from "@/lib/billing";
import { PUBLIC_API_BASE } from "@/lib/site";
import { clearAccessToken, readAccessToken } from "@/lib/session";

export function AccountPanel() {
  const { t } = useLocale();
  const router = useRouter();
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const token = readAccessToken();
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
  }, [router, t.account.failed]);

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

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <h1 className="text-4xl font-medium tracking-tight">{t.account.title}</h1>
      {profile ? (
        <>
          <p>
            <span className="text-muted">{t.account.email}</span>
            <span className="mt-1 block">{profile.email || "—"}</span>
          </p>
          <p>
            <span className="text-muted">{t.account.methods}</span>
            <span className="mt-1 block">{methods.join(" · ") || "—"}</span>
          </p>
          <Link href="/account/billing" className="inline-flex min-h-11 items-center underline">
            {t.account.openBilling}
          </Link>
        </>
      ) : (
        <p className="text-muted">{notice || t.account.loading}</p>
      )}
      <button type="button" className="min-h-11 self-start text-sm underline" onClick={() => void logout()}>
        {t.account.logout}
      </button>
    </div>
  );
}
