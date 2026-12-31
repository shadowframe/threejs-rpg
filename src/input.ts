export class Input {
 private keys = new Set<string>(); private action = false; private gamepadAction = false;
 private scenePointer: {id:number; x:number; y:number; started:number} | null = null;
 private tap: {x:number; y:number} | null = null; private sceneStarted = false;
 constructor() {
  window.addEventListener('keydown', e => { if (e.target instanceof HTMLElement && (e.target.closest('input, textarea, select, [contenteditable=true]') || (e.target.closest('button, summary') && (e.code === 'Space' || e.code === 'Enter')))) return; if (['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault(); this.keys.add(e.code); if ((e.code === 'KeyE' || e.code === 'Space') && !e.repeat) this.action = true; });
  window.addEventListener('keyup', e => this.keys.delete(e.code)); window.addEventListener('blur', () => this.keys.clear());
  const canvas = document.querySelector<HTMLCanvasElement>('#game');
  canvas?.addEventListener('pointerdown', e => {
   if (e.pointerType !== 'touch' || this.scenePointer) return;
   e.preventDefault(); this.tap = null; this.sceneStarted = true;
   this.scenePointer = {id:e.pointerId,x:e.clientX,y:e.clientY,started:performance.now()};
   canvas.setPointerCapture(e.pointerId);
  });
  canvas?.addEventListener('pointermove', e => {
   if (this.scenePointer?.id === e.pointerId) { this.scenePointer.x=e.clientX; this.scenePointer.y=e.clientY; }
  });
  canvas?.addEventListener('pointerup', e => {
   if (this.scenePointer?.id !== e.pointerId) return;
   if (performance.now() - this.scenePointer.started < 220) this.tap = {x:e.clientX,y:e.clientY};
   this.scenePointer = null;
  });
  const cancelScene = (e: PointerEvent) => { if (this.scenePointer?.id === e.pointerId) this.scenePointer = null; };
  canvas?.addEventListener('pointercancel', cancelScene);
  canvas?.addEventListener('lostpointercapture', cancelScene);
  window.addEventListener('blur', () => {this.scenePointer=null; this.tap=null;});
  document.addEventListener('visibilitychange', () => { if (document.hidden) {this.scenePointer=null; this.tap=null;} });
  document.querySelector('#action')?.addEventListener('click', () => this.action=true);
 }
 clear() { this.keys.clear();this.action=false;this.scenePointer=null;this.tap=null;this.sceneStarted=false;this.gamepadAction=!!navigator.getGamepads?.()[0]?.buttons[0]?.pressed; }
 read() { const gp = navigator.getGamepads?.()[0]; const gx=gp?.axes[0] || 0, gy=gp?.axes[1] || 0; const pressed=!!gp?.buttons[0]?.pressed; if (pressed && !this.gamepadAction) this.action=true; this.gamepadAction=pressed;
 const x=(+this.keys.has('KeyD') + +this.keys.has('ArrowRight') - +this.keys.has('KeyA') - +this.keys.has('ArrowLeft')) || (Math.abs(gx)>.2?gx:0);
 const y=(+this.keys.has('KeyS') + +this.keys.has('ArrowDown') - +this.keys.has('KeyW') - +this.keys.has('ArrowUp')) || (Math.abs(gy)>.2?gy:0);
 const action=this.action; this.action=false; const tap=this.tap; this.tap=null; const heldFor=this.scenePointer ? performance.now()-this.scenePointer.started : 0; const hold=this.scenePointer && heldFor>=220 ? {x:this.scenePointer.x,y:this.scenePointer.y} : null; const running=hold !== null && heldFor>=600; const sceneStarted=this.sceneStarted; this.sceneStarted=false; return {x,y,action,tap,hold,running,sceneStarted}; }
}
