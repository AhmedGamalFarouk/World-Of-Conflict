# Ads plan (draft, 2026-11-22)

Status: JavaScript and optional native integration are implemented, off by
default (updated 2026-11-27). Nothing here is shipped. v0.2.0 is "no ads" everywhere
(`STORE-LISTING.md`, `privacy.html`, the Play Console Ads declaration) and stays
that way until the owner switches ads on (see "Owner decisions").

**Update, 2026-12-23: one placement.** An ad shows only at QUIT TO MENU on the
result card, and only if it is already loaded when the player taps (no wait).
PLAY AGAIN and the pause card's EXIT TO HOME never show one: Google Play bans
unexpected ads when the player has chosen to do something else. This supersedes
the placements and the 1.5 s wait below.

## Goal

Optional interstitial ads on the Android build, off by default, switched on only
by a build-time key (the same pattern as `WC_APTABASE_KEY`). A build without the
key contains no ad calls and behaves exactly as today.

## Review, 2026-11-22 (changes to the draft below)

Agreed, with these changes. Where a numbered item below disagrees, this wins.

Update, 2026-11-27: the owner requested native integration while keeping live
ads off. The pinned npm dependency is now installed, but `capacitor.config.ts`
excludes it from native sync unless `WC_ADMOB_INTERSTITIAL` is set. The ads-only
manifest overlay is used only when that native project is included. Thus a
default build still has no ads SDK or advertising ID permission. This supersedes
the dependency deferral below. Real units additionally require `WC_ADMOB_LIVE=1`
and a matching `WC_ADMOB_APP_ID`; neither is set by the release workflow.

- **Plugin pinned to `@capacitor-community/admob@8.2.1`** (exact). Gate passed:
  depends on `@capacitor/core ^8.0.0`, MIT, compileSdk/targetSdk 36, takes the
  app's `minSdkVersion` (26). Not 8.3+: 8.3.0 adds `@webview-native-ui/engine`
  (an extra native UI library), and 8.4.x shipped six releases in two days, the
  newest five days old. Its Gradle file asks for `play-services-ads:25.4.+` and
  UMP `4.0.0`: pin `playServicesAdsVersion` in `android/variables.gradle` so
  builds are reproducible.
- **The native dependency and the manifest (items 1-2) move to the switch-on
  checklist.** Once the plugin is installed every APK carries Google's closed
  ads SDK, its merged `AD_ID` permission and the plugin's
  `ACCESS_NETWORK_STATE`, whatever the JS switch says. The filed Data safety
  form, `privacy.html` and the AGPL question are about the binary, so "off by
  default" only holds if the SDK is not in it. The SDK also crashes at start
  without the `APPLICATION_ID` meta-data, so both land together.
  `tests/AndroidResources.test.ts` now asserts neither is in the manifest.
- **No npm package for the JS side:** `Ads.ts` reaches the native plugin with
  `registerPlugin("AdMob")` and a local five-method interface. Without the
  native plugin every call rejects and the ad is skipped. A build without
  `WC_ADMOB_INTERSTITIAL` compiles the calls out (no `AdMob` string in
  `dist-mobile`).
- **Placements: only after a finished game** (win or elimination), at the tap
  away from the result: PLAY AGAIN and QUIT TO MENU on the result card, and the
  pause card's EXIT TO HOME after the result was closed to spectate. Never on a
  mid-game EXIT TO HOME or ABANDON (a saved, paused game is not a natural
  break; an ad there punishes saving), never on the Back-confirmed exit, not on
  KEEP/SPECTATE. The ad loads when the result shows; the tap waits at most
  1.5 s for one still loading. One ad per game.
- **"First launch" and "first N games" are one input:** no ads in a launch
  that began with fewer than 3 finished games. A launch is not a page load
  (each game ends with a reload to home), so the count is taken on the
  launch's first page and kept in `sessionStorage`.
- **Consent order:** UMP runs on the home screen after the usage-stats
  question resolves (`Main.ts`), only in a launch that may show ads. So never
  the same dialog, never the first launch, never in a game.
  `canRequestAds: false` or any error means no ads. GDPR also needs a way to
  change the answer: About shows "Ad privacy choices" when UMP says so.
- **Test ids:** any dev build (not a `vX.Y.Z` tag) requests Google's test
  interstitial with `initializeForTesting`, whatever the variable says. Only
  the unit id is a JS variable; the app id belongs to the native step.
- **Content rating:** `maxAdContentRating: "Teen"`, not child-directed, not
  under age of consent. Owner may pick `ParentalGuidance` instead.
- **Pause/save:** after the result the saver has stopped (game over clears
  the save), so the ad's background save is a no-op, and ads never show
  mid-game, so the pause state is never in play. The end-of-game save clear
  is fire-and-forget (`LocalServer.onGameOver`), as before ads.

## Decisions

1. **Network: Google AdMob through a native Capacitor plugin**, not web ads.
   Web ad tags fail the CSP (`index.html`, `default-src 'self' …`) and the
   offline guard (`MobileShell.installOfflineNetworkGuard`). Native ads render
   outside the WebView, so neither should need loosening. Verify this on a
   device; do not widen the CSP to make ads work.
2. **Format: interstitials only** at natural breaks. No banners (short landscape
   screen, dense HUD, accidental taps). Rewarded ads only if a reward exists;
   none does today (`GAMIFICATION-TASKS.md` left out currencies on purpose).
3. **Placements** (and only these):
   - `GameRightSidebar.leaveGame()`: it already awaits
     `gamePortal.requestMidgameAd()` before navigating home.
   - After the win/defeat screen (`WinModal.show`), at the player's next tap
     away from it, never while they read the result.
4. **Never show an ad:** during spawn or play; on CONTINUE/Resume; during
   Android Back handling (`MobileBack.ts`); on the first launch; in the first
   N finished games (N is a constant, start with 3); while a save write is in
   flight.
5. **An ad never blocks the game.** No fill, no network, a slow load (short
   timeout, a few seconds) or any plugin error means skip silently and go on.
6. **Frequency policy is one pure function** (inputs: finished games since the
   last ad, ms since the last ad, whether consent allows ads). Start with at
   most one ad per 2 finished games and at least 4 minutes apart. Constants in
   one place.
7. **Consent: Google UMP** for EEA/UK before the SDK is initialised. Separate
   from the Aptabase opt-in; the two must not be one dialog. If consent is
   refused or unavailable, show no ads.
8. **Ad content rating capped** to suit a war-themed strategy game for ages 13+;
   not child-directed.
   Owner decision (2026-11-27): block gambling, dating and alcohol ads. These
   category blocks are configured in AdMob, separately from the SDK's Teen
   content rating; they must be verified before ads are enabled.
9. **Configuration by build variables**, never committed: AdMob app id and the
   interstitial unit id come from build-time variables (like
   `WC_APTABASE_KEY`; follow how that one is read in `vite.config.ts` and the
   Android build). Debug and test builds use Google's published test unit ids.
   Absent variables mean ads are off.

## Work items, in order

0. **Gate check (before any code).** Confirm the chosen plugin
   (`@capacitor-community/admob` or similar) supports the project's Capacitor
   major (`package.json`, `^8.5.3`) and Android `targetSdk 36` / `minSdk 26`. If
   not, say so and stop: the alternative is a small native plugin around the
   Google Mobile Ads SDK, which is a bigger decision for the owner.
1. **Dependency**, installed the project's way: edit the lockfile with npm 12
   (`npx -y npm@12.1.0 install <pkg> --ignore-scripts` style, never plain
   `npm install`), verify `npm ci --ignore-scripts`, then `npx cap sync android`.
   `android/app/capacitor.build.gradle` is generated; do not hand-edit it.
2. **Manifest:** AdMob application id `<meta-data>`
   (`com.google.android.gms.ads.APPLICATION_ID`, filled from the build variable
   or a test id in debug) and `com.google.android.gms.permission.AD_ID`. Check
   the merged manifest. Update `tests/AndroidResources.test.ts` or the manifest
   test if one asserts the permission list (`INTERNET` + `VIBRATE` today).
3. **`src/client/mobile/AdPolicy.ts`:** the pure frequency function plus its
   constants. Unit tests for every "never" rule above.
4. **`src/client/mobile/Ads.ts`:** thin wrapper around the plugin: `init()`
   (consent then SDK), `maybeShowInterstitial(context)` with the timeout and
   silent-failure rules, a no-op when the build has no key or the platform is
   not native. Mock only the plugin boundary in tests.
5. **Wire the two placements**, gated by `isMobileShell()` and the build key.
6. **Pause/save interplay:** an interstitial is a separate activity, so
   `appStateChange` goes inactive (`AutoSave.listenForBackground` saves, the
   background pause runs). Make sure an ad cannot leave the game in a wrong
   paused/unpaused state or cause a duplicate save/finish, and that exiting via
   `leaveGame()` still completes the save before the ad is requested.
7. **Docs for the day ads are switched on** (write them as a checklist in this
   file; do NOT edit the live "no ads" copy yet): the Play Ads and Data safety
   declarations, `privacy.html` (lines saying no advertising / no ad ID),
   `STORE-LISTING.md` (description and declarations), the promo prompt, and the
   "fully offline" wording (gameplay stays offline; ad requests need a
   connection).
8. **Strings** for any new UI through `translateText()` and `en.json`;
   `ar.json` only for keys that exist in `en.json` with the same placeholders.

## Switch-on checklist (owner)

1. Settle the AGPL question and the brand change (below).
2. Dependency is pinned to `@capacitor-community/admob@8.2.1`, with
   `playServicesAdsVersion = '25.4.0'`. Keep the same shell/CI variables for the
   web build and `npx cap sync android`. Ads variables are read from the
   process environment, not `.env` files, so Vite and Capacitor agree.
3. The optional manifest overlay supplies `APPLICATION_ID` and `AD_ID`.
   Capacitor writes the selected app id into its ignored generated config;
   Gradle reads it for the manifest placeholder. Debug always uses Google's
   test app id. Verify the merged manifest and runtime dependencies for both
   variants; the default variant must exclude the SDK and `AD_ID`.
4. `app-ads.txt` must be served from the root of the developer website named in
   the Play listing. This repo's GitHub Pages can only publish under
   `/World-Of-Conflict/`, so it needs a repo named `AhmedGamalFarouk.github.io`
   (or another domain). Without it AdMob may limit or refuse ads.
5. AdMob: app, interstitial unit, UMP GDPR message. Set
   `WC_ADMOB_INTERSTITIAL`, `WC_ADMOB_APP_ID` and `WC_ADMOB_LIVE=1` for the
   release build only after completing this checklist. The current release
   workflow deliberately supplies none of them.
   In AdMob's Blocking controls for this app, open Sensitive categories and
   block **Gambling & betting**, **Dating**, and **Alcohol**. Verify all three
   are blocked before enabling live ads. The SDK content rating does not
   replace these account-side blocks; they have not yet been applied or
   verified in the AdMob dashboard.
6. Play Console: Ads "yes"; Data safety (advertising ID, device and usage
   data collected by Google, shared for advertising); advertising ID
   declaration; content rating questionnaire answers about ads.
7. `docs/privacy.html`: drop "no advertising" and "advertising ID"; name Google
   AdMob, what it collects, UMP choices and the About entry.
8. `STORE-LISTING.md` description ("no ads") and declarations; the promo
   prompt; "fully offline" becomes "plays offline; ads need a connection".
9. Device checks under "Tests and checks".

### Local test build (no live ads)

In PowerShell, set Google's published test interstitial before building:

```powershell
$env:WC_ADMOB_INTERSTITIAL = 'ca-app-pub-3940256099942544/1033173712'
npm run android:debug
```

This selects Google's test app id automatically. Test ads still require a
network connection and an eligible launch under the normal frequency policy.
UMP availability with Google's shared test app id is not guaranteed; verify
the regional consent flow with an owned AdMob test setup before release.
To return to the default build, clear the variable and rebuild/sync:

```powershell
Remove-Item Env:WC_ADMOB_INTERSTITIAL
npm run android:sync
```

Do not commit the ads-enabled generated `android/capacitor.settings.gradle` or
`android/app/capacitor.build.gradle`; leave them synced to the default variant.
Installing the npm package alone does not opt the Android binary into ads.

## Tests and checks

- Integration check, 2026-11-27: targeted mobile/build tests passed (35 files,
  241 tests), as did typecheck and ESLint on the changed TypeScript files.
  Full lint is blocked by existing project-service parsing errors in
  `.agents/skills/run-openfront/driver.mjs` and `game.mjs`. Both web build
  variants and native sync passed. The default merged manifest has neither
  AdMob metadata nor `AD_ID`, and its runtime dependency graph excludes the
  ads SDK. The test-ads `assembleDebug` and `processReleaseMainManifest`
  tasks passed with Java 21; both merged manifests use Google's test app id.
  Native ad display, UMP and lifecycle behavior still need device QA.
  Dependency installation used `npx -y npm@12.1.0 install
@capacitor-community/admob@8.2.1 --save-exact --ignore-scripts`, followed by
  `npx -y npm@12.1.0 ci --ignore-scripts`; both passed. npm reported 30
  dependency advisories (1 low, 19 moderate, 7 high, 3 critical); no audit
  fixes were applied as part of this integration.
- Targeted vitest only (never the 10-minute suite): `AdPolicy`, `Ads` (plugin
  mocked at the boundary), the two call sites, the manifest test.
- `npm run typecheck`, `npm run lint`, and `npm run build-mobile` with and
  without the ad variables; the no-variable build must contain no ad calls.
- Device checks the code cannot prove (list them in the final report): test ad
  appears after a game; Back during an ad; ad then Resume; airplane mode skips
  quietly; a game saved before an ad is intact after it.

## Out of scope

Rewarded ads, banners, mediation, a remove-ads purchase (see the premium plan:
one "Premium" SKU would later remove ads and unlock map packs), iOS.

## Risks and owner decisions (not for the implementer to settle)

- **AGPL and a proprietary SDK.** Google's ads SDK is closed source, and this
  code derives from OpenFront Inc.'s AGPL work. Linking non-free libraries to
  AGPL code is a recognised grey area, and it excludes F-Droid. Get a lawyer's
  view before ads ship. Until then the feature stays off by default.
- **Brand:** "offline, no account, no ads" is the store pitch and the
  closed-test recruiting line. Changing it mid-test changes filed declarations.
- **Revenue** is small without scale; no figure is promised.
- **Plugin compatibility** (item 0) can end this plan early.
