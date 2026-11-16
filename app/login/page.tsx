import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { GalleryShell } from "@/components/GalleryShell";
import { LoginPanel } from "@/components/LoginPanel";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "Log in — Rayvi",
  description: "Sign in to Rayvi.",
};

export default function LoginPage() {
  return (
    <GalleryShell>
      <SiteHeader />
      <main id="content" className="px-5 py-16">
        <LoginPanel />
      </main>
      <Footer />
    </GalleryShell>
  );
}
