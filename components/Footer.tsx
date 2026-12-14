"use client";

import Link from "next/link";
import { useLocale } from "@/components/GalleryShell";

export function Footer() {
  const { t } = useLocale();

  return (
    <footer>
      <div className="wrap foot">
        <span>© 2026 Rayvi</span>
        <Link href="/privacy">{t.footer.privacy}</Link>
        <Link href="/terms">{t.footer.terms}</Link>
        <Link href="/support">{t.footer.support}</Link>
        <Link href="/account/billing">{t.footer.billing}</Link>
      </div>
    </footer>
  );
}
