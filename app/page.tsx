import { SiteFrame } from "@/components/SiteFrame";
import { GalleryShell } from "@/components/GalleryShell";
import { Hero } from "@/components/Hero";
import { HomeShowcase } from "@/components/HomeShowcase";

export default function Home() {
  return (
    <GalleryShell>
      <SiteFrame skipHref="#demo">
        <div className="hero-clip">
          <Hero />
        </div>
        <HomeShowcase />
      </SiteFrame>
    </GalleryShell>
  );
}
