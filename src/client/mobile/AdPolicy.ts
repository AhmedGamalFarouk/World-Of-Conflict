// When an interstitial may show (docs/mobile/ADS.md). Pure: Ads.ts gathers
// the inputs. Every rule here is a "never"; all must pass.

/** No ads in a launch that began with fewer finished games. */
export const FREE_GAMES = 3;
/** At most one ad per this many finished games. */
export const GAMES_PER_AD = 2;
/** At least this long between two ads. */
export const MIN_MS_BETWEEN_ADS = 4 * 60_000;

export interface AdMoment {
  /** A game finished (win or elimination) and its result was shown. */
  gameOver: boolean;
  /** A save write is in flight. */
  saving: boolean;
  /** UMP consent allows ads and the SDK is up. */
  canRequestAds: boolean;
  /** Finished games when this launch began. */
  gamesAtLaunch: number;
  /** Finished games since the last ad, this one included. */
  gamesSinceAd: number;
  /** Since the last ad; large when there was none. */
  msSinceAd: number;
}

export function adAllowed(m: AdMoment): boolean {
  return (
    m.gameOver &&
    !m.saving &&
    m.canRequestAds &&
    m.gamesAtLaunch >= FREE_GAMES &&
    m.gamesSinceAd >= GAMES_PER_AD &&
    m.msSinceAd >= MIN_MS_BETWEEN_ADS
  );
}
