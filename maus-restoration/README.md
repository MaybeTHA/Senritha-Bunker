# Maus Restoration

First-person restoration simulator: a neglected Panzer VIII Maus stands in an industrial maintenance hall, covered in mud, dust, grease, oil, rust and old water marks. Clean it inside and out, section by section, until it is back to its original finish. PC only (keyboard and mouse).

Open `index.html` through any static web server (GitHub Pages works). three.js 0.170 and three-mesh-bvh load from jsDelivr.

## Controls

| Key | Action |
| --- | --- |
| W A S D | Move |
| Shift | Run |
| Ctrl or C | Crouch |
| Space | Jump, climb onto ledges, climb out through an open hatch, let go of a ladder |
| E | Pick up an item, open or close a hatch or engine cover, push or let go of the mobile stairs and the gun scaffold |
| Left mouse | Use the item: clean, spray paint, stick a sticker |
| Right mouse | Peel off the sticker under the crosshair (sticker book in hand) |
| 1 2 3, mouse wheel | Switch hands (up to three items carried) |
| G | Put the item down (back on its stand when close to it) |
| R | Next sticker design |
| F | Flashlight on or off |
| Tab | Compact or full progress panel |
| I | Tool guide (where each tool is) |
| Esc | Pause menu: settings, graphics quality, new game |

## How it works

- **Dirt**: every component (hull, turret, gun, both tracks, four running gear sets, engine bay, engine, four interior sections, garage floor) has its own box-projected dirt atlas with 10 layers (mud, dust, grease, oil, rust, water spots, wetness, foam, polish, degreaser). Tools paint into these atlases locally, so only the spot you clean changes. Wet surfaces darken and dry with water spots, foam and degreaser dissolve grease, the flashlight makes remaining dirt glow faintly.
- **Tools**: pressure washer (cart, hose follows you), water hose (wall reel), foam sprayer, degreaser, large and small brushes, microfiber cloth, metal polish, industrial vacuum (canister on a hose), inspection flashlight.
- **Access**: mobile stairs on the left side reach the deck; the turret is climbed from the deck with Space; a scaffold in front reaches the gun; a ladder at the rear reaches the turret roof; the inspection pit runs under the hull. The stairs and the scaffold roll on casters: stand next to one on the floor and press E to push it anywhere in the hall. At the top of the rear ladder, face away from the tank and press W to climb back down. All four crew hatches and the engine covers open with E, and you can climb inside.
- **Stages**: Initial inspection, Heavy mud removal, Exterior washing, Turret and gun, Tracks and suspension, Engine compartment, Interior, Final detailing and polishing. The progress panel tracks Hull, Turret, Main gun, Tracks, Suspension, Engine bay and Interior.
- **Hands**: three item slots. The pressure washer (16 m), water hose (24 m) and vacuum (13 m) hang on a hose: at full length you cannot walk further, and if you keep pulling the tool slips out of your hand and stays on the floor where the hose ran out.
- **Paint corner** (south west, Lackiererei): ten spray cans (Panzergrau, Dunkelgelb, Olivgrün, Rotbraun, Winterweiss, Signalrot, Blau, Signalgelb, Schwarz, Weiss) and a sticker book with eight designs (Balkenkreuz, turret number 112, unit emblem, aircraft kill marks, stencil warning, camouflage patch, cartoon mouse, Workshop 3 logo). Paint is a layer in the dirt atlas: sprayed over dirt it comes off when that dirt is cleaned. Stickers are decals that follow turret and hatches.
- **Base coat**: Panzer Grey by default, Dunkelgelb in the settings menu.
- **Signs**: every sign, label and poster in the hall is in German; the game interface stays English.
- **Saving**: progress (every dirt layer, paint, stickers, carried items, hatches, position) is saved to IndexedDB on this device every 25 seconds, after each stage and when the tab is hidden.
- **Workshop**: a 12.8 cm ammunition rack, stencilled ammo crates, a bin of spent cases and brass on the floor, a sectioned round on a roped display, a spare MB 509 engine on a stand, an office corner with a chalkboard log, floodlights on tripods, jerrycans, gas bottles, a spare track run, wall conduits, a blueprint and posters.
- **Graphics**: warm afternoon light with sun shafts and dust motes, warm high-bay lamps, colour grading with vignette and film grain. High (ambient occlusion, 4K sun shadows, shadowed floodlight), Medium, Low in the pause menu.

## Files

| File | Purpose |
| --- | --- |
| `js/main.js` | Renderer, loading, loop, interaction, inspection, stages, save |
| `js/maus.js` | Procedural Maus exterior with hinged hatches and covers |
| `js/interior.js` | Crew compartments, turret interior, engine and cooling |
| `js/garage.js` | Maintenance hall, lights, equipment, stairs, scaffold, ladder, pit |
| `js/dirt.js` | Dirt atlases, shader, painting, drying, statistics |
| `js/tools.js` | Tool definitions, effects on dirt, models, animations, hoses, three hand slots, hose tension |
| `js/paintshop.js` | Paint corner, spray can colours and models |
| `js/stickers.js` | Sticker designs and decals |
| `js/decor.js`, `js/props.js` | Hall dressing, ammunition, stations and props |
| `js/player.js` | First-person movement, collision, climbing, ladders, hatches |
| `js/effects.js` | Water, foam and mud particles, light shafts, dust motes |
| `js/audio.js` | Procedural spatial audio |
| `js/textures.js`, `js/util.js` | Generated textures and geometry helpers |
