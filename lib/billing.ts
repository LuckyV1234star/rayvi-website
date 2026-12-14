import { PUBLIC_API_BASE } from "@/lib/site";

export type BillingStatus = {
  plan_tier: string;
  trial_active: boolean;
  trial_ends_at: string | null;
  stripe_active: boolean;
  status: string | null;
  product_id: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  pending_plan_tier?: string | null;
  provider?: string | null;
  can_subscribe: boolean;
  can_manage: boolean;
};

export type PaymentCard = {
  brand: string | null;
  last4: string | null;
  exp_month: number | null;
  exp_year: number | null;
};

export type InvoiceRow = {
  id: string | null;
  created: string | null;
  amount: number | null;
  currency: string | null;
  status: string | null;
  hosted_invoice_url: string | null;
  invoice_pdf: string | null;
};

export type AccountProfile = {
  display_name: string;
  persona_onboarded: boolean;
  email: string | null;
  sign_in_methods: string[];
};

export type UsageWeekly = {
  used_tokens: number;
  limit_tokens: number | null;
  reset_at: string;
  unlimited: boolean;
};

export type UsageSummary = {
  weekly?: UsageWeekly | null;
};

export type CharacterList = {
  characters: { kind: string }[];
  max_custom_characters: number | null;
};

export type ApiKeyStatus = {
  has_key: boolean;
  created_at: string | null;
};

export type ApiKeyIssued = {
  api_key: string;
  created_at: string;
};

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code || String(status));
  }
}

async function errorCode(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: { code?: string } | string };
    if (body.detail && typeof body.detail === "object" && body.detail.code) {
      return body.detail.code;
    }
  } catch {
    return "";
  }
  return "";
}

export async function apiFetch<T>(
  path: string,
  options: { method?: string; token?: string; body?: unknown } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  const response = await fetch(`${PUBLIC_API_BASE}${path}`, {
    method: options.method || "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  if (!response.ok) throw new ApiError(response.status, await errorCode(response));
  return (await response.json()) as T;
}
