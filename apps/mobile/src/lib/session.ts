import * as SecureStore from "expo-secure-store";
import { MobileUser } from "./auth";

const SESSION_KEY = "vrcell_mobile_session_v1";
const REGISTERED_MOBILES_KEY = "vrcell_registered_mobiles_v1";
const memoryRegisteredMobiles = new Set<string>(["9876543210"]);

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

export async function saveRegisteredMobile(mobileNumber: string): Promise<void> {
  const normalized = mobileNumber.replace(/\D/g, "").slice(-10);
  if (!/^\d{10}$/.test(normalized)) return;
  memoryRegisteredMobiles.add(normalized);
  try {
    const raw = await SecureStore.getItemAsync(REGISTERED_MOBILES_KEY);
    const list = raw ? (JSON.parse(raw) as string[]) : [];
    if (!list.includes(normalized)) {
      list.push(normalized);
      await SecureStore.setItemAsync(REGISTERED_MOBILES_KEY, JSON.stringify(list));
    }
  } catch {
    // Ignore storage errors on unsupported platforms
  }
}

export async function isLocallyRegisteredMobile(
  mobileNumber: string
): Promise<boolean> {
  const normalized = mobileNumber.replace(/\D/g, "").slice(-10);
  if (memoryRegisteredMobiles.has(normalized)) return true;
  try {
    const raw = await SecureStore.getItemAsync(REGISTERED_MOBILES_KEY);
    if (!raw) return false;
    const list = JSON.parse(raw) as string[];
    return Array.isArray(list) && list.includes(normalized);
  } catch {
    return false;
  }
}
