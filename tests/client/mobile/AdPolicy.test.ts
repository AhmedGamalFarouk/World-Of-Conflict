import { describe, expect, it } from "vitest";
import {
  adAllowed,
  type AdMoment,
  FREE_GAMES,
  GAMES_PER_AD,
  MIN_MS_BETWEEN_ADS,
} from "../../../src/client/mobile/AdPolicy";

const ok: AdMoment = {
  gameOver: true,
  saving: false,
  canRequestAds: true,
  gamesAtLaunch: FREE_GAMES,
  gamesSinceAd: GAMES_PER_AD,
  msSinceAd: MIN_MS_BETWEEN_ADS,
};

describe("AdPolicy", () => {
  it("allows an ad at a finished game's break once every limit is met", () => {
    expect(adAllowed(ok)).toBe(true);
  });

  it.each<[string, Partial<AdMoment>]>([
    ["during spawn, play or a mid-game exit", { gameOver: false }],
    ["while a save write is in flight", { saving: true }],
    ["without consent", { canRequestAds: false }],
    ["on the first launch", { gamesAtLaunch: 0 }],
    ["in the first N finished games", { gamesAtLaunch: FREE_GAMES - 1 }],
    ["more than once per two finished games", { gamesSinceAd: 1 }],
    ["within 4 minutes of the last ad", { msSinceAd: MIN_MS_BETWEEN_ADS - 1 }],
    ["when the clock went back", { msSinceAd: -1 }],
  ])("never %s", (_, change) => {
    expect(adAllowed({ ...ok, ...change })).toBe(false);
  });
});
