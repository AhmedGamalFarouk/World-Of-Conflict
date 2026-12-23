// Shared by Vite and Capacitor: use shell/CI variables so both builds agree.
export const TEST_ADMOB_UNIT = "ca-app-pub-3940256099942544/1033173712";
export const TEST_ADMOB_APP = "ca-app-pub-3940256099942544~3347511713";

export function androidAds(env: NodeJS.ProcessEnv): {
  unitId: string;
  appId: string;
} | null {
  const unitId = env.WC_ADMOB_INTERSTITIAL;
  if (!unitId) return null;
  if (unitId === TEST_ADMOB_UNIT) {
    if (env.WC_RELEASE === "1") {
      throw new Error(
        "WC_ADMOB_INTERSTITIAL holds Google's test unit: unset it for a release build.",
      );
    }
    return { unitId, appId: TEST_ADMOB_APP };
  }
  if (env.WC_ADMOB_LIVE !== "1") {
    throw new Error(
      "Live ads are disabled. Use Google's test unit, or complete docs/mobile/ADS.md before setting WC_ADMOB_LIVE=1.",
    );
  }
  const appId = env.WC_ADMOB_APP_ID ?? "";
  if (
    !/^ca-app-pub-\d{16}\/\d{10}$/.test(unitId) ||
    !/^ca-app-pub-\d{16}~\d{10}$/.test(appId) ||
    appId.split("~")[0] !== unitId.split("/")[0]
  ) {
    throw new Error(
      "Set matching WC_ADMOB_APP_ID and WC_ADMOB_INTERSTITIAL IDs.",
    );
  }
  return { unitId, appId };
}
