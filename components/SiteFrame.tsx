"use client";

import type { ReactNode } from "react";
import { Footer } from "@/components/Footer";
import { SiteHeader } from "@/components/SiteHeader";

export function SiteFrame({
  children,
  homeward = false,
  skipHref = "#content",
}: {
  children: ReactNode;
  homeward?: boolean;
  skipHref?: string;
}) {
  return (
    <>
      <SiteHeader homeward={homeward} skipHref={skipHref} />
      {children}
      <Footer />
    </>
  );
}
