// Photo textures (CC0, Poly Haven: polyhaven.com): spruce twig atlas, pine bark, lawn, asphalt,
// worn concrete and a sky panorama. Loaded once at start; every user falls back to the procedural
// textures when a file is missing, so the game still runs from a bare checkout.
import * as THREE from 'three';

const FILES = {
	twig: ['assets/fir_twig.webp', true], bark: ['assets/pine_bark_col.jpg', true], barkN: ['assets/pine_bark_nrm.jpg', false],
	grass: ['assets/grass_col.jpg', true], grassN: ['assets/grass_nrm.jpg', false],
	asphalt: ['assets/asphalt_col.jpg', true], asphaltN: ['assets/asphalt_nrm.jpg', false],
	concrete: ['assets/concrete_worn_col.jpg', true], concreteN: ['assets/concrete_worn_nrm.jpg', false],
	sky: ['assets/sky.jpg', true],
};

export async function loadAssets(aniso = 8) {
	const L = new THREE.TextureLoader(); const A = {};
	await Promise.all(Object.entries(FILES).map(([k, [url, srgb]]) => new Promise((res) => {
		L.load(url, (t) => {
			if (srgb) t.colorSpace = THREE.SRGBColorSpace;
			t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; A[k] = t; res();
		}, undefined, () => { A[k] = null; res(); });
	})));
	// a copy with its own repeat
	A.rep = (k, x, y) => { const t = A[k]; if (!t) return null; const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; };
	return A;
}
