import * as SecureStore from "expo-secure-store";
import { MobileUser } from "../../features/auth/services/auth";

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

export interface AccountSettingsState {
  notifications: {
    orderUpdates: boolean;
    promotions: boolean;
    priceAlerts: boolean;
    newsletter: boolean;
  };
  privacy: {
    profileVisible: boolean;
    showPurchaseHistory: boolean;
  };
  preferences: {
    darkMode: boolean;
    language: string;
    currency: string;
  };
}

export const DEFAULT_ACCOUNT_SETTINGS: AccountSettingsState = {
  notifications: {
    orderUpdates: true,
    promotions: true,
    priceAlerts: false,
    newsletter: false,
  },
  privacy: {
    profileVisible: true,
    showPurchaseHistory: false,
  },
  preferences: {
    darkMode: false,
    language: "English",
    currency: "INR",
  },
};

const ACCOUNT_SETTINGS_KEY = "vrcell_account_settings_v1";

export async function saveAccountSettings(
  settings: AccountSettingsState
): Promise<void> {
  try {
    await SecureStore.setItemAsync(ACCOUNT_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors on unsupported platforms
  }
}

export async function loadAccountSettings(): Promise<AccountSettingsState> {
  try {
    const raw = await SecureStore.getItemAsync(ACCOUNT_SETTINGS_KEY);
    if (!raw) return DEFAULT_ACCOUNT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AccountSettingsState>;
    return {
      notifications: {
        ...DEFAULT_ACCOUNT_SETTINGS.notifications,
        ...(parsed.notifications ?? {}),
      },
      privacy: {
        ...DEFAULT_ACCOUNT_SETTINGS.privacy,
        ...(parsed.privacy ?? {}),
      },
      preferences: {
        ...DEFAULT_ACCOUNT_SETTINGS.preferences,
        ...(parsed.preferences ?? {}),
      },
    };
  } catch {
    return DEFAULT_ACCOUNT_SETTINGS;
  }
}

export async function refreshMobileAccessToken(
  apiBase: string
): Promise<string | null> {
  if (!apiBase) return null;
  try {
    const saved = await loadMobileSession();
    if (!saved?.refreshToken) return null;
    const res = await fetch(`${apiBase}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: saved.refreshToken }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      accessToken?: string;
      customerType?: MobileUser["customerType"];
    };
    if (!json.accessToken) return null;
    await saveMobileSession({
      accessToken: json.accessToken,
      refreshToken: saved.refreshToken,
      user: json.customerType
        ? { ...saved.user, customerType: json.customerType }
        : saved.user,
    });
    return json.accessToken;
  } catch {
    return null;
  }
}
