/**
 * Ensures redirect targets remain internal relative paths (prevents open redirects).
 */
export function sanitizeRedirectPath(raw: string | undefined, fallback = "/dashboard"): string {
  if (!raw || typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return fallback;
  return trimmed;
}
