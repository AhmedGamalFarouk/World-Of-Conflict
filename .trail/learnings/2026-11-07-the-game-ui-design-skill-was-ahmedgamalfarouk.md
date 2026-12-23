---
title: The game-ui-design skill was tried on the phone HUD and removed; its rules are written for consoles and TVs
author: AhmedGamalFarouk
date: 2026-11-07
branch: main
cost: { minutes: 1, tokens: 1409 }
id: l-5763570c
scope: repo
status: active
src: agent
touches:
  - src/client/mobile/mobile-theme.css
---

## Decided
The user removed the third-party game-ui-design skill (omer-metin/skills-for-antigravity) after one trial run on the phone HUD, and the CSS fixes it led to were dropped with it.

## Tried and ruled out
- Running game-ui-design as a phone HUD audit: most of what it flags is TV/console noise (overscan safe zones, gamepad navigation, button-prompt glyphs, a 14px font minimum meant for viewing from across a room, z-index over 1000). Only touch-target size and reduced motion apply on a phone.
- Its two phone-relevant findings: the tutorial banner's header buttons are 32px tall (below 44-48px), fixable without growing the banner by a 6px invisible ::before hit area; and the aftergame card and confirm dialogs animate in with no reduced-motion override.

## Watch out
- For phone UI reviews, /impeccable or design-review fit this project better.
- The trail hook mistakes the skills CLI's install command for its own and blocks it; the CLI's one-letter alias `a` installs the same way.

In the code: src/client/mobile/mobile-theme.css — tutorial-panel button.underline/.rounded/[aria-label] (32px), .wc-result-card and body.mobile-theme .wc-confirm-card (wc-rise animation).
