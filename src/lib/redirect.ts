const AUTH_PATHS = new Set(["/login", "/signup"]);

/**
 * Ensures redirect targets remain safe internal relative paths.
 * Blocks protocol-relative URLs (//), backslashes (/\), control chars, and auth loops.
 */
export function sanitizeRedirectPath(raw: string | undefined, fallback = "/dashboard"): string {
  if (!raw || typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    /[\r\n\0]/.test(trimmed)
  ) {
    return fallback;
  }
  const pathname = trimmed.split(/[?#]/, 1)[0];
  if (AUTH_PATHS.has(pathname)) {
    return fallback;
  }
  return trimmed;
}
