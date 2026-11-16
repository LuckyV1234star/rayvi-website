import type { Metadata } from "next";
import { BillingDesk } from "@/components/BillingDesk";
import { Footer } from "@/components/Footer";
import { GalleryShell } from "@/components/GalleryShell";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "Billing — Rayvi",
  description: "Manage your Rayvi plan.",
};

export default function BillingPage() {
  return (
    <GalleryShell>
      <SiteHeader />
      <main id="content" className="px-5 py-16">
        <BillingDesk />
      </main>
      <Footer />
    </GalleryShell>
  );
}
