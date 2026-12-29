---
title: "Shipped maps are pinned to the save rules number one by one, so a changed map can't quietly break saved games"
author: AhmedGamalFarouk
date: 2026-12-29
branch: closed-test-prep
cost: { minutes: 44, tokens: 479873 }
id: l-56df9a87
scope: repo
status: active
src: agent
touches:
  - docs/mobile/ANDROID.md
  - docs/mobile/NEXT-STEPS.md
  - src/client/mobile/SaveStore.ts
  - tests/SaveResume.test.ts
  - tests/client/RewardTrack.test.ts
  - AGENTS.md
  - docs/mobile/GAMIFICATION-TASKS.md
  - docs/mobile/PLAY-SUBMISSION.md
  - docs/mobile/STORE-LISTING.md
---

## Decided
A changed or removed shipped map now fails a test until the save rules number is bumped. Before, this was a bump-by-hand rule, because the scripted game that guards the rules plays a test map. Each map has its own digest, so the failure names the map. A newly shipped map only needs its own entry, not a bump: no existing save was played on it.

In the code: "shipped map data" in tests/SaveResume.test.ts, `RULES_VERSION` in src/client/mobile/SaveStore.ts. The digest covers map.bin, map4x.bin, map16x.bin and manifest.json (line endings normalised), not the thumbnail.

## Tried and ruled out
- One digest over all maps: it can't say which map changed, and adding a map would look like a rules change.

## Watch out
- Never only update a digest: bump the rules number with it, in both pins of that test file.
- Resume in a long World game was checked on an emulator only (2 GB RAM, game minute 18, two force-stops). A real 4 GB phone is still untested, and memory is the thing to watch: 430 to 590 MB in use.
- When driving the app through WebView devtools, `eval` is blocked by the page's security policy and each try fills the in-app error log, pushing real entries out.
- The emulator's app data can be all 0-byte files before a test starts; check the backup's size so an empty restore isn't mistaken for data loss.
