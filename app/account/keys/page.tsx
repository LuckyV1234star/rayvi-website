import type { Metadata } from "next";
import { ApiKeyPanel } from "@/components/ApiKeyPanel";
import { GalleryShell } from "@/components/GalleryShell";
import { SiteFrame } from "@/components/SiteFrame";

export const metadata: Metadata = {
  title: "API keys — Rayvi",
  description: "The webhook key for your Rayvi account.",
};

export default function ApiKeyPage() {
  return (
    <GalleryShell>
      <SiteFrame homeward>
        <ApiKeyPanel />
      </SiteFrame>
    </GalleryShell>
  );
}
