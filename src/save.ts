export type CanState = 'available' | 'carried';
export interface Save { x: number; z: number; collected: number[]; fireLit: boolean; canState: CanState }
export type Level = 'forest' | 'yard';
const key = (level: Level) => level === 'forest' ? 'waldlicht-save-v2' : 'waldlicht-yard-v2';
const legacyYardKey = 'waldlicht-yard-v1';
export function selectedLevel(): Level { try { return localStorage.getItem('waldlicht-level') === 'yard' ? 'yard' : 'forest'; } catch { return 'forest'; } }
export function selectLevel(level: Level) { try { localStorage.setItem('waldlicht-level', level); } catch { /* storage unavailable */ } }
export function load(level: Level = 'forest'): Save {
 try {
  const current = localStorage.getItem(key(level));
  // Reset the can once for the new pickup requirement, while preserving the
  // previous yard position. The old save stays intact until a deliberate reset.
  const legacy = level === 'yard' && current === null ? localStorage.getItem(legacyYardKey) : null;
  const s = JSON.parse(current ?? legacy ?? 'null');
  if (s && Number.isFinite(s.x) && Number.isFinite(s.z) && Math.abs(s.x) < 14 && Math.abs(s.z) < 14 && Array.isArray(s.collected)) {
   const collected = [...new Set<number>(s.collected.filter((n: unknown) => Number.isInteger(n) && Number(n) >= 0 && Number(n) < 5))];
   const canState: CanState = !legacy && (s.canState === 'carried' || s.canState === 'used') ? 'carried' : 'available';
   const result: Save = {x:s.x,z:s.z,collected,fireLit:s.fireLit === true && collected.length === 5,canState};
   if (legacy) save(result, level);
   return result;
  }
 } catch { /* start a fresh game */ }
 return {x:0,z:5,collected:[],fireLit:false,canState:'available'};
}
export function save(s: Save, level: Level = 'forest'): boolean { try { localStorage.setItem(key(level), JSON.stringify(s)); return true; } catch { return false; } }
export function reset(level: Level = 'forest') { try { localStorage.removeItem(key(level)); if (level === 'yard') localStorage.removeItem(legacyYardKey); } catch { /* storage unavailable */ } }
