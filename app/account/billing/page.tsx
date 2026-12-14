import type { Metadata } from "next";
import { BillingDesk } from "@/components/BillingDesk";
import { GalleryShell } from "@/components/GalleryShell";
import { SiteFrame } from "@/components/SiteFrame";

export const metadata: Metadata = {
  title: "Plan and billing — Rayvi",
  description: "Manage your Rayvi plan.",
};

export default function BillingPage() {
  return (
    <GalleryShell>
      <SiteFrame homeward>
        <BillingDesk />
      </SiteFrame>
    </GalleryShell>
  );
}
