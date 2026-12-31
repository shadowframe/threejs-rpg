import RAPIER from '@dimforge/rapier3d-compat';
import { World, woodPositions, firePosition } from './world';
import { Input } from './input';
import { Character } from './character';
import { barrelPosition, canPosition } from './yard';
import { load, save, reset, selectedLevel, selectLevel } from './save';
import './style.css';
document.querySelector<HTMLDivElement>('#app')!.innerHTML=`<canvas id="game" aria-label="Isometrische Spielwelt mit Amelie"></canvas><header><div class="brand"><b>✳</b><div><strong>WALDLICHT</strong><small>EIN KLEINES ABENTEUER</small></div></div><div class="chapter">✦ &nbsp; KAPITEL 01 &nbsp; ─── &nbsp; DIE LICHTUNG</div><button id="reset">↺ &nbsp; Neustart</button></header><main><details class="intro" open><summary><span class="summary-label">✦ &nbsp; Auftrag</span><span id="current-level" class="summary-meta">Waldlichtung</span><span class="summary-arrow" aria-hidden="true">⌄</span></summary><div class="intro-content"><nav class="level-select" aria-label="Level auswählen"><div class="quest-label">LEVEL WÄHLEN</div><div class="level-buttons"><button type="button" data-level="forest">Waldlichtung</button><button type="button" data-level="yard">Haus &amp; Garage</button></div></nav><p class="touch-help">Tippe auf die Welt, um dorthin zu laufen. Halte den Finger länger gedrückt, um in diese Richtung zu rennen.</p><div class="forest-info"><div class="eyebrow">― &nbsp; WILLKOMMEN IM WALD</div><h1>Ein bisschen<br><em>Magie</em> wartet.</h1><p>Es ist dunkel im Wald. Sammle fünf Holzstücke und entzünde damit das Feuer am Ende des Weges.</p><hr><div class="quest-label">DEIN AUFTRAG <span>01 / 01</span></div><div class="quest"><div class="quest-icon">✧</div><div><strong>Ein Feuer in der Nacht</strong><small>Sammle fünf Holzstücke</small></div><b id="count">0 / 5</b></div><div class="progress"><div id="progress"></div></div></div><div class="yard-info" hidden><div class="eyebrow">― &nbsp; WILLKOMMEN ZU HAUSE</div><h1>Ein Platz<br>zum <em>Verweilen.</em></h1><p>Erkunde den Hof rund um Haus und Garage. Finde die Dose Bremsenreiniger und nutze sie an der brennenden Feuertonne.</p></div></div></details><div class="hint" id="hint" role="status" aria-live="polite" aria-atomic="true"><span>✦</span> Erkunde die Lichtung</div><aside class="controls"><div class="quest-label">SO SPIELST DU <span>↗</span></div><p><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> &nbsp; Bewegen</p><p><kbd>E</kbd> &nbsp; Interagieren</p><small>Auch mit Pfeiltasten oder Gamepad spielbar</small></aside><div class="location">✳ <div><small>DU BIST HIER</small><strong>Die Lichtung</strong></div></div><div class="mobile-controls" aria-label="Touch-Steuerung"><div class="action-wrap"><button id="action" aria-label="Interagieren" aria-describedby="action-label">✦</button><span id="action-label">SAMMELN</span></div></div></main><footer><span>✦ &nbsp; EIN KLEINES ABENTEUER FÜR ZWISCHENDURCH</span><span>MIT LIEBE ZUM ENTDECKEN</span></footer><dialog id="restart-dialog" aria-labelledby="restart-title" aria-describedby="restart-description"><div class="restart-emblem" aria-hidden="true">✳</div><div class="restart-eyebrow">EIN NEUER ANFANG</div><h2 id="restart-title">Nochmal von vorn?</h2><p id="restart-description">Dein Fortschritt in diesem Level wird zurückgesetzt. Möchtest du neu beginnen?</p><div class="restart-actions"><button type="button" id="restart-cancel">Abbrechen</button><button type="button" id="restart-confirm">Neu beginnen</button></div></dialog>`;
// Keep the game visible on touch devices; the quest and level chooser remain one tap away.
if (window.matchMedia('(max-width: 700px), (pointer: coarse)').matches) document.querySelector<HTMLDetailsElement>('.intro')!.open=false;
async function start(){ await RAPIER.init(); const character=await Character.load(); const level=selectedLevel(); const state=load(level); const world=new World(document.querySelector('#game')!,state.x,state.z,character,level); const input=new Input(); const count=document.querySelector<HTMLElement>('#count')!,progress=document.querySelector<HTMLElement>('#progress')!,hint=document.querySelector<HTMLElement>('#hint')!; let messageUntil=0;
 const setHint=(html:string)=>{if(hint.innerHTML!==html)hint.innerHTML=html;};
 function refresh(){
  if(level === 'yard') return;
  state.collected.forEach(i=>world.wood[i].visible=false);
  world.setFire(state.fireLit);
  count.textContent=`${state.collected.length} / 5`;progress.style.width=`${state.collected.length*20}%`;
  document.querySelector('.quest small')!.textContent=state.fireLit?'Das Feuer brennt!':state.collected.length===5?'Entzünde das Feuer am Wegende':'Sammle fünf Holzstücke';
 }
 const forestInfo=document.querySelector<HTMLElement>('.forest-info')!;
 const yardInfo=document.querySelector<HTMLElement>('.yard-info')!;
 forestInfo.hidden=level!=='forest';yardInfo.hidden=level!=='yard';
 document.querySelectorAll<HTMLButtonElement>('[data-level]').forEach(button=>{
  const destination=button.dataset.level === 'yard' ? 'yard' : 'forest';
  button.setAttribute('aria-pressed',String(level===destination));
  button.addEventListener('click',()=>{if(level!==destination){save(state,level);selectLevel(destination);location.reload();}});
 });
 if(level==='yard'){
  document.querySelector('.chapter')!.textContent='✦  KAPITEL 02  ───  HAUS & GARAGE';
  document.querySelector('.location strong')!.textContent='Haus & Garage';
  document.querySelector('#current-level')!.textContent='Haus & Garage';
  document.querySelector('#action-label')!.textContent='ERKUNDEN';
  world.setCanVisible(state.canState==='available');
 }
 refresh();
 const restartDialog=document.querySelector<HTMLDialogElement>('#restart-dialog')!;
 const restartButton=document.querySelector<HTMLButtonElement>('#reset')!;
 const restartCancel=document.querySelector<HTMLButtonElement>('#restart-cancel')!;
 restartButton.addEventListener('click',()=>{target=null;input.clear();restartDialog.showModal();restartCancel.focus();});
 restartCancel.addEventListener('click',()=>restartDialog.close());
 restartDialog.addEventListener('close',()=>{input.clear();restartButton.focus();});
 document.querySelector('#restart-confirm')!.addEventListener('click',()=>{reset(level);location.reload();});
 let target: {x:number;z:number} | null = null; let last=performance.now(),saveAt=0; function frame(now:number){const dt=Math.min((now-last)/1000,.05);last=now;if(restartDialog.open){requestAnimationFrame(frame);return;}const controls=input.read(); if(controls.sceneStarted)target=null; if(controls.tap){const point=world.screenToWorld(controls.tap.x,controls.tap.y);target=point?{x:point.x,z:point.z}:null;} if(controls.x || controls.y)target=null; if(world.isSpraying())target=null; let dx=controls.x,dy=controls.y; const holdPoint=controls.hold ? world.screenToWorld(controls.hold.x,controls.hold.y) : null; const destination=holdPoint || target; if(destination && !dx && !dy){const current=world.body.translation();const vx=destination.x-current.x,vz=destination.z-current.z, distance=Math.hypot(vx,vz);if(distance>.3){dx=(vx-vz)/Math.SQRT2/distance;dy=(vx+vz)/Math.SQRT2/distance;}else if(!holdPoint)target=null;} const running=Boolean(holdPoint && controls.running && !controls.x && !controls.y); const p=world.update(dx,dy,dt,now/1000,running);state.x=p.x;state.z=p.z; if(level==='yard'){
  const nearCan=state.canState==='available' && Math.hypot(p.x-canPosition.x,p.z-canPosition.z)<1.5;
  const nearBarrel=Math.hypot(p.x-barrelPosition.x,p.z-barrelPosition.z)<1.7;
  const canUse=state.canState==='carried' && nearBarrel;
  document.querySelector<HTMLElement>('#action-label')!.textContent=world.isSpraying()?'SPRÜHT':canUse?'BENUTZEN':nearCan?'AUFHEBEN':'ERKUNDEN';
  if(controls.action){
   if(nearCan){state.canState='carried';world.setCanVisible(false);save(state,level);messageUntil=now+2200;setHint('<span>✦</span> Dose eingesammelt! Zur Feuertonne.');}
   else if(canUse){if(world.startSpray(now/1000)){target=null;save(state,level);messageUntil=now+3200;setHint('<span>✦</span> Die Flammen lodern auf!');}}
   else if(state.canState==='carried'){messageUntil=now+1800;setHint('<span>✦</span> Gehe zur Feuertonne');}
  }
  if(now>messageUntil)setHint(nearCan?'<span>✦</span> E / A oder ✦: Dose aufheben':canUse?'<span>✦</span> E / A oder ✦: Dose benutzen':state.canState==='carried'?'<span>✦</span> Dose im Gepäck · Zur Feuertonne':'<span>✦</span> Finde die Dose bei der Garage');
  if(now-saveAt>2000){save(state,level);saveAt=now;}requestAnimationFrame(frame);return;
 } const nearby=woodPositions.findIndex(([x,z],i)=>!state.collected.includes(i)&&Math.hypot(p.x-x,p.z-z)<1.5);
 const nearFire=Math.hypot(p.x-firePosition.x,p.z-firePosition.z)<1.8;
 const allWood=state.collected.length===5;
 const actionLabel=document.querySelector<HTMLElement>('#action-label')!;
 actionLabel.textContent=state.fireLit?'FEUER BRENNT':nearFire && allWood?'ANZÜNDEN':'SAMMELN';
 if(controls.action){
  if(nearFire && allWood && !state.fireLit){state.fireLit=true;refresh();save(state,level);messageUntil=now+3000;setHint('<span>✦</span> Das Feuer brennt!');}
  else if(nearby>=0){state.collected.push(nearby);refresh();save(state,level);messageUntil=now+2200;setHint(state.collected.length===5?'<span>✦</span> Alles Holz gefunden! Zur Feuerstelle.':'<span>✦</span> Holzstück gefunden!');}
  else if(nearFire && !allWood){messageUntil=now+2200;setHint(`<span>✦</span> Noch ${5-state.collected.length} Holzstücke fehlen`);}  else if(!state.fireLit){messageUntil=now+1800;setHint('<span>✦</span> Hier ist nichts zum Sammeln');}
 }
 if(now>messageUntil){setHint(state.fireLit?'<span>✦</span> Das Feuer brennt!':nearFire && allWood?'<span>✦</span> E / A oder ✦: Feuer anzünden':nearby>=0?'<span>✦</span> E / A oder ✦ zum Sammeln':allWood?'<span>✦</span> Gehe zur Feuerstelle am Wegende':'<span>✦</span> Erkunde die Lichtung');}
 if(now-saveAt>2000){save(state,level);saveAt=now;}requestAnimationFrame(frame);}requestAnimationFrame(frame);
}
start().catch(error=>{console.error(error);document.querySelector('#hint')!.textContent='Das Spiel konnte nicht gestartet werden. Bitte lade die Seite neu.';});
