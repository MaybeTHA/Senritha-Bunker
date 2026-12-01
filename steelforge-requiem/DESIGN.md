# Steelforge Requiem — Design: Extreme graphics, skins, "Total War" mode

## Brief
- **Goal:** (A) auto-graphics on/off toggle, (B) an "Extreme" graphics preset that is the most beautiful the current engine can do, (C) 10 new tank skins, (D) a new Total-War-style mode: turn-based strategic campaign map + army-command battles with morale/rout. Built in phases.
- **Platform:** PC first (keyboard + mouse, 1280×720 and up). Phone still supported but lower priority.
- **Constraints:** single file `steelforge-requiem/index.html` (vanilla JS, Canvas 2D, no build step, no external requests). Must not break FRONTIER / FRONTLINE / Battle / Duel / Infinity / Co-op. The new mode must NOT copy FRONTIER (amphibious push sector by sector) or FRONTLINE (7-zone tug-of-war lane).
- **Done:** every acceptance criterion below passes in a headless Playwright run with no page errors; English default + Thai toggle both work for all new text.

## Phases
1. **Phase 1:** auto-graphics toggle (default OFF) + Extreme preset + 10 skins.
2. **Phase 2:** campaign map (turn-based, regions, armies, economy, auto-resolve).
3. **Phase 3:** army-command battle (deployment, formations/companies, morale & rout) linked to the campaign (losses persist).

## Tech spec (all roles follow this)
- **Language/engine:** JavaScript ES5 style (var, function), Canvas 2D, one HTML file. Style: dense one-line functions like the existing code; Thai comments OK.
- **World units:** pixels; tanks ~40–60 px long; map coords centred on (0,0), half sizes `AX`,`AY`. Main loop `loop(now)` → `update(dt)` (dt clamped 0–0.05 s) → `render()`. Camera `cam.x/cam.y` = top-left in world px.
- **Graphics presets:** `GFX` object + `setGfx(q)` with q in `ulow|low|med|high`; add `extreme`. Flags used: `GFX.parts, shadow, glow, anim, grid, dpr, trail, smoke, smL, smB, lo, ul`. Settings UI cards `s_ulow…s_high` (Settings) and `gqU…gqH` (graphics picker). Auto perf governor = `AP` / `autoPerf()` / `apApply()` / `apReset()`; it must obey a saved toggle `SV.autoGfx` (default false).
- **Lighting:** `drawLightMap` (darkness + light holes), `drawNightGlow` (half-res additive glow buffer), `GX.lights` (transient lights), `curTod()` (time of day: `dark`, colours).
- **Tanks:** `mkTank`, `drawTank(t,time,lod)`, skins in `SKINS` (`n, base, dk, lt, cost, rare`, optional `shine/stars/rainbow/anim`), colours via `skinCols(key,t,seed)`, camo pattern fills via `camPat(g,ch)`. Skin previews `paintSkinPreviews()`. Garage skin tab lists `SKINS`.
- **Modes:** start functions `startBattle/startDuel/startInf/startFrontline/startFrontier`, shared `commonStart(mode)`, end via `endGame(victory)`, quit `quitBattle()`. Screens are `<div class="screen" id="sc…">` shown with `show(id)`. Main menu `#scMenu`. New mode gets its own screen(s) and start function; it must also be wrapped for co-op later (not required in phases 1–3).
- **AI:** `ai(e,dt)` per tank, `updSpot` targeting, `steerTo` movement; tanks have `team` (0 player, 2 ally, 1 enemy), `teamSide(team)`.
- **Save:** `SV` object, `save()`; defaults in `defSave()` (loader only keeps keys present in defaults → new keys must be added there). Campaign state lives in `SV.camp`.
- **Text / language:** UI strings are written in Thai; English is shown through `I18N.dict` (Thai phrase → English). Every new Thai phrase MUST get an English entry in the `Object.assign(I18N.dict,{…})` block. Never leave Thai that has no translation.
- **Config:** all new numbers (Extreme settings, skin prices, campaign/battle/morale balance) live in ONE new config object per phase near the top of the relevant module, e.g. `var TW_CFG={…}`.
- **Performance:** keep `med` unchanged; Extreme may be heavy but must keep the page responsive (no frame > 1 s on the test machine) and respect `AP` when the toggle is on.
- **Test hooks:** debug-only `window.TWDBG` (phase 2–3) to read/force campaign + battle state; Phase 1 testable via existing globals (`setGfx`, `SV`, `SKINS`).
- **Tests:** Playwright (pre-installed, headless Chromium), `file:///home/user/Senritha-Bunker/steelforge-requiem/index.html`. After building, run `python3 build_portal.py` to refresh the portal copy.

## Phase 1 decisions (from the user)
- Auto graphics: toggle in Settings, **default OFF**.
- Extreme: "most beautiful", AP off by default.
- Realistic camo (5): NATO 3-tone, MultiCam, Swedish M90 splinter, German WWII Hinterhalt (ambush dots), Soviet Berezka (birch-leaf).
- Stylish (5): chrome mirror, aurora (animated), street graffiti, flame tiger stripes, royal parade (deep blue + gold crest).

## Game design
- **Concept — CONQUEST.** You are a general, not one tank. Two factions fight over a turn-based region map; battles are real-time set pieces won by breaking enemy MORALE. No lanes, sectors or tickets.
- **Core loop.** Campaign turn: income → recruit/replenish → move armies → End Turn → enemy AI turn. Battle: armies meet → Fight / Auto-resolve / Withdraw → deploy → command companies (or drive any tank) → enemy destroyed/routed → losses + region owner saved to `SV.camp` → back to the map.
- **Phase 2 (campaign):** region graph (owner, income, terrain, capital flag, neighbours). Army = general + companies (type, strength). Economy: income − upkeep; recruit in owned regions, replenish in friendly ones; army size cap; move points. Enemy AI guards capital, attacks weaker neighbours, recruits. Seeded auto-resolve. Continue / New campaign. Until Phase 3, "Fight" = auto-resolve.
- **Phase 3 (battle):** battle map from region terrain (+ existing day/night/weather). Deployment zones per side, Begin to start. Company types: tank, mech (IFV + squads), infantry, artillery battery (existing arty strike), general's tank. Orders: move, attack, hold, line/column formation, facing. Morale: steady → wavering → routing → rallying; drops with losses, flank/rear hits, general's death, routing neighbours; general nearby helps. Routing units flee and ignore orders. Tactical pause. Take direct control of any own tank and return to command (reuse spectator take-over).
- **Controls.** Map: LMB select, RMB move, region panel recruit, Enter end turn. Battle: WASD/edge pan, LMB/drag select, RMB move/attack, RMB-drag facing, H hold, F formation, Space pause, G take tank, Tab back to command.
- **Win/lose.** Campaign: take enemy capital = win, lose yours = defeat. Battle: all enemy units dead/routed/fled = win; timeout = defender wins.
- **Out of scope:** diplomacy, >2 factions, naval, sieges/buildings, tech tree, agents, map fog, supply attrition, co-op for this mode, tuned phone command UI.

### Acceptance criteria
Test hooks: `TWDBG.state/move/recruit/endTurn/autoResolve/fight/deploy/order/setMorale/hit/pause/take/finish`.

**Phase 1**
1. Fresh save `SV.autoGfx===false`; Settings toggle persists across reload; OFF → the auto governor never changes `AP.lv`/`GFX.dpr` under forced slow frames; ON → it can.
2. `setGfx('extreme')` persists; Extreme card in Settings and the graphics picker; its flags ≥ `high`; `med` flags unchanged; no frame > 1 s on the test machine.
3. 10 new `SKINS` (DESIGN list) with n/base/dk/lt/cost; `drawTank` renders all of them at every LOD with no errors; aurora animates; buy + equip persists.
4. English mode: no Thai characters in any new UI; Thai mode shows the Thai text.

**Phase 2**
5. New campaign: turn 1, symmetric connected adjacency, one capital per faction, treasury per faction.
6. Move to an adjacent region with move points succeeds; any other move is rejected.
7. endTurn: turn+1, treasury += income − upkeep, move points reset; enemy AI acts within a few turns.
8. Recruit deducts cost; rejected when funds are short or the army is at cap.
9. Entering a region with an enemy army sets `state().pending`; entering an empty enemy region captures it.
10. Same seed → identical auto-resolve; losses applied; winner holds the region.
11. Taking the enemy capital → victory; losing yours → defeat.
12. `SV.camp` survives reload; New campaign resets it.

**Phase 3**
13. Battle units match the army's companies (count, type, strength).
14. Deploying outside the zone is rejected; nobody fires before Begin.
15. An order sets the company target and its members move toward it.
16. Morale: thresholds give the 4 states; equal damage from the rear drops more than from the front; a nearby general softens loss; general death lowers all friendly morale; routing units ignore orders, flee to their edge, and rally once not under pressure.
17. Pause freezes simulation but still accepts orders.
18. `take()` puts the player in any own tank; returning hands it back to AI.
19. `finish()` writes surviving strength to `SV.camp`, removes wiped companies, updates the region owner.
20. Full loop (campaign → battle → map → endTurn) plus start/quit of every old mode: zero page errors.

## Art / UI
_(to be filled by the art/UI designer)_

## Levels
_(to be filled by the level designer)_

## Balance (config)
_(to be filled by the balance designer)_
