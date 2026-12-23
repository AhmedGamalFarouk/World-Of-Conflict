# Promo video prompt (huashu-motion)

Paste everything below the line into a new Claude Code session opened in this repo.

---

/huashu-motion Make a launch/promo film for **World Of Conflict**, my offline Android strategy game. Follow the skill's full method (learn → read the product → one decisions message → three directions → treatment → hardest shot first → check/qa → sound → studio → render → share → harvest). Project folder for the film: `promo/`.

## What the product is (read, don't invent)

- World Of Conflict is a real-time territory-conquest strategy game for landscape Android phones, adapted from OpenFront.io. Single-player against bots, fully offline: no account, no ads.
- Core loop: pick a real-world map → spawn → grow your borders → tap a target to attack with a share of your troops (ratio rail 25/50/75/100%) → long-press for the radial menu → build cities, ports, defences → make alliances → outlast the bots.
- Real features you may show: 15 maps (Europe to the whole World, plus Mars), one-tap QUICK GAME, autosave + CONTINUE, tutorial, event alerts with vibration, pause card, aftergame recap, daily challenge, commander record and titles.
- **Claims rule:** show and say only what the build does. Allowed copy comes from `docs/mobile/STORE-LISTING.md` (short line: "Offline strategy game. Conquer territory on 15 maps against AI. No ads."). No multiplayer, no online, no "millions of players", no invented numbers. The end card credits "Based on OpenFront.io" in small type.

## Real material (fill `promo/materials/` before any direction)

- `om grab .` on this repo, then look at every file.
- Store screenshots (1920x1080, the strongest material): `docs/mobile/store/play/01-conquer-the-real-world.png` … `06-pick-up-where-you-left-off.png` and `feature-graphic.png`.
- Brand: `DESIGN.md` (north star "The War Table, Armoured"), `PRODUCT.md`.
- The logo is the launch splash in `index.html` (`#wc-boot` block: inline SVG globe, the gold quarter that grows and turns 360°, the stacked BARLOW CONDENSED 800 wordmark "WORLD OF CONFLICT" with "OF" in gold). Use that SVG as is, never redraw it. Its animation (globe scales in → gold quarter claims and spins → lockup slides left → wordmark fades in) is the natural end card.
- Game icons in `resources/images/` (CityIcon, BoatIcon, AllianceIcon, CrownIcon, NukeUnitIcon, BattleshipIconWhite…).
- Run the game (`npm run dev`, port 9000, landscape viewport e.g. 1280x640) and capture real moments: home with PLAY, map picker, spawn pick, borders spreading, an attack front moving, the ratio rail, an alliance, a win. The battlefield is WebGL: capture it, don't fake it. When the HUD must animate, rebuild it in code traced over a capture.

## Brand constraints

- Palette from DESIGN.md only: night `#0b1020`, plate `#141b2d`, struck gold `#e8b24a` / gold-hi `#f6d27a` (the one accent), ivory `#ece8df`, mute `#a9b3c7`; state colours only with their meaning: troop-blue `#4a9be8`, alarm-red `#e5484d`, growth-green `#3dbe7a`.
- Type: Barlow Condensed 800 uppercase for titles/numbers (tabular numerals), Barlow 500 for body (`om fonts add` if not bundled). No default fonts.
- Look: dark armoured plates with a gilt hairline framing a bright battlefield; chunky, struck, not cartoon-soft.

## My defaults for the decisions message (confirm or correct line by line)

1. **Where/length:** 30 s 16:9 for X/YouTube/Play Store promo video · alt: 15 s 9:16 for Reels/TikTok · alt: looping README GIF.
2. **Energy:** energetic hybrid — a continuous spine (one map, borders spreading) broken by a montage burst of on-beat cuts around 40–60% (attack, build, ally, win), hook inside 3 s · alt: trailer-style fast montage (game-trailer cutting, word-synced captions) · alt: one continuous camera take across a single map.
3. **Narration:** none — music + effects, on-screen kinetic type in short claims ("TAP TO ATTACK", "REAL MAPS", "NO SIGNAL NEEDED") · alt: system voice reading a script you write · alt: my own recording.
4. **Language of the on-screen text:** English · alt: an Arabic cut as a second render (copy from `resources/lang/ar.json`).
5. **Signature:** this is my own product, keep the small huashu-motion end signature unless I say off.

## Directions I expect to see (three, one key frame + card each)

- Message shape: a **workflow + claim** film (tap → borders move → you win; ends on the claim and the mark). Personality: precise-ish, energetic, accessible, technical-leaning, new. Category reference: games/entertainment (kinetic type locked to the beat) crossed with consumer app.
- One direction must be **depth** (e.g. the real world map as a tilted war table in space, HUD plates floating as layers, camera pushing down into a front line). The other two without 3D (e.g. kinetic type riding the map's borders; a cursor/thumb demo of tap-to-attack on the real HUD).
- Frame 0 is the poster: the battlefield with borders already in it, never a black frame or a lone logo fading in.
- End on the real splash animation and the wordmark; optional small "Google Play" / "Free · Offline" line.

## Sound

Pick the music world yourself from the product's character (driving, 115–125 BPM, percussive, war-table weight, not cartoon). Hits on every landing: tap-attack, border flip, city built, alliance, crown. Check the spectrogram.

## Deliverables

`promo/out/*.mp4` (with `--blur` on the final), the share GIF and `out/share/share.md` (English; one concrete detail of how it was made). Don't post anything. Run `om learn harvest promo` when I sign off.
