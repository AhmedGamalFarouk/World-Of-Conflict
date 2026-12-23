---
title: "Resume checks the snapshot's own tick and game id; the desync hash was left as it is"
author: AhmedGamalFarouk
date: 2026-11-21
branch: main
cost: { minutes: 14, tokens: 143817 }
id: l-823b92d1
scope: repo
status: active
src: agent
touches:
  - tests/core/snapshot/RestoredReport.test.ts
  - src/client/mobile/ResumeWorker.ts
  - tests/client/mobile/ResumeWorker.test.ts
---

## Decided
The worker now reports the tick and game id its snapshot bytes actually held. The client compares them with the tick stored beside the snapshot in the save. On a mismatch it does not trust the stored tick: it throws that worker away, replays every saved turn, logs `save.snapshot_mismatch`, and the running saver stops writing that snapshot into later saves. A snapshot that won't restore at all is now dropped from later saves the same way.

## Tried and ruled out
Adding tile ownership to the resume desync hash. It would change every hash value, so every existing save's stored hashes would report a false resume-desync after an update. A digest of which tiles each player owns also costs a pass over the map every 10 ticks unless it is kept up incrementally. The hash already counts tiles owned per player, so it was left unchanged. A failed check is still only logged; a save is never deleted for it.

## Watch out
The saver (LocalServer) can start before or after the worker restores, so a rejected snapshot is removed in two places: from the resume object a saver not yet started reads, and from the saver already running.

In the code:
- `GameRunner.restored`, `InitializedMessage.restored` (engine-api WorkerMessages), worker init reply
- `src/client/mobile/ResumeWorker.ts` `startResumableWorker`; `AutoSaver.dropSnapshot`
- Tests: `tests/core/snapshot/RestoredReport.test.ts`, `tests/client/mobile/ResumeWorker.test.ts`
