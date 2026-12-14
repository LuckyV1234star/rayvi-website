import type { Metadata } from "next";
import { GalleryShell } from "@/components/GalleryShell";
import { PricingPanel } from "@/components/PricingPanel";
import { SiteFrame } from "@/components/SiteFrame";

export const metadata: Metadata = {
  title: "Plans — Rayvi",
  description: "Save 30% on the first month. Regular monthly rates apply after that.",
};

export default function PricingPage() {
  return (
    <GalleryShell>
      <SiteFrame>
        <main id="content" className="wrap pricing">
          <PricingPanel />
        </main>
      </SiteFrame>
    </GalleryShell>
  );
}
