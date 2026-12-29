---
title: Store screenshots are captured on a GPU emulator and framed with a small HTML page
author: AhmedGamalFarouk
date: 2026-12-23
branch: closed-test-prep
cost: { minutes: 28, tokens: 209590 }
id: l-8a7e442d
scope: repo
status: active
src: agent
touches:
  - AGENTS.md
  - docs/mobile/ANDROID.md
  - docs/mobile/GAMIFICATION-TASKS.md
  - docs/mobile/NEXT-STEPS.md
  - docs/mobile/PLAY-SUBMISSION.md
  - docs/mobile/STORE-LISTING.md
  - docs/mobile/promo-video-prompt.md
  - docs/mobile/store/play/03-tap-to-attack.png
---

## Decided
Store screenshots come from the real app on an Android emulator, then a small HTML page rendered in Chrome adds the headline and frame. A debug build is fine because only the About screen shows its DEV BUILD label.

In the code: images are in docs/mobile/store/play/, 1920x1080. Frame: 1694x755 at x=113, y=291, 2px gilt border, 20px radius, for a 2424x1080 capture. Headline: Barlow Condensed 800 at 132px, kicker 700 at 32px, on the Night gradient. Fonts come from node_modules/@fontsource/barlow-condensed. No composer script is in the repo.

## Tried and ruled out
- The emulator's software graphics: the game reports that hardware acceleration is off. Start it with `-gpu host`.
- The first seconds of a match for the attack shot: the map is empty. About five minutes into a Europe match shows nations, an alliance and an attack.
- "15 maps of real geography" as a caption: Mars and Pangaea are not real geography, so it says "15 maps".

## Watch out
- Look at the Arabic home screen on a device after moving any icon. Upstream's right-side class beats a logical inset in right-to-left layout, so set both sides; the unit tests do not see this.
- Back up the emulator's app data before playing on it, and restore it afterwards.
