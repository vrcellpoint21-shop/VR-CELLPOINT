import { Platform } from "react-native";

/**
 * Returns the configured backend API base URL, automatically rewriting
 * localhost/127.0.0.1 to 10.0.2.2 when running inside an Android Emulator.
 */
export function getApiBaseUrl(): string {
  const raw = (process.env.EXPO_PUBLIC_API_URL ?? "").trim().replace(/\/+$/, "");
  if (!raw) return "";
  if (Platform.OS === "android") {
    return raw.replace(
      /^(https?:\/\/)(?:localhost|127\.0\.0\.1)(:\d+)?$/i,
      (_match: string, proto: string, port = "") => `${proto}10.0.2.2${port}`
    );
  }
  return raw;
}

/**
 * Normalizes media URLs returned by the backend so relative `/api/...` paths or
 * `http://localhost:3000/...` origins always resolve against `getApiBaseUrl()`.
 */
export function resolveMobileMediaUrl(
  url: string | null | undefined
): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  const apiBase = getApiBaseUrl();
  if (!apiBase) return trimmed;
  if (trimmed.startsWith("/")) {
    return `${apiBase}${trimmed}`;
  }
  return trimmed.replace(
    /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(?=\/)/i,
    apiBase
  );
}
