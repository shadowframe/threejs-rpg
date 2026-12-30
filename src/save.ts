export interface Save { x: number; z: number; collected: number[]; fireLit: boolean }
const key = 'waldlicht-save-v2';
export function load(): Save {
 try {
  const s = JSON.parse(localStorage.getItem(key) || 'null');
  if (s && Number.isFinite(s.x) && Number.isFinite(s.z) && Math.abs(s.x) < 14 && Math.abs(s.z) < 14 && Array.isArray(s.collected)) {
   const collected = [...new Set<number>(s.collected.filter((n: unknown) => Number.isInteger(n) && Number(n) >= 0 && Number(n) < 5))];
   return {x:s.x,z:s.z,collected,fireLit:s.fireLit === true && collected.length === 5};
  }
 } catch { /* start a fresh game */ }
 return {x:0,z:5,collected:[],fireLit:false};
}
export function save(s: Save): boolean { try { localStorage.setItem(key, JSON.stringify(s)); return true; } catch { return false; } }
export function reset() { try { localStorage.removeItem(key); } catch { /* storage unavailable */ } }
