export function resolveAbsoluteMediaUrl(
  url: string | null | undefined,
  requestUrl: string
): string | null {
  if (!url) return null;
  if (url.startsWith("/api/media/")) {
    try {
      const parsed = new URL(requestUrl);
      const isLocalhost =
        parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
      const envAppUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "")
        .trim()
        .replace(/\/+$/, "");
      const origin = isLocalhost && envAppUrl ? envAppUrl : parsed.origin;
      return `${origin}${url}`;
    } catch {
      return url;
    }
  }
  return url;
}
