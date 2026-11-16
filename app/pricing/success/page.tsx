import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { GalleryShell } from "@/components/GalleryShell";
import { PricingPanel } from "@/components/PricingPanel";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "Pricing — Rayvi",
  description: "Monthly Rayvi plans. The first month is 30% off.",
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
