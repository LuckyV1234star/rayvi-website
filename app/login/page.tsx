import type { Metadata } from "next";
import { GalleryShell } from "@/components/GalleryShell";
import { LoginPanel } from "@/components/LoginPanel";
import { SiteFrame } from "@/components/SiteFrame";

export const metadata: Metadata = {
  title: "Log in — Rayvi",
  description: "Sign in to Rayvi.",
};

export default function LoginPage() {
  return (
    <GalleryShell>
      <SiteFrame homeward>
        <main id="content" className="wrap pricing">
          <LoginPanel />
        </main>
      </SiteFrame>
    </GalleryShell>
  );
}
