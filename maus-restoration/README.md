# Maus Restoration

First-person restoration simulator: a neglected Panzer VIII Maus stands in an industrial maintenance hall, covered in mud, dust, grease, oil, rust, old water marks, blast soot and armour piercing holes. Clean and repair it inside and out, section by section, until it is back to its original finish. PC only (keyboard and mouse).

**Story**: the Army wants the Maus back in front of the public and hires Workshop 3 (Panzerwerk 3) to restore it for an open day display. The contract from the museum's curator, Oberst Helene Kramer, opens a new game and can be read again from the pause menu with the inspection report.

A new game starts outside Workshop 3 (Panzerwerk 3), a tank depot in a forest clearing near a city. The hall doors stay shut until you have practised every method on a training armour plate in the yard.

Open `index.html` through any static web server (GitHub Pages works). three.js 0.170 and three-mesh-bvh load from jsDelivr.

## Controls

| Key | Action |
| --- | --- |
| W A S D | Move |
| Shift | Run |
| Ctrl or C | Crouch |
| Space | Jump, climb onto ledges, climb out through an open hatch, let go of a ladder |
| E | Pick up an item, reel a hose back in at its unit, press the yellow reset button, open or close a hatch or engine cover, push or let go of the mobile stairs and the gun scaffold, hook a crane sling, use the crane control desk or the hall door box |
| Left mouse | Use the item: clean, spray, grind, trace, cut, fit, weld, prime, stick a sticker |
| Right mouse | Peel off the sticker under the crosshair (sticker book in hand) |
| 1 2 3, mouse wheel | Switch hands (up to three items carried) |
| G | Put the item down (back on its stand when close to it) |
| R | Next sticker design |
| F | Flashlight on or off |
| Tab | Compact or full progress panel |
| I | Guide Book: tools with a Find button, dirt and damage, hole repair, crane, job and inspections, controls |
| Esc | Pause menu: settings, language (Thai or English), graphics quality, skip training, new game |

## How it works

- **Dirt**: every component (hull, turret, gun, both tracks, four running gear sets, engine bay, engine, four interior sections, garage floor, training plate) has its own box-projected dirt atlas with 14 layers (mud, dust, grease, oil, rust, water spots, wetness, foam, polish, degreaser, blast soot, burnt paint, soot gel, bare steel). Tools paint into these atlases locally, so only the spot you clean changes. Wet surfaces darken and dry with water spots, foam and degreaser dissolve grease, the flashlight makes remaining dirt glow faintly.
- **Tools**: pressure washer (cart), water hose (reel), foam sprayer, degreaser, soot remover gel, large and small brushes, microfiber cloth, metal polish, industrial vacuum (canister on a hose), inspection flashlight, angle grinder, template kit, plasma cutter, MIG welder, red oxide primer.
- **Hoses**: every hose (washer, water, vacuum, plasma, welder) is a rope simulation of its own: it sags, swings, settles on the floor, rests on what it touches instead of passing through the tank, and drags behind you as you walk.
- **Training yard**: an armour plate on a display stand carries mud, grease and oil, rust, blast soot, burnt paint and a shell hole. Eleven guided steps explain each method, mark the tools you need with beacons and show the progress: washer then snow foam for mud, degreaser then brush and rinse for grease, detail brush for rust, soot gel then brush and rinse for soot, grinder for burnt paint, primer for bare steel, the full hole repair, a final wipe. Then you open the hall doors at the control box and walk in. The yard has a tool shelter, a welding bay with a cutting table, flood light masts, a low loader, a forklift, a storage container, a guard hut with a barrier, flags, and a pine and birch forest with the city skyline behind it.
- **Battle damage**: four shell bursts left soot and burnt paint on the hull and turret; three armour piercing rounds went through the left hull side, the turret side and the glacis. Soot needs the gel (water only smears it), burnt paint must be ground to bare steel, bare steel must be primed. A hole is patched in eight steps: grind the torn edge back, trace it with the template, scribe the outline on the stock plate at the cutting table, cut the patch out with the plasma torch along the line, fit it, tack it at four points, weld the seam all round, grind the bead flush, prime.
- **Bridge crane** (250 t, semi automatic): choose a job at the control desk, the crane drives over the load and lowers its lifting beam, you hook every sling onto its marked lifting eye, keep people and access equipment out of the danger zone, then start the lift. Jobs: lift the hull onto four stands (+0.9 m, running gear and belly free), lift the turret off onto its stand (turret ring and fighting compartment open), split each track at the master pin and lay it out flat on the floor, and every job in reverse.
- **Access**: mobile stairs on the left side reach the deck; the turret is climbed from the deck with Space; a scaffold in front reaches the gun; a ladder at the rear reaches the turret roof; the inspection pit runs under the hull. The stairs and the scaffold roll on casters: stand next to one on the floor and press E to push it anywhere in the hall. At the top of the rear ladder, face away from the tank and press W to climb back down. All four crew hatches and the engine covers open with E, and you can climb inside.
- **Stages**: Initial inspection, Heavy mud removal, Exterior washing, Turret and gun, Battle damage repair, Tracks and suspension, Engine compartment, Interior, Final detailing and polishing. The progress panel tracks Hull, Turret, Main gun, Tracks, Suspension, Engine bay and Interior.
- **Hands**: three item slots. The pressure washer (16 m), water hose (24 m) and vacuum (13 m) hang on a hose: the hose is light and glides along the floor, and at full length it simply stops you from walking further.
- **Paint corner** (south west, Lackiererei): ten spray cans (Panzergrau, Dunkelgelb, Olivgrün, Rotbraun, Winterweiss, Signalrot, Blau, Signalgelb, Schwarz, Weiss) and a sticker book with eight designs (Balkenkreuz, turret number 112, unit emblem, aircraft kill marks, stencil warning, camouflage patch, cartoon mouse, Workshop 3 logo). Paint is a layer in the dirt atlas: sprayed over dirt it comes off when that dirt is cleaned. Stickers are decals that follow turret and hatches.
- **Base coat**: Panzer Grey by default, Dunkelgelb in the settings menu.
- **Language**: the interface, training, contract, film and report come in Thai or English (pause menu, Settings, Language; the browser language picks the first one). Signs, labels and posters in the world stay German.
- **Guide Book** (I): tabs for tools, every kind of dirt and damage, the ten hole repair steps, the crane, the job and inspection rules, and the controls. Find on a tool makes it glow through walls, with a marker and its distance, until you pick it up.
- **Tool service**: E on a hose unit (washer cart, hose reel, vacuum, plasma, welder) reels the hose in and drags the gun or head back home along the floor, from the floor or from your hand. A yellow button on the wall (west wall of the hall, back wall of the tool shelter) puts every tool back in its place, including the ones in your hands.
- **Inspections**: after the training, Hauptmann Weber from the museum inspects the work every 15 minutes of working time (paused while the game is paused). Each visit expects at least 5% more of the restoration, or a finished stage; progress above 5% carries over to the next visit (7% done: the next visit starts at 2% of 5%). A missed target does not stop the work: it costs 8 points of the final rating (S with no misses, then A, B, C, D). The progress panel shows the time to the next visit and the progress since the last one.
- **Open day**: when the last stage is done, a short film shows the Maus on display in the yard: rope barriers, a placard, a speaker's stage, bunting and visitors, with the colonel's speech. Then the handover report gives the rating, and you can walk round the display.
- **Saving**: progress (every dirt layer, paint, stickers, carried items, hatches, training step, hall doors, crane state, hole repairs, contract, inspections, display, position) is saved to IndexedDB on this device every 25 seconds, after each stage and when the tab is hidden.
- **Workshop**: a 12.8 cm ammunition rack, stencilled ammo crates, a bin of spent cases and brass on the floor, a sectioned round on a roped display, a spare MB 509 engine on a stand, an office corner with a chalkboard log, floodlights on tripods, jerrycans, gas bottles, a spare track run, wall conduits, a blueprint and posters.
- **Graphics**: warm afternoon light with sun shafts and dust motes, warm high-bay lamps, colour grading with vignette and film grain. High (ambient occlusion, 4K sun shadows, shadowed floodlight), Medium, Low in the pause menu.

## Files

| File | Purpose |
| --- | --- |
| `js/main.js` | Renderer, loading, loop, interaction, inspection, stages, save |
| `js/maus.js` | Procedural Maus exterior with hinged hatches and covers |
| `js/interior.js` | Crew compartments, turret interior, engine and cooling |
| `js/garage.js` | Maintenance hall, lights, equipment, stairs, scaffold, ladder, pit, doors, sky |
| `js/outdoor.js` | Training yard, hall exterior, shelter, welding bay, vehicles, forest and city |
| `js/tutorial.js` | Guided training steps, beacons and the training panel |
| `js/story.js` | Contract letter, inspections and rating, open day set, crowd and film |
| `js/crane.js` | Bridge crane, lifting beam, slings, stands, turret stand, track handling, control desk |
| `js/damage.js` | Blast marks, armour piercing holes and the patch repair process |
| `js/rope.js` | Hose rope physics |
| `js/service.js` | Hose reel-in targets, reset buttons, tool finder, floor hose runs |
| `js/guide.js` | Guide Book |
| `js/i18n.js`, `js/lang-th.js` | Language switch and the Thai dictionary |
| `js/dirt.js` | Dirt atlases, shader, painting, drying, statistics |
| `js/tools.js` | Tool definitions, effects on dirt, models, animations, hoses, three hand slots, hose tension |
| `js/paintshop.js` | Paint corner, spray can colours and models |
| `js/stickers.js` | Sticker designs and decals |
| `js/decor.js`, `js/props.js` | Hall dressing, ammunition, stations and props |
| `js/player.js` | First-person movement, collision, climbing, ladders, hatches |
| `js/effects.js` | Water, foam and mud particles, light shafts, dust motes |
| `js/audio.js` | Procedural spatial audio |
| `js/textures.js`, `js/util.js` | Generated textures and geometry helpers |
