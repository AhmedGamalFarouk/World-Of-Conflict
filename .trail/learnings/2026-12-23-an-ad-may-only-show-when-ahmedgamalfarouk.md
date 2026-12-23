---
title: "An ad may only show when the player quits to the menu, and only if it is already loaded"
author: AhmedGamalFarouk
date: 2026-12-23
branch: main
cost: { minutes: 48, tokens: 383851 }
id: l-94762ebd
scope: repo
status: active
replaces: l-5eff191f
src: agent
touches:
  - docs/mobile/store/play/03-tap-to-attack.png
  - docs/mobile/store/play/06-pick-up-where-you-left-off.png
---

## Decided
Ads stay off by default and the native ads SDK stays out of the default APK. With ads on, the only placement is QUIT TO MENU on the result card, and only when the ad finished loading before the tap. PLAY AGAIN, the pause card's EXIT TO HOME and Android Back never show one. Reason: Google Play bans unexpected full-screen ads when the player has chosen to do something else, and an ad arriving up to 1.5 s after a tap feels exactly like that.
The npm package is installed now, but it is not the switch: the native sync leaves the plugin out unless the ads variable is set for the build. A release build refuses Google's test unit, so a variable left over from a local ads test cannot put the SDK and the advertising ID permission into a "no ads" upload.
In the code: `src/client/mobile/Ads.ts`, `AdPolicy.ts`, `WinModal._handleExit`, `scripts/androidAds.ts` (`WC_ADMOB_INTERSTITIAL`, `WC_ADMOB_LIVE`, `WC_RELEASE`).

## Tried and ruled out
Waiting for an ad still loading at the tap. Plugin 8.3+/8.4.x: 8.3 adds an extra native UI engine, and 8.4 had six releases in two days; the pin is 8.2.1. A const holding the build-time unit id: the bundler folds it to "" but keeps every function body, so each export tests the define literal itself.

## Watch out
A page load is not a launch, because each game ends with a reload to home: the "games at launch" count is taken on the launch's first page and kept in sessionStorage. Google's closed ads SDK against the game's AGPL licence is still unsettled; that is the owner's decision before ads are ever switched on.
