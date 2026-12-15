"use client";

import { Icon } from "@/components/Icon";
import { useLocale } from "@/components/GalleryShell";
import { firstMonthAmount } from "@/lib/format";

export const PLANS = [
  { id: "28", price: "28", characters: "one" },
  { id: "38", price: "38", allowance: "one", characters: "one" },
  { id: "48", price: "48", allowance: "two", characters: "three" },
  { id: "68", price: "68", allowance: "five", characters: "unlimited" },
] as const;

export function PlanCards({
  onSubscribe,
  busy = false,
  current,
}: {
  onSubscribe?: (planId: string) => void;
  busy?: boolean;
  current?: string;
}) {
  const { t } = useLocale();
  const names = {
    "28": t.pricing.planBasic,
    "38": t.pricing.planPlus,
    "48": t.pricing.planPro,
    "68": t.pricing.planUltra,
  } as const;
  const allowance = {
    one: t.pricing.allowanceOne,
    two: t.pricing.allowanceTwo,
    five: t.pricing.allowanceFive,
  };
  const characters = {
    one: t.pricing.charactersOne,
    three: t.pricing.charactersThree,
    unlimited: t.pricing.charactersUnlimited,
  };

  return (
    <section className="plans">
      {PLANS.map((plan) => (
        <article className="plan" key={plan.id}>
          <h2>{names[plan.id]}</h2>
          <p className="price">
            HK${plan.price}
            <small>{t.pricing.perMonthSuffix}</small>
          </p>
          <p className="offer">
            {t.pricing.firstMonthAmount.replace("{amount}", firstMonthAmount(plan.price))}
          </p>
          <ul>
            {"allowance" in plan ? (
              <li>
                <Icon name="check" />
                <span>{allowance[plan.allowance]}</span>
              </li>
            ) : null}
            <li>
              <Icon name="check" />
              <span>{characters[plan.characters]}</span>
            </li>
            {plan.id === "68" ? (
              <li>
                <Icon name="check" />
                <span>{t.pricing.extraArt}</span>
              </li>
            ) : null}
          </ul>
          {onSubscribe ? (
            <button
              className="fill"
              type="button"
              disabled={busy || current === plan.id}
              onClick={() => onSubscribe(plan.id)}
            >
              {current === plan.id ? t.pricing.current : t.pricing.subscribe}
            </button>
          ) : null}
        </article>
      ))}
    </section>
  );
}
