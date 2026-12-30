export type CanState = 'available' | 'carried';
export interface Save { x: number; z: number; collected: number[]; fireLit: boolean; canState: CanState }
export type Level = 'forest' | 'yard';
const key = (level: Level) => level === 'forest' ? 'waldlicht-save-v2' : 'waldlicht-yard-v1';
export function selectedLevel(): Level { try { return localStorage.getItem('waldlicht-level') === 'yard' ? 'yard' : 'forest'; } catch { return 'forest'; } }
export function selectLevel(level: Level) { try { localStorage.setItem('waldlicht-level', level); } catch { /* storage unavailable */ } }
export function load(level: Level = 'forest'): Save {
 try {
  const s = JSON.parse(localStorage.getItem(key(level)) || 'null');
  if (s && Number.isFinite(s.x) && Number.isFinite(s.z) && Math.abs(s.x) < 14 && Math.abs(s.z) < 14 && Array.isArray(s.collected)) {
   const collected = [...new Set<number>(s.collected.filter((n: unknown) => Number.isInteger(n) && Number(n) >= 0 && Number(n) < 5))];
   // Previously used cans remain in Amelie's inventory and can be used again.
   const canState: CanState = s.canState === 'carried' || s.canState === 'used' ? 'carried' : 'available';
   return {x:s.x,z:s.z,collected,fireLit:s.fireLit === true && collected.length === 5,canState};
  }
 } catch { /* start a fresh game */ }
 return {x:0,z:5,collected:[],fireLit:false,canState:'available'};
}
export function save(s: Save, level: Level = 'forest'): boolean { try { localStorage.setItem(key(level), JSON.stringify(s)); return true; } catch { return false; } }
export function reset(level: Level = 'forest') { try { localStorage.removeItem(key(level)); } catch { /* storage unavailable */ } }
