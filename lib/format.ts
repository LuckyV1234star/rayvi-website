import type { Locale } from "@/lib/copy";

export function formatLongDate(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  if (locale === "zh-Hant") {
    return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日`;
  }
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatMonthDay(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  if (locale === "zh-Hant") return `${date.getMonth() + 1} 月 ${date.getDate()} 日`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function firstMonthAmount(price: string): string {
  const cents = Math.round(Number(price) * 70);
  return (cents / 100).toFixed(2);
}
