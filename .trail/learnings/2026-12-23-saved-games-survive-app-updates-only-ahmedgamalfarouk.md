---
title: "Saved games survive app updates; only a change to the game's rules makes one stale"
author: AhmedGamalFarouk
date: 2026-12-23
branch: main
cost: { minutes: 1, tokens: 3875 }
id: l-8b943697
scope: repo
status: active
src: agent
touches:
  - src/client/mobile/SaveStore.ts
  - tests/SaveResume.test.ts
---

## Decided
A save is compared by a rules number instead of by the build that wrote it, because players' phones update apps on their own and a text-only update used to delete the game in progress. Saves from v0.2.0 carry no number and count as rules 1: a scripted 700-tick game gives the same state hash on the v0.2.0 engine and on the one that introduced the number.
In the code: `RULES_VERSION` and `isStale` in `src/client/mobile/SaveStore.ts`; `tests/SaveResume.test.ts` pins the hash.

## Tried and ruled out
A hash of the engine's source files as the version: it would throw saves away for a comment or a refactor.

## Watch out
When the pinned hash changes, bump the rules number in the same change; never just update the hash. The test plays a test map, so it cannot see a change to a shipped map's data: bump by hand for that.
To test an old save without a phone, serve the web app from the old APK, play, then serve the new build at the same localhost port with the same browser profile.
