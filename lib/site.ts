export const PUBLIC_API_BASE =
  process.env.NEXT_PUBLIC_API_BASE?.replace(/\/$/, "") || "https://api.rayvi.net";

// Public Checkout stays off until live keys. A later change may read
// process.env.NEXT_PUBLIC_CHECKOUT === "true". Unset, empty, or "false" stay off.
export const PUBLIC_CHECKOUT: boolean = false;
