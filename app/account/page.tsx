import type { Metadata } from "next";
import { AccountPanel } from "@/components/AccountPanel";
import { Footer } from "@/components/Footer";
import { GalleryShell } from "@/components/GalleryShell";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "Account — Rayvi",
  description: "Your Rayvi account.",
};

export default function AccountPage() {
  return (
    <GalleryShell>
      <SiteHeader />
      <main id="content" className="px-5 py-16">
        <AccountPanel />
      </main>
      <Footer />
    </GalleryShell>
  );
}
