export class Input {
 private keys = new Set<string>(); private touch = {x:0,y:0}; private action = false; private gamepadAction = false;
 private scenePointer: {id:number; x:number; y:number; started:number} | null = null;
 private tap: {x:number; y:number} | null = null; private sceneStarted = false;
 constructor() {
  window.addEventListener('keydown', e => { if (['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault(); this.keys.add(e.code); if ((e.code === 'KeyE' || e.code === 'Space') && !e.repeat) this.action = true; });
  window.addEventListener('keyup', e => this.keys.delete(e.code)); window.addEventListener('blur', () => {this.keys.clear(); this.touch={x:0,y:0};});
  const joystick = document.querySelector<HTMLElement>('#joystick');
  const knob = document.querySelector<HTMLElement>('#joystick-knob');
  let pointer: number | null = null;
  const move = (e: PointerEvent) => {
   if (e.pointerId !== pointer || !joystick || !knob) return;
   const rect = joystick.getBoundingClientRect();
   const radius = rect.width * .32;
   let x = (e.clientX - rect.left - rect.width / 2) / radius;
   let y = (e.clientY - rect.top - rect.height / 2) / radius;
   const length = Math.hypot(x, y);
   if (length > 1) { x /= length; y /= length; }
   this.touch = length < .12 ? {x: 0, y: 0} : {x, y};
   knob.style.transform = `translate(${x * radius}px, ${y * radius}px)`;
  };
  const resetTouch = () => {
   pointer = null;
   this.touch = {x: 0, y: 0};
   if (knob) knob.style.transform = '';
   joystick?.classList.remove('active');
  };
  const clear = (e: PointerEvent) => { if (e.pointerId === pointer) resetTouch(); };
  window.addEventListener('blur', resetTouch);
  document.addEventListener('visibilitychange', () => { if (document.hidden) resetTouch(); });
  joystick?.addEventListener('pointerdown', e => {
   if (pointer !== null) return;
   e.preventDefault(); pointer = e.pointerId; joystick.setPointerCapture(e.pointerId);
   joystick.classList.add('active'); move(e);
  });
  joystick?.addEventListener('pointermove', move);
  joystick?.addEventListener('pointerup', clear);
  joystick?.addEventListener('pointercancel', clear);
  joystick?.addEventListener('lostpointercapture', clear);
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
 read() { const gp = navigator.getGamepads?.()[0]; const gx=gp?.axes[0] || 0, gy=gp?.axes[1] || 0; const pressed=!!gp?.buttons[0]?.pressed; if (pressed && !this.gamepadAction) this.action=true; this.gamepadAction=pressed;
 const x=(+this.keys.has('KeyD') + +this.keys.has('ArrowRight') - +this.keys.has('KeyA') - +this.keys.has('ArrowLeft')) || this.touch.x || (Math.abs(gx)>.2?gx:0);
 const y=(+this.keys.has('KeyS') + +this.keys.has('ArrowDown') - +this.keys.has('KeyW') - +this.keys.has('ArrowUp')) || this.touch.y || (Math.abs(gy)>.2?gy:0);
 const action=this.action; this.action=false; const tap=this.tap; this.tap=null; const hold=this.scenePointer && performance.now()-this.scenePointer.started>=220 ? {x:this.scenePointer.x,y:this.scenePointer.y} : null; const sceneStarted=this.sceneStarted; this.sceneStarted=false; return {x,y,action,tap,hold,sceneStarted}; }
}
