import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The native AdMob plugin is the only thing faked: registerPlugin hands back
// this object, as Capacitor does for a plugin in the APK.
const listeners = new Map<string, () => void>();
const plugin = {
  requestConsentInfo: vi.fn(),
  showConsentForm: vi.fn(),
  showPrivacyOptionsForm: vi.fn(async () => {}),
  initialize: vi.fn(async () => {}),
  prepareInterstitial: vi.fn(async () => ({})),
  showInterstitial: vi.fn(async () => {
    queueMicrotask(() => listeners.get("interstitialAdDismissed")?.());
  }),
  addListener: vi.fn(async (event: string, fn: () => void) => {
    listeners.set(event, fn);
    return { remove: async () => void listeners.delete(event) };
  }),
};
const registerPlugin = vi.fn(() => plugin);
vi.mock("@capacitor/core", () => ({
  Capacitor: { isNativePlatform: () => true },
  registerPlugin,
}));

const consent = (over: object = {}) => ({
  status: "OBTAINED",
  canRequestAds: true,
  privacyOptionsRequirementStatus: "NOT_REQUIRED",
  ...over,
});

async function load(opts: { unit?: string; finished?: number } = {}) {
  vi.resetModules();
  vi.stubGlobal("__WC_ADMOB_INTERSTITIAL__", opts.unit ?? "ca-app-pub-1/2");
  const { gameEnded } = await import("../../../src/client/mobile/PlayStats");
  for (let i = 0; i < (opts.finished ?? 5); i++) gameEnded("win", 60, 50);
  return import("../../../src/client/mobile/Ads");
}

/** Home screen, then a game that ends: the result shows. */
async function finishGame(opts: { unit?: string; finished?: number } = {}) {
  const ads = await load(opts);
  await ads.initAds();
  const { gameEnded } = await import("../../../src/client/mobile/PlayStats");
  gameEnded("win", 60, 50);
  ads.adGameFinished();
  return ads;
}

describe("Ads", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    listeners.clear();
    vi.clearAllMocks();
    plugin.requestConsentInfo.mockResolvedValue(consent());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("a build without a unit id has no plugin and makes no calls", async () => {
    const ads = await finishGame({ unit: "" });
    await ads.showAdAfterGame({ saving: false });
    expect(registerPlugin).not.toHaveBeenCalled();
    expect(plugin.requestConsentInfo).not.toHaveBeenCalled();
    expect(plugin.showInterstitial).not.toHaveBeenCalled();
  });

  it("after a finished game: consent, then the SDK, then a test ad in a dev build", async () => {
    const ads = await finishGame();
    expect(plugin.initialize).toHaveBeenCalledWith(
      expect.objectContaining({
        initializeForTesting: true,
        maxAdContentRating: "Teen",
        tagForChildDirectedTreatment: false,
      }),
    );
    expect(plugin.prepareInterstitial).toHaveBeenCalledWith({
      adId: "ca-app-pub-3940256099942544/1033173712",
      isTesting: true,
    });
    await ads.showAdAfterGame({ saving: false });
    expect(plugin.showInterstitial).toHaveBeenCalledTimes(1);
    // Waited for the dismiss, then let go of the listeners.
    expect(listeners.size).toBe(0);
  });

  it("one ad per game, even when the player taps twice", async () => {
    const ads = await finishGame();
    await Promise.all([
      ads.showAdAfterGame({ saving: false }),
      ads.showAdAfterGame({ saving: false }),
    ]);
    expect(plugin.showInterstitial).toHaveBeenCalledTimes(1);
  });

  it("asks for consent on the first launch never", async () => {
    await finishGame({ finished: 0 });
    expect(plugin.requestConsentInfo).not.toHaveBeenCalled();
    expect(plugin.prepareInterstitial).not.toHaveBeenCalled();
  });

  it("shows the consent form when UMP needs one, and no ads when refused", async () => {
    plugin.requestConsentInfo.mockResolvedValue(
      consent({ status: "REQUIRED", isConsentFormAvailable: true }),
    );
    plugin.showConsentForm.mockResolvedValue(
      consent({
        canRequestAds: false,
        privacyOptionsRequirementStatus: "REQUIRED",
      }),
    );
    const ads = await finishGame();
    expect(plugin.showConsentForm).toHaveBeenCalled();
    expect(plugin.initialize).not.toHaveBeenCalled();
    expect(plugin.prepareInterstitial).not.toHaveBeenCalled();
    expect(ads.adPrivacyOptionsRequired()).toBe(true);
  });

  it("no ad on a mid-game exit", async () => {
    const ads = await load();
    await ads.initAds();
    await ads.showAdAfterGame({ saving: false });
    expect(plugin.showInterstitial).not.toHaveBeenCalled();
  });

  it("discards a prepared ad and rechecks consent after privacy choices change", async () => {
    const ads = await finishGame();
    plugin.requestConsentInfo.mockResolvedValue(
      consent({ canRequestAds: false }),
    );
    await ads.showAdPrivacyOptions();
    await ads.showAdAfterGame({ saving: false });
    expect(plugin.showPrivacyOptionsForm).toHaveBeenCalledOnce();
    expect(plugin.requestConsentInfo).toHaveBeenCalledTimes(2);
    expect(plugin.showInterstitial).not.toHaveBeenCalled();
  });

  it("no ad while a save is written", async () => {
    const ads = await finishGame();
    await ads.showAdAfterGame({ saving: true });
    expect(plugin.showInterstitial).not.toHaveBeenCalled();
  });

  it("a load that fails or is still running at the tap is skipped", async () => {
    plugin.prepareInterstitial.mockRejectedValueOnce(new Error("no fill"));
    let ads = await finishGame();
    await ads.showAdAfterGame({ saving: false });
    expect(plugin.showInterstitial).not.toHaveBeenCalled();

    sessionStorage.clear();
    localStorage.clear();
    plugin.prepareInterstitial.mockReturnValueOnce(new Promise(() => {}));
    ads = await finishGame();
    await ads.showAdAfterGame({ saving: false }); // no wait for the load
    expect(plugin.showInterstitial).not.toHaveBeenCalled();
  });

  it("a plugin error on show never reaches the game", async () => {
    plugin.showInterstitial.mockRejectedValueOnce(new Error("not implemented"));
    const ads = await finishGame();
    await expect(ads.showAdAfterGame({ saving: false })).resolves.toBe(
      undefined,
    );
  });

  it("the next game right after an ad gets none", async () => {
    let ads = await finishGame();
    await ads.showAdAfterGame({ saving: false });
    ads = await finishGame({ finished: 0 }); // same launch, next page
    await ads.showAdAfterGame({ saving: false });
    expect(plugin.showInterstitial).toHaveBeenCalledTimes(1);
  });
});
