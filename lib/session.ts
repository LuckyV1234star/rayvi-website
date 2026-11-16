export const ACCESS_TOKEN_KEY = "rayviAccessToken";

export function readAccessToken(): string {
  if (typeof window === "undefined") return "";
  return window.sessionStorage.getItem(ACCESS_TOKEN_KEY) || "";
}

function notifySession(): void {
  window.dispatchEvent(new Event("rayvi-session"));
}

export function writeAccessToken(token: string): void {
  window.sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
  notifySession();
}

export function clearAccessToken(): void {
  window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  notifySession();
}

export function subscribeSession(onChange: () => void): () => void {
  window.addEventListener("rayvi-session", onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener("rayvi-session", onChange);
    window.removeEventListener("storage", onChange);
  };
}
