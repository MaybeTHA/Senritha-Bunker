// Restoration progress is kept in IndexedDB on this device (dirt layers are a few megabytes).
const DB = 'maus-restoration', STORE = 'save', KEY = 'slot1';

function open() {
	return new Promise((res, rej) => {
		const r = indexedDB.open(DB, 1);
		r.onupgradeneeded = () => r.result.createObjectStore(STORE);
		r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
	});
}
async function tx(mode, fn) {
	const db = await open();
	return new Promise((res, rej) => {
		const t = db.transaction(STORE, mode); const s = t.objectStore(STORE); const r = fn(s);
		t.oncomplete = () => { db.close(); res(r && r.result); }; t.onerror = () => { db.close(); rej(t.error); };
	});
}
export async function saveGame(data) { try { await tx('readwrite', (s) => s.put(data, KEY)); return true; } catch (e) { console.warn('save failed', e); return false; } }
export async function loadGame() { try { return await tx('readonly', (s) => s.get(KEY)); } catch { return null; } }
export async function clearGame() { try { await tx('readwrite', (s) => s.delete(KEY)); } catch { /* ignore */ } }
