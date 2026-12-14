import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./site.css";
import "./show.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://rayvi.net"),
  title: "Rayvi — your personal AI assistant",
  description:
    "Log expenses and set reminders in chat. Review schedule changes before they happen.",
};

export const viewport: Viewport = {
  themeColor: "#101118",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full scroll-smooth">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
