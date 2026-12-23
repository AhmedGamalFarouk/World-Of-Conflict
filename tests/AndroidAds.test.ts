import { afterEach, describe, expect, it, vi } from "vitest";
import {
  androidAds,
  TEST_ADMOB_APP,
  TEST_ADMOB_UNIT,
} from "../scripts/androidAds";

afterEach(() => vi.unstubAllEnvs());

describe("native ads build configuration", () => {
  it("excludes the native SDK and metadata unless ads are enabled", async () => {
    vi.stubEnv("WC_ADMOB_INTERSTITIAL", "");
    vi.resetModules();
    const { default: config } = await import("../capacitor.config");
    expect(androidAds({})).toBeNull();
    expect(config.includePlugins).not.toContain("@capacitor-community/admob");
    expect(config.plugins?.AdMob).toBeUndefined();
    expect(config.includePlugins).toEqual([
      "@capacitor/app",
      "@capacitor/haptics",
    ]);
  });

  it("uses Google's test app and unit together", async () => {
    vi.stubEnv("WC_ADMOB_INTERSTITIAL", TEST_ADMOB_UNIT);
    vi.resetModules();
    const { default: config } = await import("../capacitor.config");
    expect(androidAds({ WC_ADMOB_INTERSTITIAL: TEST_ADMOB_UNIT })).toEqual({
      unitId: TEST_ADMOB_UNIT,
      appId: TEST_ADMOB_APP,
    });
    expect(config.includePlugins).toContain("@capacitor-community/admob");
    expect(config.plugins?.AdMob).toEqual({ appId: TEST_ADMOB_APP });
  });

  it("refuses the test unit in a release: a leftover variable must not add the SDK", () => {
    expect(() =>
      androidAds({ WC_ADMOB_INTERSTITIAL: TEST_ADMOB_UNIT, WC_RELEASE: "1" }),
    ).toThrow("unset it");
    expect(androidAds({ WC_RELEASE: "1" })).toBeNull();
  });

  it("refuses a live unit without an explicit live switch", () => {
    expect(() =>
      androidAds({
        WC_ADMOB_INTERSTITIAL: "ca-app-pub-0000000000000000/0000000000",
      }),
    ).toThrow("Live ads are disabled");
  });

  it("refuses missing, malformed or mismatched live IDs", () => {
    const env = {
      WC_ADMOB_LIVE: "1",
      WC_ADMOB_INTERSTITIAL: "ca-app-pub-0000000000000000/0000000000",
    };
    for (const appId of ["", "bad", "ca-app-pub-1111111111111111~0000000000"]) {
      expect(() => androidAds({ ...env, WC_ADMOB_APP_ID: appId })).toThrow(
        "matching",
      );
    }
    expect(
      androidAds({
        ...env,
        WC_ADMOB_APP_ID: "ca-app-pub-0000000000000000~0000000000",
      }),
    ).toEqual({
      unitId: env.WC_ADMOB_INTERSTITIAL,
      appId: "ca-app-pub-0000000000000000~0000000000",
    });
  });
});
