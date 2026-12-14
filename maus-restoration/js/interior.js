// Maus interior: driver and radio operator compartment at the front, engine bay in the middle,
// fighting compartment and turret at the rear. Layout follows the documented arrangement: driver
// front left, radio operator front right, MB 509 V12 with generator in the centre bay, turret crew of
// commander, gunner and two loaders around the 12.8 cm breech. Interior paint is ivory, engine bay primer.
import * as THREE from 'three';
import { paint, mergePainted, boxMM, cyl, lathe, tube, place, profileSlab, invert, plateXZ, rect, roomBox } from './util.js';
import { D, COL, turretHW } from './maus.js';
import { fieldDirt } from './dirt.js';

const IV = COL.ivory;
const iv = (g, r = 0.55) => paint(g, IV, r, 0.04);
const st = (g, c = [0.3, 0.3, 0.29]) => paint(g, c, 0.4, 0.8);
const dk = (g, c = [0.1, 0.1, 0.1], r = 0.5) => paint(g, c, r, 0.2);
const primer = [0.42, 0.21, 0.15];

export function buildInterior(sys, T, roofY) {
	const group = new THREE.Group();
	const decals = new THREE.Group(); group.add(decals);
	const ladders = [];
	const lights = [];

	const dustIn = (x, y, z, nx, ny, nz) => { const f = fieldDirt({ mudLine: 0.0, mud: 0, dust: 0.85, grease: 0.15, oil: 0.08, rust: 0.12, seed: 21 })(x, y, z, nx, ny, nz); if (ny > 0.7 && y < 1.1) { f[0] = 0.55 + 0.3 * Math.sin(x * 3 + z * 2); f[3] = Math.max(f[3], 0.25); } return f; };
	const greasy = (seed) => (x, y, z, nx, ny, nz) => { const f = fieldDirt({ mudLine: 0, mud: 0, dust: 0.95, grease: 0.8, oil: 0.55, rust: 0.15, seed })(x, y, z, nx, ny, nz); f[2] = Math.max(f[2], 0.35); return f; };

	const engBay = sys.comp('engBay', { group: 'engine', label: 'Engine bay', density: 56, narrow: true, init: greasy(31), direct: 0.45, indirect: 0.35 });
	const engine = sys.comp('engine', { group: 'engine', label: 'Engine and cooling', density: 64, narrow: true, init: greasy(32), direct: 0.45, indirect: 0.35 });
	const frontShell = sys.comp('intFront', { group: 'interior', label: 'Driver compartment', density: 56, narrow: true, init: dustIn, envI: 0.35, direct: 0.05, indirect: 0.2 });
	const frontEq = sys.comp('intFrontEq', { group: 'interior', label: 'Driver and radio stations', density: 72, narrow: true, init: dustIn, envI: 0.35, direct: 0.05, indirect: 0.2 });
	const fightShell = sys.comp('intFight', { group: 'interior', label: 'Fighting compartment', density: 48, narrow: true, init: dustIn, envI: 0.35, direct: 0.05, indirect: 0.2 });
	const fightEq = sys.comp('intFightEq', { group: 'interior', label: 'Turret equipment', density: 64, narrow: true, init: dustIn, envI: 0.35, direct: 0.05, indirect: 0.2 });

	const { DECK, FIRE, OPEN0, OPEN1 } = D;
	const SH = 1.02; // sponson shelf / basket floor height
	const WL = 0.6; // well floor

	// ================================================================ engine bay (z 0.55 .. FIRE)
	{
		const z0 = 0.55, z1 = FIRE, xw = 1.6, top = DECK - 0.02;
		const shell = [];
		shell.push(rect(0, 1, -xw, SH, top, z0, z1), rect(0, -1, xw, SH, top, z0, z1));
		shell.push(rect(2, 1, z0, -xw, xw, SH, top), rect(2, -1, z1, -xw, xw, SH, top));
		shell.push(rect(1, 1, SH, 0.55, xw, z0, z1), rect(1, 1, SH, -xw, -0.55, z0, z1));
		shell.push(roomBox(-0.55, WL, z0, 0.55, SH, z1, ['py']));
		// roof underside around the opening
		shell.push(rect(1, -1, top, -xw, xw, z0, OPEN0), rect(1, -1, top, 1.45, xw, OPEN0, OPEN1), rect(1, -1, top, -xw, -1.45, OPEN0, OPEN1), rect(1, -1, top, -xw, xw, OPEN1, z1));
		engBay.add(paint(mergePainted(shell.map((g) => paint(g, primer, 0.7, 0.05))), primer, 0.7, 0.05));
		// mounts, cable runs and fuel lines on the walls
		const det = [];
		for (const s of [1, -1]) {
			det.push(st(tube([[s * 1.57, 1.85, z0 + 0.1], [s * 1.57, 1.85, z1 - 0.1]], 0.015, 6, 8), [0.55, 0.36, 0.2]));
			det.push(st(tube([[s * 1.57, 1.78, z0 + 0.1], [s * 1.57, 1.78, z1 - 0.1]], 0.012, 6, 8), [0.55, 0.36, 0.2]));
			det.push(dk(tube([[s * 1.56, 1.7, z0 + 0.1], [s * 1.56, 1.7, z1 - 0.1]], 0.025, 6, 8)));
			for (let i = 0; i < 5; i++) det.push(st(boxMM(s * 1.6 - 0.04, 1.66, z0 + 0.25 + i * 0.47, s * 1.6 + 0.0, 1.9, z0 + 0.29 + i * 0.47)));
			det.push(paint(boxMM(s * 0.47, WL, 1.1, s * 0.55, 0.75, 2.7), [0.25, 0.25, 0.25], 0.5, 0.6));
		}
		engBay.add(mergePainted(det));

		// ---- MB 509 V12 engine + generator + cooling
		const eng = [];
		const block = [0.22, 0.22, 0.22], alu = [0.6, 0.6, 0.58], exh = [0.27, 0.19, 0.13], copper = [0.62, 0.4, 0.24];
		const B = (g, c = block, r = 0.5, m = 0.45) => paint(g, c, r, m);
		eng.push(B(boxMM(-0.34, WL + 0.02, 1.2, 0.34, 1.12, 2.62)));
		eng.push(B(boxMM(-0.28, WL, 1.25, 0.28, WL + 0.12, 2.55), [0.18, 0.18, 0.18]));
		for (const s of [1, -1]) {
			// cylinder bank tilted 30 degrees
			const bank = boxMM(-0.16, 0, 1.22, 0.16, 0.48, 2.6); place(bank, s * 0.17, 1.02, 0, 0, 0, -s * 0.52); eng.push(B(bank));
			const cover = boxMM(-0.13, 0.48, 1.25, 0.13, 0.56, 2.57); place(cover, s * 0.17, 1.02, 0, 0, 0, -s * 0.52); eng.push(B(cover, alu, 0.35, 0.85));
			// exhaust manifold with six stubs
			const ex = s * 0.56;
			eng.push(B(tube([[ex, 1.32, 2.55], [ex, 1.3, 1.6], [ex, 1.25, 0.9], [s * 0.45, 1.05, 0.62]], 0.055, 8, 24), exh, 0.85, 0.5));
			for (let i = 0; i < 6; i++) { const z = 1.35 + i * 0.22; eng.push(B(tube([[s * 0.4, 1.38, z], [s * 0.5, 1.35, z], [ex, 1.31, z]], 0.035, 6, 6), exh, 0.85, 0.5)); }
			// spark plug leads
			for (let i = 0; i < 6; i++) { const z = 1.35 + i * 0.22; eng.push(B(tube([[s * 0.33, 1.6, z], [s * 0.28, 1.68, z + 0.05], [s * 0.12, 1.66, 1.4]], 0.008, 5, 8), [0.12, 0.1, 0.08], 0.6, 0.1)); }
		}
		// intake manifold, carburettors and air filters in the V
		eng.push(B(boxMM(-0.09, 1.45, 1.3, 0.09, 1.6, 2.5), alu, 0.35, 0.85));
		for (const z of [1.55, 2.25]) { eng.push(B(cyl(0.16, 0.16, 0.18, 22).translate(0, 1.72, z), [0.24, 0.27, 0.22], 0.55, 0.4)); eng.push(B(cyl(0.18, 0.18, 0.03, 22).translate(0, 1.82, z), [0.24, 0.27, 0.22], 0.55, 0.4)); eng.push(B(cyl(0.03, 0.03, 0.04, 8).translate(0, 1.85, z), alu, 0.3, 0.9)); }
		// flywheel housing and generator (electric drive)
		eng.push(B(lathe([[0.0, 0], [0.38, 0], [0.4, 0.05], [0.4, 0.12], [0.3, 0.16], [0, 0.16]], 28, 'z').translate(0, 0.98, 1.05)));
		eng.push(B(cyl(0.37, 0.37, 0.48, 28, 'z').translate(0, 0.98, 0.82), [0.27, 0.28, 0.26]));
		for (let i = 0; i < 6; i++) eng.push(B(cyl(0.39, 0.39, 0.02, 28, 'z').translate(0, 0.98, 0.62 + i * 0.08), [0.3, 0.31, 0.29], 0.45, 0.6));
		eng.push(B(boxMM(-0.15, 1.33, 0.7, 0.15, 1.45, 0.95), [0.15, 0.15, 0.15]));
		for (let i = 0; i < 3; i++) eng.push(B(cyl(0.02, 0.02, 0.06, 8).translate(-0.08 + i * 0.08, 1.48, 0.82), copper, 0.35, 0.9));
		// radiators with fan shrouds on both sponsons
		for (const s of [1, -1]) {
			const xa = Math.min(s * 0.62, s * 1.52), xb = Math.max(s * 0.62, s * 1.52);
			eng.push(B(boxMM(xa, SH, 1.08, xb, 1.5, 2.66), [0.16, 0.16, 0.15], 0.7, 0.5));
			for (let i = 0; i < 18; i++) eng.push(B(boxMM(xa + 0.02, 1.5, 1.12 + i * 0.085, xb - 0.02, 1.52, 1.14 + i * 0.085), [0.3, 0.3, 0.28], 0.5, 0.7));
			for (const z of [1.48, 2.26]) {
				const cxp = s * 1.07;
				eng.push(B(lathe([[0.33, 0], [0.33, 0.16], [0.3, 0.17], [0.3, 0.01]], 28).translate(cxp, 1.52, z), block, 0.5, 0.4));
				eng.push(B(cyl(0.07, 0.07, 0.1, 14).translate(cxp, 1.6, z), alu, 0.35, 0.85));
				for (let b = 0; b < 6; b++) { const blade = boxMM(0.05, -0.006, -0.05, 0.29, 0.006, 0.05); place(blade, cxp, 1.62, z, 0.35, b / 6 * Math.PI * 2, 0); eng.push(B(blade, alu, 0.35, 0.85)); }
			}
			// coolant pipes from engine to radiators
			eng.push(B(tube([[s * 0.3, 1.05, 2.64], [s * 0.4, 1.1, 2.72], [s * 0.6, 1.25, 2.7], [s * 0.75, 1.3, 2.62]], 0.04, 8, 20), copper, 0.35, 0.9));
			eng.push(B(tube([[s * 0.25, 0.85, 2.64], [s * 0.45, 0.9, 2.72], [s * 0.65, 1.1, 2.72], [s * 0.85, 1.12, 2.62]], 0.035, 8, 20), [0.08, 0.08, 0.08], 0.7, 0.05));
		}
		// oil cooler, fuel pump, cable loom
		eng.push(B(boxMM(-0.3, 1.12, 2.62, 0.3, 1.38, 2.74), [0.3, 0.3, 0.29], 0.5, 0.6));
		eng.push(B(cyl(0.06, 0.06, 0.2, 12).translate(0.42, 0.85, 2.3), alu, 0.35, 0.85));
		eng.push(B(tube([[0.42, 0.95, 2.3], [0.5, 1.1, 2.5], [0.52, 1.4, 2.7], [0.6, 1.8, 2.76]], 0.012, 6, 16), copper, 0.35, 0.9));
		eng.push(B(tube([[-0.2, 1.48, 0.95], [-0.38, 1.5, 1.2], [-0.42, 1.6, 2.0], [-0.5, 1.75, 2.7]], 0.022, 6, 20), [0.08, 0.08, 0.08], 0.65, 0.05));
		engine.add(mergePainted(eng));
	}

	// ================================================================ front compartment (FIRE .. front)
	{
		const xw = 1.6, roof = DECK - 0.1;
		const prof = [[FIRE, SH], [4.3, SH], [4.3, 1.38], [3.5, roof], [FIRE, roof]];
		const sh = [];
		sh.push(invert(profileSlab(prof, () => -xw, () => xw, { skip: [0, 3] })));
		sh.push(plateXZ([[-xw, FIRE], [xw, FIRE], [xw, 3.5], [-xw, 3.5]], [{ x: 0.85, z: 3.15, r: 0.31 }, { x: -0.85, z: 3.15, r: 0.31 }], roof, false));
		sh.push(rect(1, 1, SH, 0.55, xw, FIRE, 4.3), rect(1, 1, SH, -xw, -0.55, FIRE, 4.3));
		sh.push(roomBox(-0.55, WL, FIRE, 0.55, SH, 4.05, ['py']));
		// hatch tubes between the interior roof and the deck
		for (const x of [0.85, -0.85]) sh.push(invert(lathe([[0.31, roof], [0.31, DECK]], 24).translate(x, 0, 3.15)));
		frontShell.add(mergePainted(sh.map((g) => iv(g))));
		// tread plate floor overlay in the well
		frontShell.add(paint(rect(1, 1, WL + 0.005, -0.54, 0.54, FIRE + 0.01, 4.04), [0.42, 0.42, 0.4], 0.45, 0.7));

		const eq = [];
		const leather = [0.27, 0.17, 0.1], radio = [0.22, 0.24, 0.21], black = [0.08, 0.08, 0.08];
		const seat = (x, z) => {
			eq.push(st(cyl(0.04, 0.04, 0.26, 10).translate(x, SH + 0.13, z)));
			eq.push(paint(boxMM(x - 0.22, SH + 0.26, z - 0.2, x + 0.22, SH + 0.34, z + 0.2), leather, 0.75, 0.0));
			eq.push(paint(boxMM(x - 0.22, SH + 0.3, z - 0.24, x + 0.22, SH + 0.78, z - 0.17), leather, 0.75, 0.0));
			eq.push(st(boxMM(x - 0.24, SH + 0.24, z - 0.22, x + 0.24, SH + 0.27, z + 0.22)));
		};
		seat(0.95, 3.15); seat(-0.95, 3.15);
		// driver: steering levers, pedals, instrument panel, vision block
		for (const x of [0.78, 1.12]) { eq.push(st(tube([[x, SH, 3.72], [x, SH + 0.35, 3.62], [x, SH + 0.62, 3.5]], 0.018, 6, 10))); eq.push(dk(cyl(0.03, 0.03, 0.1, 10).translate(x, SH + 0.67, 3.48))); }
		for (const x of [0.82, 1.08]) eq.push(st(boxMM(x - 0.05, SH + 0.05, 3.85, x + 0.05, SH + 0.2, 3.92)));
		eq.push(dk(boxMM(0.55, 1.45, 3.6, 1.45, 1.72, 3.7), [0.12, 0.12, 0.12], 0.55));
		eq.push(dk(boxMM(0.65, 1.82, 3.32, 1.05, roof, 3.48), [0.15, 0.15, 0.14], 0.5));
		eq.push(paint(boxMM(0.7, 1.84, 3.31, 1.0, 1.9, 3.32), [0.05, 0.08, 0.08], 0.05, 0.4));
		// radio operator: two radio sets, intercom, map board
		eq.push(paint(boxMM(-1.58, 1.32, 3.35, -1.2, 1.62, 3.75), radio, 0.55, 0.3));
		eq.push(paint(boxMM(-1.58, 1.64, 3.35, -1.24, 1.9, 3.75), radio, 0.55, 0.3));
		for (let i = 0; i < 4; i++) eq.push(dk(cyl(0.025, 0.025, 0.03, 10, 'x').translate(-1.185, 1.4 + i * 0.05, 3.45 + i * 0.07)));
		eq.push(paint(boxMM(-1.58, 1.4, 2.9, -1.48, 1.6, 3.1), black, 0.5, 0.2));
		eq.push(paint(boxMM(-0.75, 1.62, 3.82, -0.35, 1.64, 4.1), [0.3, 0.27, 0.2], 0.8, 0));
		// fire extinguisher and stowage box on the firewall
		eq.push(paint(cyl(0.07, 0.07, 0.45, 16).translate(0.3, 1.35, FIRE + 0.1), [0.55, 0.12, 0.08], 0.45, 0.2));
		eq.push(paint(boxMM(-0.45, 1.25, FIRE, -0.15, 1.55, FIRE + 0.15), [0.3, 0.3, 0.28], 0.6, 0.2));
		eq.push(st(tube([[-1.5, 1.3, FIRE + 0.05], [-0.6, 1.88, FIRE + 0.05], [0.6, 1.88, FIRE + 0.05], [1.5, 1.3, FIRE + 0.05]], 0.015, 6, 20), [0.1, 0.1, 0.1]));
		eq.push(iv(cyl(0.07, 0.08, 0.05, 14).translate(0, roof - 0.025, 3.25), 0.4));
		// ---- full-scale detail: panel switches, conduits, stowage, crew kit
		const olive = [0.24, 0.26, 0.2], fgrey = [0.36, 0.37, 0.35], rubber = [0.06, 0.06, 0.06], canvas = [0.34, 0.31, 0.22], steel = [0.45, 0.46, 0.45];
		// driver panel: switch row, rotary switches, bolts, cable entry
		for (let i = 0; i < 6; i++) { const x = 0.62 + i * 0.075; eq.push(st(boxMM(x - 0.015, 1.48, 3.585, x + 0.015, 1.52, 3.6), steel)); eq.push(dk(cyl(0.005, 0.005, 0.04, 6, 'z').translate(x, 1.5, 3.57), rubber, 0.4)); }
		for (const x of [1.32, 1.4]) eq.push(dk(cyl(0.022, 0.022, 0.025, 12, 'z').translate(x, 1.5, 3.588), rubber, 0.4));
		for (const [x, y] of [[0.57, 1.47], [1.43, 1.47], [0.57, 1.7], [1.43, 1.7]]) eq.push(st(cyl(0.008, 0.008, 0.012, 6, 'z').translate(x, y, 3.595), steel));
		eq.push(dk(tube([[1.0, 1.45, 3.66], [1.0, 1.3, 3.7], [1.15, 1.18, 3.85], [1.5, 1.18, 3.9]], 0.02, 6, 16)));
		// electric drive controller box with handle beside the driver
		eq.push(paint(boxMM(1.25, SH, 3.38, 1.56, SH + 0.34, 3.72), olive, 0.55, 0.3));
		eq.push(st(boxMM(1.24, SH + 0.3, 3.4, 1.25, SH + 0.32, 3.7), steel));
		eq.push(st(tube([[1.35, SH + 0.34, 3.5], [1.35, SH + 0.5, 3.48], [1.33, SH + 0.62, 3.45]], 0.012, 6, 8)));
		eq.push(dk(cyl(0.025, 0.025, 0.05, 10).translate(1.33, SH + 0.65, 3.45)));
		for (let i = 0; i < 4; i++) eq.push(st(boxMM(1.555, SH + 0.05 + i * 0.07, 3.42, 1.56, SH + 0.08 + i * 0.07, 3.68), [0.2, 0.2, 0.2]));
		// gear / direction selector between the seats
		eq.push(st(boxMM(0.58, SH, 3.3, 0.7, SH + 0.08, 3.55), fgrey));
		eq.push(st(tube([[0.64, SH + 0.08, 3.42], [0.64, SH + 0.3, 3.38], [0.62, SH + 0.44, 3.34]], 0.01, 6, 8), steel));
		eq.push(dk(cyl(0.022, 0.022, 0.04, 10).translate(0.62, SH + 0.46, 3.34)));
		// conduits and junction boxes along both side walls and the roof
		for (const s of [1, -1]) {
			const wx = s * 1.575;
			eq.push(st(tube([[wx, 1.82, FIRE + 0.05], [wx, 1.82, 3.35], [wx, 1.72, 3.75]], 0.014, 6, 16), [0.12, 0.12, 0.12]));
			eq.push(st(tube([[wx, 1.76, FIRE + 0.05], [wx, 1.76, 3.3]], 0.01, 6, 8), [0.5, 0.36, 0.2]));
			for (const z of [3.0, 3.3]) eq.push(st(boxMM(wx - s * 0.02, 1.74, z - 0.015, wx + s * 0.005, 1.85, z + 0.015), steel));
			eq.push(paint(boxMM(Math.min(wx, wx - s * 0.08), 1.6, 2.95, Math.max(wx, wx - s * 0.08), 1.72, 3.1), fgrey, 0.5, 0.4));
			eq.push(st(cyl(0.012, 0.012, 0.09, 8, 'x').translate(wx - s * 0.04, 1.66, 3.025), steel));
		}
		eq.push(st(tube([[-1.4, roof - 0.03, 3.0], [-0.3, roof - 0.03, 3.0], [0, roof - 0.03, 3.2]], 0.01, 6, 12), [0.12, 0.12, 0.12]));
		eq.push(st(tube([[1.4, roof - 0.03, 3.0], [0.3, roof - 0.03, 3.0], [0.06, roof - 0.03, 3.2]], 0.01, 6, 12), [0.12, 0.12, 0.12]));
		// grab handles beside the hatches
		for (const x of [0.85, -0.85]) for (const dz of [-0.42, 0.42]) eq.push(st(tube([[x - 0.12, roof, 3.15 + dz], [x - 0.12, roof - 0.06, 3.15 + dz], [x + 0.12, roof - 0.06, 3.15 + dz], [x + 0.12, roof, 3.15 + dz]], 0.01, 6, 12), steel));
		// intercom boxes with headset cords, headsets hanging on hooks
		for (const [x, s] of [[1.2, 1], [-0.62, -1]]) {
			eq.push(paint(boxMM(x - 0.06, 1.55, FIRE + 0.01, x + 0.06, 1.7, FIRE + 0.07), [0.12, 0.13, 0.12], 0.5, 0.3));
			eq.push(dk(cyl(0.014, 0.014, 0.03, 8, 'z').translate(x, 1.65, FIRE + 0.085), rubber));
			eq.push(dk(tube([[x, 1.58, FIRE + 0.07], [x + s * 0.04, 1.35, FIRE + 0.12], [x + s * 0.12, 1.32, FIRE + 0.08], [x + s * 0.16, 1.5, FIRE + 0.04]], 0.005, 5, 16), rubber));
			const band = new THREE.TorusGeometry(0.085, 0.008, 6, 16, Math.PI); place(band, x + s * 0.16, 1.47, FIRE + 0.05, 0, 0, 0); eq.push(dk(band, [0.15, 0.13, 0.1]));
			for (const dx of [-0.085, 0.085]) eq.push(dk(cyl(0.035, 0.035, 0.03, 12, 'x').translate(x + s * 0.16 + dx, 1.47, FIRE + 0.05), rubber));
		}
		// steel helmets on wall hooks
		for (const [x, z] of [[-1.5, 2.92], [1.5, 2.92]]) {
			const h = new THREE.SphereGeometry(0.12, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2); place(h, x, 1.42, z, Math.sign(x) * -1.2, 0, 0);
			eq.push(paint(h, [0.27, 0.29, 0.25], 0.6, 0.3));
		}
		// MP 40 magazine pouches and map case on the radio side
		for (let i = 0; i < 3; i++) eq.push(paint(boxMM(-1.58, 1.15, 3.85 + i * 0.09, -1.54, 1.38, 3.93 + i * 0.09), canvas, 0.85, 0));
		eq.push(paint(boxMM(-1.58, 1.62, 2.95, -1.55, 1.92, 3.28), [0.3, 0.2, 0.12], 0.8, 0));
		// batteries under the radio operator's shelf, with terminals and straps
		for (let i = 0; i < 2; i++) {
			const x0 = -1.58 + i * 0.2;
			eq.push(paint(boxMM(x0, SH, 3.82, x0 + 0.18, SH + 0.24, 4.15), [0.1, 0.1, 0.1], 0.55, 0.1));
			for (const dz of [0.06, 0.27]) eq.push(paint(cyl(0.015, 0.015, 0.03, 8).translate(x0 + 0.09, SH + 0.255, 3.82 + dz), [0.6, 0.5, 0.3], 0.3, 0.9));
		}
		eq.push(st(boxMM(-1.59, SH + 0.24, 3.97, -1.18, SH + 0.25, 4.0), steel));
		// spare fuel and oil cans strapped to the firewall
		eq.push(paint(boxMM(-1.2, SH, FIRE + 0.01, -0.95, SH + 0.36, FIRE + 0.16), [0.28, 0.3, 0.24], 0.6, 0.2));
		eq.push(st(boxMM(-1.21, SH + 0.24, FIRE + 0.15, -0.94, SH + 0.27, FIRE + 0.17), steel));
		// floor escape hatch in the well with its release lever
		eq.push(st(cyl(0.3, 0.3, 0.012, 28).translate(0, WL + 0.012, 3.55), [0.38, 0.38, 0.36]));
		for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; eq.push(st(cyl(0.014, 0.014, 0.012, 6).translate(Math.cos(a) * 0.27, WL + 0.022, 3.55 + Math.sin(a) * 0.27), steel)); }
		eq.push(st(tube([[-0.12, WL + 0.02, 3.55], [-0.12, WL + 0.06, 3.55], [0.12, WL + 0.06, 3.55], [0.12, WL + 0.02, 3.55]], 0.01, 6, 10), steel));
		// ventilator fan on the firewall with guard
		eq.push(paint(cyl(0.14, 0.14, 0.08, 20, 'z').translate(0, 1.72, FIRE + 0.04), fgrey, 0.5, 0.4));
		for (let i = 0; i < 4; i++) { const r = new THREE.TorusGeometry(0.04 + i * 0.03, 0.004, 4, 20); place(r, 0, 1.72, FIRE + 0.085); eq.push(st(r, steel)); }
		eq.push(dk(tube([[0, 1.86, FIRE + 0.04], [0, roof - 0.02, FIRE + 0.04]], 0.012, 6, 4)));
		// dome lamp housings and caged lamp over the radio
		eq.push(st(cyl(0.05, 0.05, 0.06, 12, 'x').translate(-1.555, 1.88, 3.4), fgrey));
		for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; eq.push(st(tube([[-1.53, 1.88 + Math.cos(a) * 0.045, 3.4 + Math.sin(a) * 0.045], [-1.47, 1.88 + Math.cos(a) * 0.04, 3.4 + Math.sin(a) * 0.04], [-1.45, 1.88, 3.4]], 0.003, 4, 6), steel)); }
		frontEq.add(mergePainted(eq));
		// lamp lenses and panel warning lights (emissive, non-colliding)
		const lensM = new THREE.MeshStandardMaterial({ color: 0x333333, emissive: 0xffd9a0, emissiveIntensity: 2.2, roughness: 0.3 });
		const dome = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lensM); dome.position.set(0, roof - 0.05, 3.25); decals.add(dome);
		const cage = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), lensM); cage.position.set(-1.49, 1.88, 3.4); decals.add(cage);
		for (const [x, c] of [[1.35, 0xff3a22], [1.39, 0x44ff55], [1.43, 0xffb020]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.012, 12), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: c, emissiveIntensity: 1.6 })); m.position.set(x, 1.69, 3.596); m.rotation.y = Math.PI; decals.add(m); }
		// instrument faces
		const gauges = [['U/MIN', 0.72], ['OEL', 0.98], ['V', 1.24]];
		for (const [lbl, x] of gauges) {
			const m = new THREE.Mesh(new THREE.CircleGeometry(0.07, 24), new THREE.MeshStandardMaterial({ map: T.gauge(lbl), roughness: 0.25, metalness: 0 }));
			m.position.set(x, 1.6, 3.597); m.rotation.y = Math.PI; decals.add(m);
		}
		const l = new THREE.PointLight(0xffd9a0, 0.9, 3.2, 2); l.position.set(0, roof - 0.1, 3.25); lights.push(l);
	}

	// ================================================================ fighting compartment and turret interior
	const tRoof = roofY - 0.08;
	{
		const z0 = -3.45, z1 = 0.55, xw = 1.6;
		const sh = [];
		sh.push(roomBox(-xw, SH, z0, xw, DECK, z1, ['py']));
		const ihw = (y) => turretHW(y) - 0.15;
		const arc = []; for (let i = 0; i <= 10; i++) { const a = THREE.MathUtils.degToRad(-50 + i * 11.8); arc.push([0.12 + Math.cos(a) * 0.56, 2.74 + Math.sin(a) * 0.56]); }
		arc[arc.length - 1][1] = tRoof;
		const prof = [[-3.45, DECK], [arc[0][0], DECK], ...arc, [-3.0, tRoof]];
		sh.push(invert(profileSlab(prof, (y) => -ihw(y), (y) => ihw(y), { skip: [0, prof.length - 2] })));
		const rw = ihw(tRoof);
		sh.push(plateXZ([[-rw, -3.0], [rw, -3.0], [rw, arc[arc.length - 1][0]], [-rw, arc[arc.length - 1][0]]], [{ x: -0.7, z: -1.85, r: 0.32 }, { x: 0.45, z: -1.85, r: 0.32 }], tRoof, false));
		for (const x of [-0.7, 0.45]) sh.push(invert(lathe([[0.32, tRoof], [0.32, roofY]], 24).translate(x, 0, -1.85)));
		for (const s of [1, -1]) sh.push(rect(1, -1, DECK - 0.005, s > 0 ? ihw(DECK) : -xw, s > 0 ? xw : -ihw(DECK), z0, z1));
		sh.push(rect(1, -1, DECK - 0.005, -ihw(DECK), ihw(DECK), arc[0][0], z1));
		fightShell.add(mergePainted(sh.map((g) => iv(g))));
		fightShell.add(paint(rect(1, 1, SH + 0.005, -1.58, 1.58, z0 + 0.02, z1 - 0.02), [0.4, 0.4, 0.38], 0.45, 0.7));

		const eq = [];
		const gy = D.GUN_Y; const brass = [0.72, 0.56, 0.28]; const leather = [0.27, 0.17, 0.1]; const black = [0.08, 0.08, 0.08];
		// 12.8 cm breech, cradle, recoil cylinders and guard
		eq.push(iv(cyl(0.22, 0.22, 1.1, 24, 'z').translate(0, gy, 0.0)));
		for (const dy of [0.27, -0.27]) eq.push(st(cyl(0.075, 0.075, 1.15, 14, 'z').translate(0, gy + dy, -0.05), [0.45, 0.45, 0.43]));
		eq.push(iv(boxMM(-0.3, gy - 0.3, -1.05, 0.3, gy + 0.3, -0.55)));
		eq.push(st(boxMM(-0.27, gy - 0.25, -1.08, 0.27, gy + 0.25, -1.04), [0.4, 0.4, 0.38]));
		eq.push(st(tube([[0.3, gy + 0.05, -0.8], [0.42, gy + 0.1, -0.85], [0.45, gy + 0.3, -0.9]], 0.02, 6, 10)));
		for (const s of [1, -1]) eq.push(st(tube([[s * 0.34, gy - 0.25, -0.55], [s * 0.36, gy - 0.25, -1.9], [s * 0.36, gy + 0.2, -2.0], [s * 0.34, gy + 0.2, -0.55]], 0.02, 6, 24), [0.35, 0.35, 0.33]));
		eq.push(paint(boxMM(-0.3, gy - 0.85, -1.9, 0.3, gy - 0.3, -1.1), [0.32, 0.3, 0.22], 0.85, 0));
		// 7.5 cm coaxial breech
		eq.push(iv(cyl(0.09, 0.09, 0.7, 16, 'z').translate(-0.42, 2.58, 0.15)));
		eq.push(iv(boxMM(-0.56, 2.44, -0.45, -0.28, 2.72, -0.15)));
		// rangefinder across the turret front
		eq.push(iv(cyl(0.1, 0.1, 2.36, 20, 'x').translate(0, 3.08, 0.05)));
		eq.push(dk(cyl(0.05, 0.05, 0.25, 12, 'z').translate(-0.6, 3.05, -0.15)));
		// gunner (left of gun): seat, telescopic sight, handwheels
		const seat = (x, y, z, back = true) => {
			eq.push(st(cyl(0.04, 0.04, y - SH, 10).translate(x, (y + SH) / 2, z)));
			eq.push(paint(boxMM(x - 0.2, y, z - 0.18, x + 0.2, y + 0.08, z + 0.18), leather, 0.75, 0));
			if (back) eq.push(paint(boxMM(x - 0.2, y + 0.05, z - 0.24, x + 0.2, y + 0.5, z - 0.17), leather, 0.75, 0));
		};
		seat(0.85, 1.55, -0.3); seat(0.95, 2.0, -1.2); seat(-0.9, 1.5, -0.9, false); seat(-0.95, 1.5, -2.6, false);
		eq.push(dk(cyl(0.045, 0.045, 0.8, 14, 'z').translate(0.55, 2.86, 0.05)));
		eq.push(dk(cyl(0.035, 0.05, 0.12, 14, 'z').translate(0.55, 2.86, -0.4)));
		const hw = new THREE.TorusGeometry(0.13, 0.015, 8, 24); place(hw, 0.45, 2.3, -0.3, 0, Math.PI / 2, 0); eq.push(st(hw, [0.1, 0.1, 0.1]));
		const hw2 = new THREE.TorusGeometry(0.11, 0.015, 8, 24); place(hw2, 0.85, 2.05, -0.05, 0.4, 0, 0); eq.push(st(hw2, [0.1, 0.1, 0.1]));
		eq.push(iv(boxMM(0.7, 1.75, -0.1, 1.0, 2.0, 0.15)));
		// commander's periscope tube under the cupola
		eq.push(dk(cyl(0.06, 0.06, 0.35, 14).translate(0.45, tRoof - 0.17, -0.55)));
		eq.push(dk(boxMM(0.37, tRoof - 0.45, -0.66, 0.53, tRoof - 0.33, -0.5)));
		// ammunition: 12.8 cm projectiles in the turret bustle, cases in the sponsons, 7.5 cm rack
		for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) {
			const z = -3.39, y = 1.35;
			const x = -1.2 + i * 0.4;
			eq.push(paint(cyl(0.064, 0.064, 0.45, 14, 'z').translate(x, y + r * 0.15, z + 0.22), [0.3, 0.3, 0.27], 0.5, 0.5));
			eq.push(paint(lathe([[0.064, 0], [0.05, 0.12], [0.0, 0.22]], 14, 'z').translate(x, y + r * 0.15, z + 0.45), [0.55, 0.45, 0.25], 0.4, 0.7));
		}
		eq.push(iv(boxMM(-1.45, SH, -3.44, 1.45, 1.22, -2.85)));
		for (const s of [1, -1]) {
			eq.push(iv(boxMM(Math.min(s * 1.2, s * 1.59), SH, -2.8, Math.max(s * 1.2, s * 1.59), SH + 0.06, -0.5)));
			for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) eq.push(paint(cyl(0.08, 0.08, 0.38, 16, 'z').translate(s * (1.3 + j * 0.17), SH + 0.14 + j * 0.0, -2.6 + i * 0.36), brass, 0.3, 0.9));
			eq.push(st(boxMM(Math.min(s * 1.2, s * 1.59), SH + 0.22, -2.8, Math.max(s * 1.2, s * 1.59), SH + 0.25, -0.5), [0.3, 0.3, 0.28]));
		}
		{ const rx = ihw(2.78) - 0.02; // 7.5 cm rack on the left turret wall, kept inside the armour
			for (let i = 0; i < 5; i++) eq.push(paint(cyl(0.045, 0.045, 0.5, 12, 'x').translate(-(rx - 0.33), 2.3 + i * 0.1, -0.2), brass, 0.3, 0.9));
			eq.push(iv(boxMM(-rx, 2.22, -0.45, -(rx - 0.06), 2.78, 0.05))); }
		// traverse motor, ventilator, intercom, junction boxes, lights
		eq.push(paint(cyl(0.14, 0.14, 0.4, 18, 'z').translate(-1.15, 1.55, 0.2), [0.25, 0.27, 0.25], 0.5, 0.4));
		eq.push(iv(cyl(0.16, 0.16, 0.12, 20).translate(-0.35, tRoof - 0.06, -0.15)));
		eq.push(paint(boxMM(1.3, 2.3, -2.2, 1.42, 2.55, -1.95), black, 0.5, 0.2));
		eq.push(paint(boxMM(-1.42, 2.3, -2.6, -1.3, 2.5, -2.3), black, 0.5, 0.2));
		eq.push(st(tube([[ihw(2.4) - 0.04, 2.4, -3.0], [ihw(2.9) - 0.04, 2.9, -2.0], [ihw(3.05) - 0.04, 3.05, -1.0], [ihw(3.05) - 0.06, 3.05, 0.1]], 0.015, 6, 24), [0.1, 0.1, 0.1]));
		eq.push(iv(cyl(0.07, 0.08, 0.05, 14).translate(0.0, tRoof - 0.025, -2.4), 0.4));
		// ---- full-scale detail: gun mechanism, traverse, sights, stowage, lamps
		const steel = [0.45, 0.46, 0.45], fgrey = [0.36, 0.37, 0.35], olive = [0.24, 0.26, 0.2], rubber = [0.06, 0.06, 0.06], canvas = [0.34, 0.31, 0.22], webbing = [0.3, 0.26, 0.17], red = [0.55, 0.12, 0.08];
		// traverse ring gear: toothed racks along the turret opening edges, roller brackets
		const ox = ihw(DECK) - 0.02, zA = -3.4, zB = arc[0][0];
		for (const s of [1, -1]) {
			eq.push(st(boxMM(Math.min(s * ox, s * (ox + 0.08)), DECK - 0.09, zA, Math.max(s * ox, s * (ox + 0.08)), DECK - 0.01, zB), [0.28, 0.28, 0.27]));
			for (let z = zA + 0.03; z < zB - 0.02; z += 0.06) eq.push(st(boxMM(Math.min(s * ox, s * (ox - 0.025)), DECK - 0.085, z, Math.max(s * ox, s * (ox - 0.025)), DECK - 0.035, z + 0.03), [0.32, 0.32, 0.31]));
			for (let z = zA + 0.3; z < zB; z += 0.9) eq.push(st(cyl(0.035, 0.035, 0.05, 12, 'x').translate(s * (ox + 0.1), DECK - 0.06, z), steel));
		}
		// slip ring and cable bundle at the centre of the turret floor
		eq.push(paint(cyl(0.12, 0.14, 0.16, 20).translate(-0.05, SH + 0.08, -1.0), [0.2, 0.2, 0.2], 0.5, 0.5));
		eq.push(paint(cyl(0.08, 0.08, 0.03, 20).translate(-0.05, SH + 0.175, -1.0), [0.6, 0.42, 0.25], 0.35, 0.9));
		eq.push(dk(tube([[-0.05, SH + 0.18, -1.0], [-0.05, SH + 0.25, -1.08], [0.1, SH + 0.32, -1.6], [0.2, SH + 0.5, -1.95]], 0.018, 6, 16)));
		// breech: wedge slot, operating handle, firing lever, spent case guard frame
		eq.push(dk(boxMM(-0.24, gy - 0.05, -1.086, 0.24, gy + 0.05, -1.08), [0.08, 0.08, 0.08], 0.4));
		eq.push(st(boxMM(-0.25, gy - 0.29, -1.08, 0.25, gy - 0.26, -0.56), [0.4, 0.4, 0.38]));
		eq.push(st(tube([[0.3, gy - 0.1, -0.7], [0.48, gy - 0.18, -0.75], [0.6, gy - 0.35, -0.78], [0.62, gy - 0.5, -0.76]], 0.018, 6, 14), steel));
		eq.push(dk(cyl(0.028, 0.028, 0.12, 10).translate(0.62, gy - 0.56, -0.76)));
		eq.push(st(tube([[-0.3, gy + 0.1, -0.7], [-0.4, gy + 0.05, -0.6], [-0.42, gy - 0.05, -0.45]], 0.012, 6, 10), steel));
		for (const s of [1, -1]) eq.push(st(tube([[s * 0.32, gy - 0.3, -1.1], [s * 0.32, gy - 0.88, -1.12], [s * 0.32, gy - 0.88, -1.92], [s * 0.32, gy - 0.3, -1.92]], 0.012, 6, 20), steel));
		for (let i = 0; i < 4; i++) eq.push(paint(boxMM(-0.305, gy - 0.86, -1.85 + i * 0.2, 0.305, gy - 0.84, -1.83 + i * 0.2), [0.24, 0.22, 0.16], 0.85, 0));
		// elevation arc with teeth and the gunner's elevation gearbox
		{
			const cx = -0.27, cy = gy, cz = 0.25, R0 = 0.5;
			const pts = []; for (let i = 0; i <= 16; i++) { const a = THREE.MathUtils.degToRad(200 + i * 6); pts.push([cx, cy + Math.sin(a) * R0, cz + Math.cos(a) * R0]); }
			eq.push(st(tube(pts, 0.022, 6, 32), [0.3, 0.3, 0.29]));
			for (let i = 0; i < 24; i++) { const a = THREE.MathUtils.degToRad(202 + i * 3.9); const t = boxMM(-0.012, -0.012, -0.03, 0.012, 0.012, 0.0); place(t, cx, cy + Math.sin(a) * (R0 + 0.025), cz + Math.cos(a) * (R0 + 0.025), -a + Math.PI / 2, 0, 0); eq.push(st(t, [0.35, 0.35, 0.34])); }
			eq.push(paint(boxMM(0.36, 2.1, -0.25, 0.56, 2.3, -0.05), olive, 0.55, 0.3));
			eq.push(st(tube([[0.45, 2.2, -0.05], [0.4, 2.25, 0.1], [0.05, 2.35, 0.2], [cx + 0.02, 2.3, 0.18]], 0.014, 6, 14), steel));
		}
		// gunner's sight: brow pad, eyepiece guard, reticle lamp box, range drum
		eq.push(paint(boxMM(0.47, 2.92, -0.5, 0.63, 2.97, -0.44), [0.15, 0.1, 0.06], 0.8, 0));
		eq.push(dk(cyl(0.055, 0.055, 0.04, 16, 'z').translate(0.55, 2.86, -0.48), rubber));
		eq.push(paint(boxMM(0.62, 2.78, -0.3, 0.72, 2.9, -0.15), fgrey, 0.5, 0.4));
		eq.push(st(cyl(0.06, 0.06, 0.05, 18, 'x').translate(0.66, 2.98, -0.1), [0.55, 0.52, 0.45]));
		// commander's cupola: vision block housings around the hatch, intercom, map case
		for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; eq.push(dk(boxMM(-0.05, -0.04, -0.015, 0.05, 0.04, 0.015).applyMatrix4(new THREE.Matrix4().makeRotationY(-a)).translate(0.45 + Math.cos(a) * 0.36, tRoof - 0.05, -1.85 + Math.sin(a) * 0.36), [0.12, 0.12, 0.12], 0.3)); }
		eq.push(paint(boxMM(ihw(2.75) - 0.07, 2.45, -1.5, ihw(2.75) - 0.01, 2.75, -1.1), [0.3, 0.2, 0.12], 0.8, 0));
		// hydraulic traverse unit: pump, reservoir, pipes to the ring, handwheel
		eq.push(paint(boxMM(-1.42, SH, 0.0, -1.0, SH + 0.4, 0.5), olive, 0.55, 0.3));
		eq.push(paint(cyl(0.09, 0.09, 0.3, 16).translate(-1.48, SH + 0.55, 0.1), [0.3, 0.32, 0.28], 0.5, 0.4));
		eq.push(st(cyl(0.03, 0.03, 0.03, 10).translate(-1.48, SH + 0.715, 0.1), [0.6, 0.5, 0.3]));
		for (const [dy, c] of [[0.2, [0.5, 0.36, 0.2]], [0.3, [0.12, 0.12, 0.12]]]) eq.push(st(tube([[-1.1, SH + dy, 0.0], [-1.1, SH + dy + 0.3, -0.3], [-1.25, DECK - 0.15, -0.6], [-1.35, DECK - 0.07, -0.9]], 0.014, 6, 20), c));
		const thw = new THREE.TorusGeometry(0.12, 0.014, 8, 24); place(thw, -0.98, 1.75, 0.2, 0, Math.PI / 2, 0); eq.push(st(thw, [0.1, 0.1, 0.1]));
		eq.push(dk(cyl(0.012, 0.012, 0.1, 8, 'x').translate(-0.92, 1.75, 0.27)));
		// ventilator duct from the roof fan to the rear wall
		eq.push(st(tube([[-0.35, tRoof - 0.12, -0.15], [-0.2, tRoof - 0.12, -0.7], [-0.2, tRoof - 0.12, -2.6], [-0.3, tRoof - 0.3, -2.95]], 0.06, 10, 24), fgrey));
		for (const z of [-1.0, -2.2]) eq.push(st(boxMM(-0.25, tRoof - 0.18, z - 0.01, -0.15, tRoof, z + 0.01), steel));
		// ammunition straps over the sponson racks and the bustle projectiles
		for (const s of [1, -1]) for (let i = 0; i < 3; i++) {
			const z = -2.45 + i * 0.75, xa = Math.min(s * 1.21, s * 1.59), xb = Math.max(s * 1.21, s * 1.59);
			eq.push(paint(boxMM(xa, SH + 0.255, z - 0.03, xb, SH + 0.265, z + 0.03), webbing, 0.85, 0));
			eq.push(st(boxMM(s > 0 ? xa - 0.01 : xb, SH + 0.2, z - 0.035, s > 0 ? xa : xb + 0.01, SH + 0.27, z + 0.035), steel));
		}
		for (let i = 0; i < 4; i++) eq.push(paint(boxMM(-1.42 + i * 0.8, 1.22, -3.3, -1.38 + i * 0.8, 1.66, -2.75), webbing, 0.85, 0));
		eq.push(st(boxMM(-1.45, 1.66, -3.4, 1.45, 1.69, -2.75), [0.3, 0.3, 0.28]));
		// 7.5 cm ready rack on the right turret wall
		{
			const wx = ihw(2.4) - 0.02;
			eq.push(iv(boxMM(wx - 0.22, 2.2, -2.75, wx, 2.24, -2.0)));
			for (const [dx, y] of [[0.06, 2.29], [0.16, 2.29], [0.08, 2.38], [0.17, 2.38]]) eq.push(paint(cyl(0.045, 0.045, 0.55, 12, 'z').translate(wx - dx, y, -2.375), [0.72, 0.56, 0.28], 0.3, 0.9));
			eq.push(paint(boxMM(wx - 0.22, 2.43, -2.4, wx - 0.03, 2.45, -2.35), webbing, 0.85, 0));
		}
		// MG belt bags, steel helmets, headsets, fire extinguisher, first aid box
		for (let i = 0; i < 3; i++) eq.push(paint(boxMM(-1.58, 1.3, -0.4 + i * 0.12, -1.48, 1.48, -0.3 + i * 0.12), canvas, 0.85, 0));
		for (const [x, y, z, s] of [[-1.5, 1.5, -1.25, -1], [1.5, 1.5, -0.35, 1]]) { const h = new THREE.SphereGeometry(0.12, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2); place(h, x, y, z, 0, 0, s * 1.2); eq.push(paint(h, [0.27, 0.29, 0.25], 0.6, 0.3)); }
		for (const [x, z, s] of [[1.57, -1.95, 1], [-1.57, -2.35, -1]]) {
			const band = new THREE.TorusGeometry(0.085, 0.008, 6, 16, Math.PI); place(band, x - s * 0.03, 1.7, z, 0, Math.PI / 2, 0); eq.push(dk(band, [0.15, 0.13, 0.1]));
			for (const dz of [-0.085, 0.085]) eq.push(dk(cyl(0.035, 0.035, 0.03, 12, 'x').translate(x - s * 0.03, 1.7, z + dz), rubber));
			eq.push(dk(tube([[x, 1.84, z - 0.12], [x - s * 0.03, 1.6, z], [x - s * 0.02, 1.45, z + 0.1], [x, 1.84, z + 0.2]], 0.005, 5, 16), rubber));
		}
		eq.push(paint(cyl(0.07, 0.07, 0.45, 16).translate(1.5, 1.35, 0.4), red, 0.45, 0.2));
		eq.push(st(boxMM(1.43, 1.5, 0.33, 1.58, 1.53, 0.47), steel));
		eq.push(paint(boxMM(-1.0, 1.75, -3.44, -0.72, 1.98, -3.34), [0.42, 0.4, 0.34], 0.7, 0.1));
		// pistol port plugs with chains on both turret walls
		for (const s of [1, -1]) {
			const y = 2.55, wx = s * (ihw(y) - 0.01);
			eq.push(st(cyl(0.07, 0.07, 0.03, 18, 'x').translate(wx - s * 0.015, y, -2.25), [0.35, 0.35, 0.33]));
			eq.push(st(cyl(0.02, 0.02, 0.06, 8, 'x').translate(wx - s * 0.05, y, -2.25), steel));
			eq.push(st(tube([[wx - s * 0.03, y - 0.05, -2.25], [wx - s * 0.02, y - 0.2, -2.18], [wx - s * 0.01, y - 0.15, -2.05]], 0.004, 4, 10), steel));
		}
		// grab handles beside the roof hatches
		for (const x of [-0.7, 0.45]) for (const dz of [-0.45, 0.45]) eq.push(st(tube([[x - 0.12, tRoof, -1.85 + dz], [x - 0.12, tRoof - 0.06, -1.85 + dz], [x + 0.12, tRoof - 0.06, -1.85 + dz], [x + 0.12, tRoof, -1.85 + dz]], 0.01, 6, 12), steel));
		// caged wall lamps
		for (const [x, y, z, s] of [[1.57, 1.75, -1.6, 1], [-1.57, 1.75, -1.9, -1], [-1.57, 1.75, 0.3, -1]]) {
			eq.push(st(cyl(0.05, 0.05, 0.05, 12, 'x').translate(x, y, z), fgrey));
			for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; eq.push(st(tube([[x - s * 0.03, y + Math.cos(a) * 0.045, z + Math.sin(a) * 0.045], [x - s * 0.09, y + Math.cos(a) * 0.04, z + Math.sin(a) * 0.04], [x - s * 0.11, y, z]], 0.003, 4, 6), steel)); }
		}
		// conduits along the hull walls with junction boxes
		for (const s of [1, -1]) {
			eq.push(st(tube([[s * 1.575, 1.95, -3.4], [s * 1.575, 1.95, 0.5]], 0.014, 6, 8), [0.12, 0.12, 0.12]));
			eq.push(st(tube([[s * 1.575, 1.9, -3.4], [s * 1.575, 1.9, 0.5]], 0.01, 6, 8), [0.5, 0.36, 0.2]));
			for (const z of [-2.9, -1.4, 0.1]) eq.push(paint(boxMM(Math.min(s * 1.6, s * 1.5), 1.86, z - 0.08, Math.max(s * 1.6, s * 1.5), 2.0, z + 0.08), fgrey, 0.5, 0.4));
		}
		fightEq.add(mergePainted(eq));
		{
			const lensM = new THREE.MeshStandardMaterial({ color: 0x333333, emissive: 0xffd9a0, emissiveIntensity: 2.2, roughness: 0.3 });
			const dome = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lensM); dome.position.set(0, tRoof - 0.05, -2.4); decals.add(dome);
			for (const [x, y, z] of [[1.49, 1.75, -1.6], [-1.49, 1.75, -1.9], [-1.49, 1.75, 0.3]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), lensM); b.position.set(x, y, z); decals.add(b); }
			const l2 = new THREE.PointLight(0xffd9a0, 0.6, 2.6, 2); l2.position.set(-1.35, 1.85, -0.8); lights.push(l2);
		}
		const l = new THREE.PointLight(0xffd9a0, 1.2, 4.5, 2); l.position.set(0, tRoof - 0.15, -2.2); lights.push(l);
	}

	return { group, lights, comps: { engBay, engine, frontShell, frontEq, fightShell, fightEq } };
}
