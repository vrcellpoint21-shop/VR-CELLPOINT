import { describe, expect, it } from "vitest";
import { DEFAULT_APP_SETTINGS, appSettingsSchema } from "../shared/config/settings";

describe("VRShop1 App Settings Validation", () => {
  it("validates default and custom settings", () => {
    expect(appSettingsSchema.safeParse(DEFAULT_APP_SETTINGS).success).toBe(true);
    expect(
      appSettingsSchema.safeParse({
        ...DEFAULT_APP_SETTINGS,
        supportPhone: "123",
      }).success
    ).toBe(false);
    expect(
      appSettingsSchema.safeParse({
        ...DEFAULT_APP_SETTINGS,
        returnPolicyTerms: "Short",
      }).success
    ).toBe(false);
  });
});
