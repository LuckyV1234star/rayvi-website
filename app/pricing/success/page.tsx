import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { GalleryShell } from "@/components/GalleryShell";
import { PricingPanel } from "@/components/PricingPanel";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "Payment — Rayvi",
  description: "Rayvi checks the subscription after Stripe Checkout.",
};

export default function PricingSuccessPage() {
  return (
    <GalleryShell>
      <SiteHeader />
      <main id="content" className="px-5 py-16">
        <PricingPanel confirm />
      </main>
      <Footer />
    </GalleryShell>
  );
}
