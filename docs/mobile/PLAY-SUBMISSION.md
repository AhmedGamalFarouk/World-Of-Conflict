# Ad-free Google Play submission

Use the listing copy and assets in [STORE-LISTING.md](STORE-LISTING.md). The first submission should use the closed testing track if Play Console requires it before production access.

## Bundle and Play Console

1. Review which working changes belong in the release. Check the highest version code already uploaded in Play Console. Set the next unused version, commit the chosen source, and tag the matching commit. Do not stage promo caches or generated audit files.
2. Leave `WC_ADMOB_INTERSTITIAL`, `WC_ADMOB_APP_ID`, and `WC_ADMOB_LIVE` unset. Build with `npm run android:release` using Java 21 and the configured upload key. Verify the signed AAB with `bundletool validate` and confirm it has no `AD_ID` permission or AdMob plugin. Test the matching APK: cold start, an offline game, pause, and Continue after a force stop.
3. Check whether the actual AAB includes the Aptabase build key. With the key, match the optional analytics in **Data safety** to the event payload and consent flow described in the listing and privacy policy. Without the key, telemetry is disabled. Make the Data safety answers match the build(s) delivered through Play.
4. In Play Console, confirm the upload key, complete content rating and app content declarations, upload the icon and matching screenshots, create the closed release and review the pre-launch report. Set **Contains ads** to **No** and **App access** to unrestricted for the ad-free offline build. Do not submit until the artifact, declarations, and listing agree.

The GitHub release for `v0.2.0` already has a signed AAB (`versionCode` 200, target API 36). Its signature and bundle structure verified; it has no advertising ID permission or native libraries. It predates later changes in the current tree. If using that historical bundle, use assets and copy verified against that build and check that Play has not already used version code 200.

## Listing audit

The public package listing returned 404 when checked. This is a review of the local English draft for a new app, so live ratings, reviews, ranking, conversion, and published metadata are unscored.

| Area                              | Draft score | Rationale                                                                                                                                                                                                                                                                                  |
| --------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Title and short description       | 8/10        | Keep the recognizable name (17/30 characters); the short description (71/80) names the genre, offline play, and AI opponents.                                                                                                                                                              |
| Full description                  | 8/10        | Opens with the gameplay loop and explains maps, controls and saves. Keep language that players actually use, such as “offline strategy game” and “conquer territory.” Search volume is unverified.                                                                                         |
| Visual assets                     | 7/10        | Six 1920×1080 screenshots, a 1024×500 feature graphic and a 512×512 icon are available. 01 and 02 are from the October 26, 2026 mobile browser build, 03 to 06 from the December 23, 2026 debug APK; see [upload order](STORE-LISTING.md#assets-1920x1080-landscape--docsmobilestoreplay). |
| Ratings, freshness and conversion | Unscored    | Wait for a published listing and Play Console data.                                                                                                                                                                                                                                        |

Before submission: put a gameplay capture first, then the map picker and Continue screen; compare the images with the chosen Android build; use “15 maps” instead of claiming every map depicts real geography. Avoid adding a preview video until it can show current gameplay clearly.
