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

### 1. Extreme preset = all of `high` + (M = must-have)
| Effect | Look | Canvas 2D trick | Cost |
|---|---|---|---|
| **M** Full res | Crisp edges | `GFX.dpr` = devicePixelRatio, cap 3 | High fill |
| **M** Bloom | Soft halo on muzzle, fire, explosions, lamps (day + night) | ¼-res buffer of bright sources (reuse NightGlow sources), `filter:blur(8px)` (fallback down/up scale ×2), composite `lighter` α.5 | Med |
| **M** Soft sun shadows | Tanks/buildings cast soft shadows (long at dawn/dusk, short at noon; at night short shadows from headlights) | ½-res buffer: black silhouettes offset along sun vector, blur 4px, `multiply` α.35 | Med |
| **M** Grade + vignette | Day warm #ffe6c0 α.10, dusk #ff9a5a α.16, night #2f4f9a α.20; corners to black α.45 | full-screen `soft-light` fill + cached radial gradient | Low |
| **M** Contact AO | Dark pool under hulls, rocks, walls | radial ellipse 1.3× footprint, #000 α.45→0 | Low |
| Hull specular | Sun glint + rim light on turret edge | clipped linear gradient, white α.18, `screen` | Low |
| Dense FX | ~2× particles, spinning debris, embers 1.5 s, thicker smoke | larger parts/smL/smB | Med-high |
| Heat haze / dust | Shimmer over fires/engines, drifting motes | 4px strips shifted ±1.5px on a sine; 60 dots α.08 | Low |
| Water | Caustics, shore foam, sky sheen | 2 scrolling patterns `lighter` α.10, foam band, gradient sheen | Low |

### 2. Skins (procedural, seeded 128px repeating tile)
| Skin | base / dk / lt | Pattern | Anim | Tier |
|---|---|---|---|---|
| NATO 3-tone | #3f4a2c / #1e1f1c / #5a6440 | 7–9 hard blobs 30–55px, 8–10 jittered vertices: brown #4e3b2a 35%, black 25% | – | 1 |
| MultiCam | #8b7d5b / #4f4a33 / #b3a47c | ~40 soft vertical smears 6–18px α.6: #6b6b45, #5b4632, #c2b58e; 20 twig specks #3a3524 | – | 2 |
| M90 splinter | #7a8a5c / #2a3424 / #9aa874 | 14–18 shards 8–40px, edges at 0/±30/±60°: #4c5a3a, #2a3424, #121410 | – | 2 |
| Hinterhalt | #c2a66a / #5b4a2e / #d9c48f | 5 large patches #6e3b26, #4f5a2e; 3px dots on jittered 10px grid (light on patches, dark on base) | – | 3 |
| Berezka | #b8bca4 / #4e5a3a / #d8dbc8 | ~150 leaf ovals 4×7px ±20° in 3 horizontal bands: #4e5a3a, #6b5a3c | – | 2 |
| Chrome mirror | #9aa3ad / #3b4048 / #f2f6fa | sky→ground reflection #e8eef5→#8a95a0, hard horizon, #2a2f36 below, one white diagonal streak | streak fixed to world (slides as hull turns); `shine` | 3 |
| Aurora | #0d1a2a / #050b14 / #1f3c5a | 3 sine curtain ribbons #3dffb0, #36c7ff, #b06bff `lighter` α.5 + stars | drift 0.3 Hz, hue ±25° | 4 |
| Graffiti | #2b2b30 / #141418 / #4a4a52 | 4–6 bubble blobs 18–30px #ff3fa4 #2de2e6 #b6ff3b #ffd23f, white 1.5px outline, drips, spray dots, 2 squiggle tags | – | 3 |
| Flame tiger | #1a1412 / #0a0807 / #3a2a22 | 5–7 wavy tapering stripes from the front, 6–14px, gradient #ffd23f→#ff7a2a→#c2261a | optional ember flicker α±.1 | 3 |
| Royal parade | #12245a / #0a1433 / #2d4a9a | faint diamonds #1a3170; 2px gold #d4af37 trim; turret crest (14px shield + crown, #ffe08a) with laurel | gold `shine` | 4 |

### 3. CONQUEST UI (1280×720)
- **Campaign `#scCamp`:** war table — parchment (#d8c9a3, ink #3a2e20) on brushed steel (#1b1f23) with rivets. 48px top bar (turn, season, treasury Teko 28px #ffb347, ±income); army list left 220px; map 760px; region panel right 300px (owner, terrain, income, garrison, recruit cards); End Turn ember button bottom-right (Enter).
- **Regions:** owner fill α.45 — player #3f86c8, enemy #c8402e, neutral #8a7f66; 2px ink border; 3px glowing faction border; terrain hatching α.25. Capital: gold ring + battlement star 22px.
- **Army token:** 30px brass disc in faction colour, tank silhouette, strength badge, move pips; selected = pulsing #f0b429 ring; reachable = dashed gold outline + arrow.
- **Turn banner:** full-width slide-in 1.2 s, Teko 48px, blue YOUR TURN / crimson ENEMY TURN. **Battle prompt:** two army columns, tug-of-war strength bar, Fight / Auto-resolve / Withdraw.
- **Battle:** drag box #f0b429 1px, fill α.08; ground rings + company banner. Company cards bottom 104×64 (hotkeys 1–9): icon, name, strength pips, 4px morale bar, border = morale colour. Morale: steady #5fbf4a · wavering #f0b429 (2 Hz flicker) · routing #e0402e (white flag, flashing) · rallying #4fa0e0 (pulsing up arrow). Cursors: move green chevron, attack #ff6a4a crosshair, hold shield; RMB-drag = facing arc + ghost formation α.35; order markers fade 1.5 s.
- **Deployment:** own zone rgba(79,160,224,.14) dashed; enemy rgba(200,64,46,.12); red X outside zone; big BEGIN. **Pause:** desaturate (grey α.6 `saturation`), corner brackets, strip "TACTICAL PAUSE — orders open".
- **Assets:** all procedural vector (2 faction emblems, capital icon, army token, 5 company icons, 4 cursors, 4 morale icons, coin).

## Levels
Existing `MAPS` keys used: `field, town, cany, base, dune` (not `nord`/`coast`: tied to their modes and very large).

### Campaign map (1000×640; Blue west, Red east; Red mirrors Blue across x=500, nudged 5–15 px in y)
| id | Name | Thai | x,y | terrain | neighbours | start | cap | val |
|---|---|---|---|---|---|---|---|---|
| 0 | Ironhold | ป้อมเหล็ก | 90,320 | base | 1,2,3 | P | ✓ | 3 |
| 1 | Pinewood | ป่าสน | 215,165 | field·forest | 0,2,4 | P | | 1 |
| 2 | Millbrook | บ้านโรงสี | 240,330 | town | 0,1,3,5 | P | | 2 |
| 3 | Saltpan | ทุ่งเกลือ | 210,490 | dune | 0,2,6 | P | | 1 |
| 4 | Wolf Pass | ช่องหมาป่า | 370,130 | cany | 1,5,14 | N | | 1 |
| 5 | Greenmoor | ทุ่งเขียว | 375,315 | field | 2,4,6,15 | N | | 2 |
| 6 | Sunwell Depot | คลังบ่อตะวัน | 365,500 | base | 3,5,16 | N | | 2 |
| 7 | Blackspire | ยอดดำ | 910,320 | base | 8,9,10 | E | ✓ | 3 |
| 8 | Darkwood | ป่าดำ | 785,175 | field·forest | 7,9,11 | E | | 1 |
| 9 | Ashgate | ประตูเถ้า | 760,310 | town | 7,8,10,12 | E | | 2 |
| 10 | Dustvale | หุบฝุ่น | 790,480 | dune | 7,9,13 | E | | 1 |
| 11 | Raven Pass | ช่องกา | 630,140 | cany | 8,12,14 | N | | 1 |
| 12 | Harrow Fields | ทุ่งไถ | 625,325 | field | 9,11,13,15 | N | | 2 |
| 13 | Mirage Depot | คลังภาพลวง | 635,510 | base | 10,12,16 | N | | 2 |
| 14 | Eagle Gap | ช่องอินทรี | 500,95 | cany·choke | 4,11,15 | N | | 1 |
| 15 | Crossroads | สี่แยกกลาง | 500,320 | town | 5,12,14,16 | N | | 3 |
| 16 | Dry Ford | ท่าข้ามแล้ง | 500,545 | dune·river | 6,13,15 | N | | 1 |

- **Three routes (6 moves capital → capital):** north 0-1-4-14-11-8-7 (canyon passes); centre 0-2-5-15-12-9-7 (fields/towns); south 0-3-6-16-13-10-7 (desert, depots reward the long way).
- Chokepoints Eagle Gap and Dry Ford; Crossroads (val 3) is the only lateral link at the front = contested centre.
- Start 4/4/9: each side holds capital + back row; front row and centre neutral/empty → land grab turns 1–2, first clash ~turn 3. Adjacency symmetric, connected, planar; 0–6 mirror 7–13.

### Battle fields
Use the existing `ob` branch of `buildMap` at battle size; obstacle count `n = round(MAPS[t].den × AX·AY / size² × dm)`; set `G.map=t` (THEMES/`gxBake` keep working); battle sizes in `TW_CFG.fields`; no new `MAPS` keys (the battle picker lists every key except nord/coast). Replace the `sp` spawn-clear with clearing both deployment rectangles (+80 px) and keep a 200 px exit lane.
- **Deployment:** attacker x [-.94, -.62]·AX, y ±.8·AY; defender x [.58, .94]·AX, y ±.85·AY (gap ≥ 2400 px > max radar 1600 → no contact before Begin). Flip x if the attacker comes from the east.
- **Flanking:** centre features within |y| < .4·AY, flank lanes at |y| > .55·AY → going round a wing beats a frontal push.

| terrain | AX×AY | dm | features | flank routes |
|---|---|---|---|---|
| field | 2400×1500 | .9 | rocks; hedgerows (thin rects, 3 gaps) at y=±.45·AY | open wings; a hedgerow screens one wing |
| field·forest | same | .6 | + bush clusters (`BU` pattern from `buildNord`): 4–6 on one flank, 2 on the other | hidden forest flank (bushes cut sight beyond 420) |
| town | 2000×1400 | 1.3 | building blocks; `roads{y:0,w:150}` kill avenue; centre plaza cleared r 300 | back alleys at y≈±.6·AY |
| cany | 2400×1500 | 1 | two long ridges at y=±.35·AY, gaps at x=±.3·AX (Eagle Gap: ridges ±.2·AY, one gap each) | outer valleys → through gaps into enemy flank/rear |
| base | 2200×1500 | 1 | container rows; defender wall with 3 gates (centre, ±.6·AY); capitals get a 2nd wall ring (obstacles only) | side gates |
| dune | 2800×1600 | .7 | sparse rocks; 3 diagonal dune ridges | long sight lines; fast flanks at \|y\| > .6·AY |
| dune·river | same | .5 | dry riverbed: rock banks at x=±220 full height, crossings at y=0 and ±.6·AY | outer crossings only |

### Difficulty (structure; numbers in `TW_CFG.diff`)
- Red armies: Easy 1 (capital); Normal 1 + capital guard; Hard 2 + guard (2nd army at region 9/8/10 by seed).
- Companies per army: Easy < player, Normal = player, Hard = player + 1. Mix: Easy mostly infantry/mech, no artillery; Normal mirrors player; Hard + tank company + artillery battery.
- Red garrisons: Easy none; Normal capital; Hard capital + back row. AI attitude: Easy cautious, Normal standard, Hard attacks at worse odds. Player start identical on all levels (one army at Ironhold).

## Balance (config)
**Manager merge note — terrain names:** balance uses `plains/desert/hills/forest/urban/marsh/mountain`; level terrains map as `field→plains`, `field·forest→forest`, `town→urban`, `base→urban`, `cany→hills`, `cany·choke (Eagle Gap)→mountain`, `dune→desert`, `dune·river (Dry Ford)→marsh`. Start economy: each side owns 4 regions (cap 300 + 70 + 110 + 70 = 550 income) vs 274 upkeep → about +276/turn.

```js
var TW_CFG={
 gfx:{extreme:{parts:1.8,dprCap:3,dprCapMb:2,dprMin:1,smL:7,smB:9,cones:28,nightLights:32,fxLights:20,lightsMax:110,
  glowScale:.6,lmScale:.6,refl:24,shadow:.45,shadowOff:1.25,bloom:.75,contrast:1.12,saturate:1.2,vignette:.2}},
 skins:{nato3:{cost:6500,rare:1},berez:{cost:9000,rare:2},hint:{cost:11500,rare:2},m90:{cost:14500,rare:2},mcam:{cost:19000,rare:2},
  graff:{cost:42000,rare:3},ftiger:{cost:55000,rare:3},royal:{cost:72000,rare:3},chrome:{cost:98000,rare:3},aurora:{cost:160000,rare:4}},
 camp:{
  diff:{easy:{pTreas:2400,aiTreas:1200,aiInc:.8,aiUpk:1,pLvl:5,aiLvl:3,arAi:.9,crMul:.75},
        normal:{pTreas:1800,aiTreas:1800,aiInc:1,aiUpk:1,pLvl:5,aiLvl:5,arAi:1,crMul:1},
        hard:{pTreas:1500,aiTreas:2600,aiInc:1.3,aiUpk:.85,pLvl:5,aiLvl:6,arAi:1.1,crMul:1.4}},
  startArmy:{p:['tank','tank','mech','inf','inf'],ai:{easy:['tank','mech','inf','inf'],normal:['tank','tank','mech','inf','inf'],hard:['tank','tank','mech','inf','inf','arty']}},
  inc:{1:70,2:110,3:170},capInc:130,
  co:{tank:{cost:600,upk:70},mech:{cost:480,upk:50},inf:{cost:240,upk:22},arty:{cost:650,upk:55}},
  maxStr:100,wipeAt:8,gen:{cost:500,upk:40},armyCap:7,armiesMax:3,recruitPerTurn:1,recruitPerTurnCap:2,
  mp:2,mpCost:{plains:1,desert:1,forest:1,hills:1,urban:1,marsh:2,mountain:2},
  repl:{rate:20,capRate:30,costK:.006,notIfFought:1},bankrupt:{strLoss:8},
  cap:{endsMove:1,battleEndsMove:1,occT:2,occMul:.5,loot:{1:100,2:180,3:300},retreat:1},
  ai:{easy:{atk:1.5,firstAtk:5,guardDist:1,flee:.7,reserve:400,replAt:60},normal:{atk:1.2,firstAtk:3,guardDist:2,flee:.6,reserve:250,replAt:70},
      hard:{atk:1.05,firstAtk:2,guardDist:2,flee:.5,reserve:150,replAt:80},guardRatio:.8,mix:{tank:4,mech:3,inf:2,arty:1.5},newArmyAt:2},
  ar:{w:{tank:1.6,mech:1.25,inf:.7,arty:1},gen:.6,
   terr:{tank:{plains:1.1,desert:1.1,hills:.95,forest:.85,urban:.8,marsh:.8,mountain:.75},mech:{plains:1.05,forest:1.05,urban:1.1},
         inf:{plains:.9,desert:.85,hills:1.1,forest:1.3,urban:1.4,marsh:1.2,mountain:1.3},arty:{plains:1.05,hills:1.15,forest:.9,urban:.9,mountain:.9}},
   def:1.1,terrDef:{plains:1,desert:1,marsh:1.1,forest:1.12,hills:1.2,urban:1.25,mountain:1.3},capDef:1.15,rnd:.15,
   winLoss:.32,winLossMin:.04,winLossMax:.4,loseLoss:.45,loseLossK:.35,loseLossMax:.85,jit:.25,artyShare:.5,decisive:.33,withdrawLoss:.1}},
 bat:{time:720,warn:60,deploy:{atk:700,def:850,frac:.16,margin:220},
  units:{tank:{veh:4,cls:['mbt','heavy','medium','medium']},mech:{veh:3,cls:['ifv'],vehShare:.6,inf:12,squad:4,at:3},inf:{inf:16,squad:4,at:4},
         arty:{veh:0,shells:8,minShells:3,cd:70,first:20,r:260,defeatLoss:20},gen:{veh:1,cls:'mbt',lvlAdd:1,hpMul:1.4}},
  maxVehSide:30,maxVeh:60,maxInfSide:48,form:{lineGap:90,colGap:110,rowGap:95,infGap:28},winHold:4,
  morale:{max:100,start:80,startStrK:20,waver:60,rout:25,rally:40,regroup:50,lossPerStr:.8,killShock:6,hitNoDmg:.6,
   dir:{front:1,flank:1.5,rear:2.2},frontDeg:55,rearDeg:125,artyMul:1.3,genR:520,genLossMul:.65,genRegen:1.5,
   genDeath:25,genDeathRegenMul:.5,genDeathEnemy:10,routNb:12,routNbR:450,routNbSec:.4,enemyRout:5,enemyRoutR:600,
   calmT:4,regen:1.2,regenCap:85,rallyCalmT:6,rallyCalmTGen:3,rallyRegen:3,rallyEnemyR:500,regroupT:4,maxRouts:2,
   fleeSpd:1.15,fleeEdge:150,fledStrLoss:10,waverRof:.85,waverSpread:1.2},
  rew:{win:15000,perCo:7000,loseMul:.3,arMul:.15,box:'r',boxBig:'e',boxBigAt:4,campWin:300000,campBox:'l',campLose:0}}
};
```
- Extreme ≈ 30–50% above high; smallest steps on the costliest items (dpr 2.5→3, glow buffer .5→.6); `dprMin:1` (no forced supersampling on 1× screens).
- Skin prices: camo 6.5k–19k, stylish 42k–98k, aurora 160k (most expensive, above rainA 150k).
- Auto-resolve favours defenders and terrain choice; 3:1 ratio destroys the losing army.
- Morale: a full tank company wavers after ~1 tank lost, routs after ~3 from the front or ~2 from the rear; general aura ≈ one extra tank; general death (−25) tips wavering units into routing. Rally hysteresis 25/40/50; 3rd rout shatters.
- Rewards: fought win ≈ 64k (normal); auto-resolve 15% (no farming); campaign win 300k + legendary box.
