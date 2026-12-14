"use client";

import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { GalleryShell, useLocale } from "@/components/GalleryShell";
import { SiteFrame } from "@/components/SiteFrame";
import { legalCopy, type LegalPageId } from "@/lib/legal";

const tokens = ["support@rayvi.net", "https://rayvi.net", "Privacy Policy", "私隱政策", "rayvi.net"];

function RichText({ text }: { text: string }) {
  const nodes: ReactNode[] = [];
  let rest = text;
  let index = 0;

  while (rest.length > 0) {
    let foundAt = -1;
    let found = "";
    for (const token of tokens) {
      const at = rest.indexOf(token);
      if (at !== -1 && (foundAt === -1 || at < foundAt)) {
        foundAt = at;
        found = token;
      }
    }
    if (foundAt === -1) {
      nodes.push(<span key={index}>{rest}</span>);
      break;
    }
    if (foundAt > 0) {
      nodes.push(<span key={index}>{rest.slice(0, foundAt)}</span>);
      index += 1;
    }
    if (found === "support@rayvi.net") {
      nodes.push(
        <a key={index} href="mailto:support@rayvi.net">
          {found}
        </a>,
      );
    } else if (found === "https://rayvi.net" || found === "rayvi.net") {
      nodes.push(
        <a key={index} href="https://rayvi.net">
          {found}
        </a>,
      );
    } else {
      nodes.push(
        <Link key={index} href="/privacy">
          {found}
        </Link>,
      );
    }
    rest = rest.slice(foundAt + found.length);
    index += 1;
  }

  return nodes;
}

function LegalFrame({ page }: { page: LegalPageId }) {
  const { locale } = useLocale();
  const documentCopy = legalCopy[locale][page];

  useEffect(() => {
    document.title = `${documentCopy.title} — Rayvi`;
  }, [documentCopy.title]);

  return (
    <SiteFrame>
      <main id="content" className="wrap legal">
        <article>
          <p className="effective">{documentCopy.effective}</p>
          <h1>{documentCopy.title}</h1>
          <p>
            <RichText text={documentCopy.intro} />
          </p>
          <ol>
            {documentCopy.sections.map((section) => (
              <li key={section.slice(0, 32)}>
                <RichText text={section} />
              </li>
            ))}
          </ol>
        </article>
      </main>
    </SiteFrame>
  );
}

export function LegalDocument({ page }: { page: LegalPageId }) {
  return (
    <GalleryShell>
      <LegalFrame page={page} />
    </GalleryShell>
  );
}
