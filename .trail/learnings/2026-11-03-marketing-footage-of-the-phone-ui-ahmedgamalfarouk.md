---
title: "Marketing footage of the phone UI is captured from the dev build at phone size, by a script, outside the repo"
author: AhmedGamalFarouk
date: 2026-11-03
branch: main
cost: { minutes: 37, tokens: 372993 }
id: l-70b944bf
scope: repo
status: active
src: agent
touches:
  - docs/mobile/promo-video-prompt.md
  - promo/tools/probe.mjs
  - promo/tools/capture.mjs
  - promo/directions/directions.md
  - promo/treatment.md
  - promo/index.html
  - promo/out/share/share.md
---

## Decided
Promo and store footage comes from a real single-player game in desktop Chrome with the GPU on, driven by a Playwright script (promo/tools/capture.mjs), at 960x540 CSS px with deviceScaleFactor 2 so frames are 1920x1080. HUD-free map shots hide every element but the canvas with a class toggle, not a canvas element screenshot (that still includes the HUD drawn over it).

## Tried and ruled out
- A 1920x1080 viewport: the mobile shell then shows upstream's desktop top bar ("vx.xx.xx"); the phone layout only appears at phone-like sizes.
- Headless SwiftShader (run-openfront's default): fine for tests, but screenshots at 2x stall the turn loop; the GPU (--use-angle=d3d11) is needed for a usable frame rate.
- Expanding toward the first unowned tile found: it often picks unreachable land and the player stalls; aim at the nearest land that is not yours (empty land expands, a nation's land attacks).

## Watch out
Writing files under the repo while `npm run dev` runs can crash Vite's watcher (EBUSY on Windows); the game already loaded keeps running, but write captures to %TEMP% and restart the server before the next page load. The tutorial coach overlays the first minute unless its Skip button is tapped. The home name field shows the raw key MOBILE.COMMANDER on first load in this build.

In the code: promo/tools/capture.mjs (CAP_OUT, CAP_DIFF env; args: minutes, "lapse"), promo/materials.md.
