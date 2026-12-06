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
      /^(https?:\/\/)(localhost|127\.0\.0\.1)(:\d+)?$/i,
      "$110.0.2.2$3"
    );
  }
  return raw;
}
