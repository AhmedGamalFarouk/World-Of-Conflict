# Play Store listing copy (draft)

Paste into Play Console for the ad-free Android release. Use the current globe
mark for the first listing; the final rebrand can follow later.

## Text

- **App name** (30): `World Of Conflict`
- **Short description** (71/80): `Offline strategy game. Conquer territory on 15 maps against AI. No ads.`
- **Full description** (4000):

  ```
  Start with a small territory and grow it before your rivals surround you.
  World Of Conflict is a real-time strategy game you can play offline
  against AI opponents. No account or ads.

  • Fully offline: no account, plays without a connection, no ads.
  • Quick game: a ready-made match in one tap, or tune the map, bots and difficulty.
  • 15 maps, including the World, Europe, Australia and Mars.
  • Built for landscape phones: a troop-ratio rail (25/50/75/100%), event alerts
    with optional vibration, and a pause card with a safe exit.
  • Leave a match and pick it up later with Continue and automatic saves.
  • A tutorial for first-time players.

  World Of Conflict is free and open source (AGPL-3.0). It is based on
  OpenFront.io, with art under CC BY-SA 4.0, and is not affiliated with or
  endorsed by OpenFront. Source: github.com/AhmedGamalFarouk/World-Of-Conflict
  ```

- **Privacy policy URL**: `https://ahmedgamalfarouk.github.io/World-Of-Conflict/privacy.html`
  (needs GitHub Pages on from `main` `/docs`)
- **Category**: Games > Strategy.
- **Contact**: the GitHub issues link and the owner's email.

## Declarations

- **Ads**: none. **In-app purchases**: none. **Target audience**: 13+ (war
  theme, no gore).
- **Content rating**: stylised strategy-map violence; no blood, gambling,
  user-generated content or chat. Answer the IARC questionnaire on that basis.
- **App access**: all gameplay and settings are accessible without an account.
- **Data safety**: opt-in anonymous usage stats to Aptabase (off by default;
  builds without `WC_APTABASE_KEY` send nothing). Declare "App activity > App
  interactions" and "App info and performance > Crash logs / Diagnostics"
  (error codes only): collected = yes, shared = no, processed ephemerally = no,
  optional (user can choose) = yes, purpose = Analytics, encrypted in transit =
  yes. User can request deletion = no: there are no accounts and Aptabase
  cannot link events to a person (aptabase.com/legal/privacy: IP and user
  agent are processed in memory only, events kept up to 5 years).
- **Permissions**: `INTERNET` (the WebView, and the optional usage stats to
  Aptabase; otherwise no requests beyond `https://localhost`) and `VIBRATE` (event alerts).
- **Requirements**: Android 8.0 (minSdk 26), WebGL2-capable WebView, landscape.

## Assets (1920x1080, landscape) — `docs/mobile/store/play/`

Six screenshots and the 1024x500 feature graphic. 01 and 02 were composed on
2026-10-26 from the mobile build running in desktop Chrome; 03 to 06 on
2026-12-23 from a debug APK on an emulator (same UI as the release; only About
shows the DEV BUILD label). Upload in this order:

1. `01-conquer-the-real-world`: World map with the HUD hidden.
2. `02-out-expand-every-nation`: late-game spectator view of a Europe match.
3. `03-tap-to-attack`: five minutes into a Europe match, attacking France, with
   the 25/50/75/100 troop controls.
4. `04-quick-game`: difficulty picker, opened from the PLAY button.
5. `05-pick-a-real-map`: map picker with the featured maps.
6. `06-pick-up-where-you-left-off`: home screen with a saved game and CONTINUE.

The remaining emulator drafts in `docs/mobile/store/` are separate from this
upload set.

App icon: `icon-512.png`, a 512×512 PNG based on the Android launcher globe.

## Closed test (new personal accounts)

12+ testers opted in for 14 continuous days before production access. Feedback
goes to GitHub issues with the pasted Copy error log. Turn on pre-launch reports
and recheck targetSdk at upload.
