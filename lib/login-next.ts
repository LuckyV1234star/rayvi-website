/** Only the desktop billing hand-off may return here after sign-in. */
export const ACCOUNT_BILLING_PATH = "/account/billing";

export const LOGIN_FOR_BILLING = "/login?next=/account/billing";

/**
 * Honor `next` only when its decoded value is exactly `/account/billing`.
 * Anything else, including an absolute URL, a protocol-relative URL, another
 * path, or an encoded bypass, stays on `/account`.
 */
export function pathAfterLogin(next: string | null | undefined): string {
  if (next === ACCOUNT_BILLING_PATH) return ACCOUNT_BILLING_PATH;
  return "/account";
}
