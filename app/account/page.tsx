import type { Metadata } from "next";
import { AccountPanel } from "@/components/AccountPanel";
import { GalleryShell } from "@/components/GalleryShell";
import { SiteFrame } from "@/components/SiteFrame";

export const metadata: Metadata = {
  title: "Account — Rayvi",
  description: "Your Rayvi account.",
};

export default function AccountPage() {
  return (
    <GalleryShell>
      <SiteFrame homeward>
        <AccountPanel />
      </SiteFrame>
    </GalleryShell>
  );
}
