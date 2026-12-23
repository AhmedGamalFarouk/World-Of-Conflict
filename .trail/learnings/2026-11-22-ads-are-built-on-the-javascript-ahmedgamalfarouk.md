---
title: Ads are built on the JavaScript side only; the native ads SDK stays out of the APK until the owner switches ads on
author: AhmedGamalFarouk
date: 2026-11-22
branch: main
cost: { minutes: 20, tokens: 427257 }
id: l-5eff191f
scope: repo
status: active
src: agent
touches:
  - src/client/mobile/AdPolicy.ts
  - src/client/mobile/Ads.ts
  - resources/lang/ar.json
  - tests/AndroidResources.test.ts
  - tests/client/mobile/AdPolicy.test.ts
  - tests/client/mobile/Ads.test.ts
  - tests/client/mobile/AdCallSites.test.ts
---

## Decided
The ads plan (docs/mobile/ADS.md) was reviewed and accepted with changes. The JS side (frequency policy, plugin wrapper, call sites) is built and off. The native plugin and the manifest entries wait for the owner, because installing the plugin puts Google's closed ads SDK and the merged AD_ID permission into every APK whatever the JS switch says. The filed "no ads / no advertising ID" Play declarations, privacy.html and the AGPL question are about the binary, so the dependency is the real switch.
Ads only follow a finished game (result card PLAY AGAIN / QUIT TO MENU, or EXIT TO HOME after the result was closed). They never follow a mid-game exit, abandon or a Back exit. There are no ads in a launch that began with fewer than 3 finished games. The UMP consent runs after the usage-stats question, never as the same dialog.

## Tried and ruled out
Plugin 8.3+/8.4.x: 8.3 adds an extra native UI engine, and 8.4 had six releases in two days. The pin is 8.2.1.
A const holding the build-time unit id: Rolldown folds it to "" but keeps every function body. Each export has to test the define literal itself, or the ad calls stay in the bundle.

## Watch out
A page load is not a launch, because each game ends with a reload to home. The "games at launch" count is taken on the first page of the launch and kept in sessionStorage.
The AdMob SDK crashes at startup without its APPLICATION_ID meta-data, so the dependency and the manifest id must land together.

In the code: src/client/mobile/Ads.ts, src/client/mobile/AdPolicy.ts, tests/AndroidResources.test.ts asserts no gms.ads/AD_ID; check with grep -rlE 'AdMob|wc\.ads' dist-mobile after npm run build-mobile.
