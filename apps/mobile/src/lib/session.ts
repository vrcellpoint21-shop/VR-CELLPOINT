import * as SecureStore from "expo-secure-store";
import { MobileUser } from "./auth";

const SESSION_KEY = "vrcell_mobile_session_v1";

export interface StoredMobileSession {
  accessToken: string;
  refreshToken: string;
  user: MobileUser;
}

export async function saveMobileSession(
  session: StoredMobileSession
): Promise<void> {
  try {
    await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage errors on unsupported platforms (e.g. web preview)
  }
}

export async function loadMobileSession(): Promise<StoredMobileSession | null> {
  try {
    const raw = await SecureStore.getItemAsync(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredMobileSession;
    if (!parsed?.user?.id) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function clearMobileSession(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(SESSION_KEY);
  } catch {
    // Ignore storage errors on unsupported platforms
  }
}
