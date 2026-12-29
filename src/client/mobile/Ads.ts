// Optional interstitial ads at QUIT TO MENU after a finished game, only when
// one is already loaded (docs/mobile/ADS.md). Off in any build without
// WC_ADMOB_INTERSTITIAL: each export starts with the literal build-time check,
// so the minifier drops every call below. Talks to the native AdMob plugin
// (@capacitor-community/admob) by name, so an APK without it rejects every
// call. Any failure skips the ad: an ad never blocks the game.
import { Capacitor, registerPlugin } from "@capacitor/core";
import { adAllowed, FREE_GAMES } from "./AdPolicy";
import { appVersion, isDevBuild } from "./AppInfo";
import { readPlayStats } from "./PlayStats";

// Google's published test interstitial: dev builds never request real ads.
const TEST_UNIT = "ca-app-pub-3940256099942544/1033173712";
const LAST_AD_KEY = "wc.ads.last";
const LAUNCH_KEY = "wc.ads.launch";
// shortcut: a dismiss event that never comes strands the tap this long; a
// device check would show whether it can happen.
const CLOSE_WAIT_MS = 120_000;

// The part of the plugin this file uses (plugin 8.2.1 definitions).
interface ConsentInfo {
  status: "NOT_REQUIRED" | "OBTAINED" | "REQUIRED" | "UNKNOWN";
  isConsentFormAvailable?: boolean;
  canRequestAds: boolean;
  privacyOptionsRequirementStatus: "NOT_REQUIRED" | "REQUIRED" | "UNKNOWN";
}
interface AdMobPlugin {
  requestConsentInfo(): Promise<ConsentInfo>;
  showConsentForm(): Promise<ConsentInfo>;
  showPrivacyOptionsForm(): Promise<void>;
  initialize(options: {
    initializeForTesting: boolean;
    maxAdContentRating: "Teen";
    tagForChildDirectedTreatment: boolean;
    tagForUnderAgeOfConsent: boolean;
  }): Promise<void>;
  prepareInterstitial(options: {
    adId: string;
    isTesting: boolean;
  }): Promise<unknown>;
  showInterstitial(): Promise<void>;
  addListener(
    event: "interstitialAdDismissed" | "interstitialAdFailedToShow",
    fn: () => void,
  ): Promise<{ remove(): Promise<void> }>;
}

const plugin = __WC_ADMOB_INTERSTITIAL__
  ? registerPlugin<AdMobPlugin>("AdMob")
  : null;
const testing =
  isDevBuild(appVersion()) || __WC_ADMOB_INTERSTITIAL__ === TEST_UNIT;

let canRequestAds = false;
let privacyOptions = false;
let gameFinished = false;
let interstitial: { loaded: boolean } | null = null;
let showing: Promise<void> | null = null;

function on(): AdMobPlugin | null {
  return plugin && Capacitor.isNativePlatform() ? plugin : null;
}

const finishedGames = (): number => readPlayStats()?.finished ?? 0;

// Each game ends with a reload to home, so a page load is not a launch: the
// launch's first page notes the count; sessionStorage ends with the app.
function gamesAtLaunch(): number {
  try {
    const kept = sessionStorage.getItem(LAUNCH_KEY);
    if (kept !== null) return Number(kept) || 0;
    const n = finishedGames();
    sessionStorage.setItem(LAUNCH_KEY, String(n));
    return n;
  } catch {
    return 0; // Unreadable storage: no ads.
  }
}

function lastAd(): { games: number; at: number } {
  try {
    const s: unknown = JSON.parse(localStorage.getItem(LAST_AD_KEY) ?? "null");
    const v = s as { games?: unknown; at?: unknown } | null;
    if (typeof v?.games === "number" && typeof v.at === "number") {
      return { games: v.games, at: v.at };
    }
  } catch {
    // Unreadable: as if no ad was ever shown.
  }
  return { games: 0, at: 0 };
}

function allowed(saving: boolean): boolean {
  const last = lastAd();
  return adAllowed({
    gameOver: gameFinished,
    saving,
    canRequestAds,
    gamesAtLaunch: gamesAtLaunch(),
    gamesSinceAd: finishedGames() - last.games,
    msSinceAd: Date.now() - last.at,
  });
}

function within<T>(p: Promise<T>, ms: number, otherwise: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    p,
    new Promise<T>((r) => (timer = setTimeout(() => r(otherwise), ms))),
  ]).finally(() => clearTimeout(timer));
}

/**
 * Home screen, after the usage-stats question: consent (UMP), then the SDK.
 * Only in a launch that may show ads, so never on the first launch.
 */
export async function initAds(): Promise<void> {
  if (!__WC_ADMOB_INTERSTITIAL__) return;
  const ads = on();
  if (!ads || gamesAtLaunch() < FREE_GAMES) return;
  try {
    let info = await ads.requestConsentInfo();
    if (info.status === "REQUIRED" && info.isConsentFormAvailable) {
      info = await ads.showConsentForm();
    }
    privacyOptions = info.privacyOptionsRequirementStatus === "REQUIRED";
    if (!info.canRequestAds) return;
    await ads.initialize({
      initializeForTesting: testing,
      maxAdContentRating: "Teen",
      tagForChildDirectedTreatment: false,
      tagForUnderAgeOfConsent: false,
    });
    canRequestAds = true;
  } catch {
    // No consent answer or no SDK: no ads this page.
  }
}

/** About shows "Ad privacy choices" when UMP asks for an entry point. */
export const adPrivacyOptionsRequired = (): boolean =>
  !!__WC_ADMOB_INTERSTITIAL__ && on() !== null && privacyOptions;

export async function showAdPrivacyOptions(): Promise<void> {
  if (!__WC_ADMOB_INTERSTITIAL__) return;
  canRequestAds = false;
  interstitial = null;
  try {
    await on()?.showPrivacyOptionsForm();
    await initAds();
  } catch {
    // Nothing to show.
  }
}

/**
 * The result screen is up (call after the game is counted): loads an ad now
 * if one may show, so it can be ready by the tap away.
 */
export function adGameFinished(): void {
  if (!__WC_ADMOB_INTERSTITIAL__) return;
  gameFinished = true;
  const ads = on();
  if (!ads || !allowed(false)) return;
  const ad: { loaded: boolean } = { loaded: false };
  interstitial = ad;
  void ads
    .prepareInterstitial({
      adId: testing ? TEST_UNIT : __WC_ADMOB_INTERSTITIAL__,
      isTesting: testing,
    })
    .then(
      () => (ad.loaded = true),
      () => {},
    );
}

/**
 * QUIT TO MENU after a finished game: shows the ad if it is already loaded and
 * resolves once it closes, else at once. One ad per game; never throws.
 */
export function showAdAfterGame(o: { saving: boolean }): Promise<void> {
  if (!__WC_ADMOB_INTERSTITIAL__) return Promise.resolve();
  showing ??= (async () => {
    const ads = on();
    if (!ads || !interstitial?.loaded || !allowed(o.saving)) return;
    let close = () => {};
    const closed = new Promise<void>((r) => (close = r));
    const handles = await Promise.all([
      ads.addListener("interstitialAdDismissed", close),
      ads.addListener("interstitialAdFailedToShow", close),
    ]).catch(() => null);
    if (handles === null) return; // Could not tell when it closes.
    try {
      await ads.showInterstitial();
      try {
        localStorage.setItem(
          LAST_AD_KEY,
          JSON.stringify({ games: finishedGames(), at: Date.now() }),
        );
      } catch {
        // Not remembered: the next ad may come sooner.
      }
      await within(closed, CLOSE_WAIT_MS, undefined);
    } catch {
      // Not shown: go on.
    } finally {
      for (const h of handles) void h.remove().catch(() => {});
    }
  })();
  return showing;
}
