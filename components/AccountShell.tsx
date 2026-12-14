"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { useLocale } from "@/components/GalleryShell";

export function AccountShell({
  section,
  children,
}: {
  section: "profile" | "billing" | "keys";
  children: ReactNode;
}) {
  const { t } = useLocale();
  const items = [
    { id: "profile" as const, href: "/account", label: t.account.profile, icon: "user-round" },
    { id: "billing" as const, href: "/account/billing", label: t.account.planAndBilling, icon: "credit-card" },
    { id: "keys" as const, href: "/account/keys", label: t.account.apiKeys, icon: "key-round" },
  ];

  return (
    <main id="content" className="wrap billing">
      <aside>
        <h2>{t.account.title}</h2>
        {items.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            className={item.id === section ? "selected" : undefined}
            aria-current={item.id === section ? "page" : undefined}
          >
            <Icon name={item.icon} />
            <span>{item.label}</span>
          </Link>
        ))}
      </aside>
      <div className="account">{children}</div>
    </main>
  );
}
