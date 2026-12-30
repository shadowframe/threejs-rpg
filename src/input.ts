export class Input {
 private keys = new Set<string>(); private touch = {x:0,y:0}; private action = false; private gamepadAction = false;
 constructor() {
  window.addEventListener('keydown', e => { if (['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault(); this.keys.add(e.code); if ((e.code === 'KeyE' || e.code === 'Space') && !e.repeat) this.action = true; });
  window.addEventListener('keyup', e => this.keys.delete(e.code)); window.addEventListener('blur', () => {this.keys.clear(); this.touch={x:0,y:0};});
  document.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach(button => { const clear = () => {this.touch={x:0,y:0};}; button.addEventListener('pointerdown', e => {e.preventDefault(); button.setPointerCapture(e.pointerId); const d=button.dataset.dir; this.touch={x:d==='left'?-1:d==='right'?1:0,y:d==='up'?-1:d==='down'?1:0};}); button.addEventListener('pointerup', clear); button.addEventListener('pointercancel', clear); button.addEventListener('lostpointercapture', clear); });
  document.querySelector('#action')?.addEventListener('click', () => this.action=true);
 }
 read() { const gp = navigator.getGamepads?.()[0]; const gx=gp?.axes[0] || 0, gy=gp?.axes[1] || 0; const pressed=!!gp?.buttons[0]?.pressed; if (pressed && !this.gamepadAction) this.action=true; this.gamepadAction=pressed;
 const x=(+this.keys.has('KeyD') + +this.keys.has('ArrowRight') - +this.keys.has('KeyA') - +this.keys.has('ArrowLeft')) || this.touch.x || (Math.abs(gx)>.2?gx:0);
 const y=(+this.keys.has('KeyS') + +this.keys.has('ArrowDown') - +this.keys.has('KeyW') - +this.keys.has('ArrowUp')) || this.touch.y || (Math.abs(gy)>.2?gy:0);
 const action=this.action; this.action=false; return {x,y,action}; }
}
