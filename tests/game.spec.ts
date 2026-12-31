import { test, expect } from '@playwright/test';
test('loads, moves, and persists progress', async ({page}) => {
 test.setTimeout(60000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/threejs-rpg/');
 await expect(page.getByText('Erkunde die Lichtung')).toBeVisible();
 await page.waitForFunction(()=>localStorage.getItem('waldlicht-save-v2')!==null);
 const position=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('waldlicht-save-v2')!));
 const before=await position();
 await page.keyboard.down('KeyW');await page.waitForTimeout(1500);await page.keyboard.up('KeyW');
 await expect.poll(async()=>{const p=await position();return Math.hypot(p.x-before.x,p.z-before.z);},{timeout:10000}).toBeGreaterThan(.1);
 await page.reload();await expect(page.getByText('Erkunde die Lichtung')).toBeVisible();expect(errors).toEqual([]);
});
test('restores collected wood and resets after confirmation',async({page})=>{await page.addInitScript(()=>{ if (!sessionStorage.getItem('seeded')) {localStorage.setItem('waldlicht-save-v2',JSON.stringify({x:0,z:5,collected:[0,1]}));sessionStorage.setItem('seeded','1');} });await page.goto('/threejs-rpg/');await expect(page.locator('#count')).toHaveText('2 / 5');await page.locator('#reset').click();await expect(page.getByRole('dialog',{name:'Nochmal von vorn?'})).toBeVisible();await page.getByRole('button',{name:'Neu beginnen'}).click();await expect(page.locator('#count')).toHaveText('0 / 5');});
test('mobile action button collects nearby wood', async ({ browser }) => {
 const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
 const page = await context.newPage();
 await page.addInitScript(() => { if (!sessionStorage.getItem('seeded')) {localStorage.setItem('waldlicht-save-v2', JSON.stringify({x:-5,z:-3,collected:[]}));sessionStorage.setItem('seeded','1');} });
 await page.goto('/threejs-rpg/');
 await expect(page.locator('#joystick')).toHaveCount(0);
 await expect(page.getByRole('button', {name:'Interagieren'})).toBeVisible();
 await expect(page.locator('#hint')).toContainText('Sammeln');
 await page.getByRole('button', {name:'Interagieren'}).tap();
 await expect(page.locator('#count')).toHaveText('1 / 5');
 await context.close();
});
test('touch controls fit in landscape', async ({ browser }) => {
 const context = await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
 const page = await context.newPage(); await page.goto('/threejs-rpg/');
 for (const locator of [page.locator('#action')]) {
  await expect(locator).toBeVisible(); const box=(await locator.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0); expect(box.y + box.height).toBeLessThanOrEqual(390);
 }
 await context.close();
});

test('tap walks to a point and holding steers until release', async ({ browser }) => {
 const context = await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const page=await context.newPage(); await page.goto('/threejs-rpg/');
 await expect(page.locator('#hint')).toContainText('Erkunde');
 await page.waitForTimeout(2200);
 const position = () => page.evaluate(() => JSON.parse(localStorage.getItem('waldlicht-save-v2')!));
 const start=await position();
 await page.touchscreen.tap(310, 390);
 await page.waitForTimeout(3000); const afterTap=await position();
 expect(Math.hypot(afterTap.x-start.x,afterTap.z-start.z)).toBeGreaterThan(.1);
 const cdp=await context.newCDPSession(page);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:310,y:420,id:1}]});
 await page.waitForTimeout(2600); const during=await position();
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await page.waitForTimeout(2600); const stopped=await position();
 await page.waitForTimeout(2200); const still=await position();
 expect(Math.hypot(during.x-afterTap.x,during.z-afterTap.z)).toBeGreaterThan(.1);
 expect(Math.hypot(still.x-stopped.x,still.z-stopped.z)).toBeLessThan(.2);
 await context.close();
});

test('quest card can be collapsed and reopened on a phone', async ({ browser }) => {
 const context = await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const page = await context.newPage(); await page.goto('/threejs-rpg/');
 const card = page.locator('details.intro');
 const toggle = page.getByText('Auftrag', {exact:false}).first();
 const title = page.getByRole('heading', {name:'Ein bisschen Magie wartet.'});
 await expect(title).toBeHidden();
 const closedHeight = (await card.boundingBox())!.height;
 expect(closedHeight).toBeLessThanOrEqual(60);
 await expect(page.locator('#current-level')).toHaveText('Waldlichtung');
 await toggle.tap();
 await expect(title).toBeVisible();
 const openHeight = (await card.boundingBox())!.height;
 expect(closedHeight).toBeLessThan(openHeight / 2);
 await toggle.tap();
 await expect(title).toBeHidden();
 await toggle.tap();
 await expect(title).toBeVisible();
 await expect(page.locator('#count')).toHaveText('0 / 5');
 await context.close();
});
test('quest card can be toggled with the keyboard', async ({page}) => {
 await page.goto('/threejs-rpg/');
 const summary = page.locator('.intro summary');
 await summary.focus();
 await page.keyboard.press('Space');
 await expect(page.locator('.intro')).not.toHaveAttribute('open', '');
 await page.keyboard.press('Enter');
 await expect(page.locator('.intro')).toHaveAttribute('open', '');
});
test('Amelie loads with working idle and walk animations', async ({page}) => {
 await page.goto('/threejs-rpg/');
 const result = await page.evaluate(async () => {
  const { Character } = await import('/threejs-rpg/src/character.ts');
  const character = await Character.load();
  const leg = character.object.getObjectByName('leg-left');
  if (!leg) throw new Error('Das Bein im Charaktermodell fehlt');
  character.update(false, .1);
  const idle = leg.quaternion.toArray();
  character.update(true, .2);
  character.update(true, .2);
  const walking = leg.quaternion.toArray();
  character.update(false, .2);
  character.update(false, .3);
  const resting = leg.quaternion.toArray();
  return {name: character.object.children[0].name, idle, walking, resting};
 });
 expect(result.name).toBe('Amelie');
 expect(result.walking.some((value, i) => Math.abs(value-result.idle[i]) > .01)).toBe(true);
 expect(result.resting.every((value, i) => Math.abs(value-result.idle[i]) < .02)).toBe(true);
});

test('fire needs all wood and remains lit after reload', async ({ browser }) => {
 const context = await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const page = await context.newPage();
 await page.addInitScript(() => { if (!sessionStorage.getItem('seeded-fire')) {localStorage.setItem('waldlicht-save-v2', JSON.stringify({x:1,z:-6,collected:[],fireLit:false}));sessionStorage.setItem('seeded-fire','1');} });
 await page.goto('/threejs-rpg/');
 await expect(page.locator('#hint')).toContainText('Erkunde');
 await page.getByRole('button',{name:'Interagieren'}).tap();
 await expect(page.locator('#hint')).toContainText('5 Holzstücke fehlen');
 expect(await page.evaluate(() => JSON.parse(localStorage.getItem('waldlicht-save-v2')!).fireLit)).toBe(false);
 await page.evaluate(() => {localStorage.setItem('waldlicht-save-v2', JSON.stringify({x:0,z:-6.8,collected:[0,1,2,3,4],fireLit:false}));location.reload();});
 await page.waitForLoadState();
 await expect(page.locator('#count')).toHaveText('5 / 5');
 await expect(page.locator('#hint')).toContainText('Feuer anzünden');
 await expect(page.locator('#action-label')).toHaveText('ANZÜNDEN');
 await page.getByRole('button',{name:'Interagieren'}).tap();
 await expect(page.locator('#hint')).toContainText('Das Feuer brennt');
 await expect(page.locator('.quest small')).toHaveText('Das Feuer brennt!');
 expect(await page.evaluate(() => JSON.parse(localStorage.getItem('waldlicht-save-v2')!).fireLit)).toBe(true);
 await page.reload();
 await expect(page.locator('.quest small')).toHaveText('Das Feuer brennt!');
 await context.close();
});
test('old light shard save is preserved without counting as wood', async ({page}) => {
 await page.addInitScript(() => localStorage.setItem('waldlicht-save-v1', JSON.stringify({x:0,z:5,collected:[0,1,2,3,4]})));
 await page.goto('/threejs-rpg/');
 await expect(page.locator('#count')).toHaveText('0 / 5');
 expect(await page.evaluate(() => localStorage.getItem('waldlicht-save-v1'))).not.toBeNull();
});
test('level selection switches worlds and preserves the forest quest', async ({browser}) => {
 test.setTimeout(60000);
 const context = await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const page = await context.newPage();
 const errors:string[]=[]; page.on('pageerror', e=>errors.push(e.message));
 await page.addInitScript(() => { if (!sessionStorage.getItem('seeded-level')) {localStorage.setItem('waldlicht-save-v2', JSON.stringify({x:-5,z:-3,collected:[0,1],fireLit:false}));sessionStorage.setItem('seeded-level','1');} });
 await page.goto('/threejs-rpg/');
 await expect(page.locator('#count')).toHaveText('2 / 5');
 await page.locator('.intro summary').tap();
 await page.getByRole('button',{name:'Haus & Garage'}).tap();
 await expect(page.locator('[data-level=yard]')).toHaveAttribute('aria-pressed','true');
 await expect(page.getByText('Finde die Dose bei der Garage')).toBeVisible();
 await page.locator('.intro summary').tap();
 await expect(page.getByText('Finde die Dose Bremsenreiniger', {exact:false})).toBeVisible();
 await page.reload();
 await expect(page.locator('[data-level=yard]')).toHaveAttribute('aria-pressed','true');
 await expect(page.getByText('Finde die Dose bei der Garage')).toBeVisible();
 await page.locator('.intro summary').tap();
 await page.getByRole('button',{name:'Waldlichtung'}).tap();
 await expect(page.locator('[data-level=forest]')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#count')).toHaveText('2 / 5');
 expect(errors).toEqual([]);
 await context.close();
});

test('the collected can can be used repeatedly and persists across reloads', async ({browser}) => {
 test.setTimeout(60000);
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const page=await context.newPage();
 await page.addInitScript(()=>{if(!sessionStorage.getItem('seeded-can')){localStorage.setItem('waldlicht-level','yard');localStorage.setItem('waldlicht-yard-v2',JSON.stringify({x:4.7,z:.4,collected:[],fireLit:false}));sessionStorage.setItem('seeded-can','1');}});
 await page.goto('/threejs-rpg/');
 await expect(page.locator('#hint')).toContainText('Dose aufheben');
 await page.getByRole('button',{name:'Interagieren'}).tap();
 await expect(page.locator('#hint')).toContainText('Dose eingesammelt');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('waldlicht-yard-v2')!).canState)).toBe('carried');
 await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('waldlicht-yard-v2')!);s.x=1.1;s.z=2.2;localStorage.setItem('waldlicht-yard-v2',JSON.stringify(s));location.reload();});
 await page.waitForLoadState();
 await expect(page.locator('#hint')).toContainText('Dose benutzen');
 await expect(page.locator('#action-label')).toHaveText('BENUTZEN');
 await page.getByRole('button',{name:'Interagieren'}).tap();
 await expect(page.locator('#hint')).toContainText('Flammen lodern auf');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('waldlicht-yard-v2')!).canState)).toBe('carried');
 await page.waitForTimeout(3300);
 await expect(page.locator('#hint')).toContainText('Dose benutzen');
 await page.getByRole('button',{name:'Interagieren'}).tap();
 await expect(page.locator('#hint')).toContainText('Flammen lodern auf');
 await page.reload();
 await expect(page.locator('#hint')).toContainText('Dose benutzen');
 await expect(page.locator('#action-label')).toHaveText('BENUTZEN');
 await context.close();
});

test('older yard save requires collecting the can again without losing position', async ({page}) => {
 await page.addInitScript(()=>{if(!sessionStorage.getItem('seeded-old-yard')){localStorage.setItem('waldlicht-level','yard');localStorage.setItem('waldlicht-yard-v1',JSON.stringify({x:1.1,z:2.2,collected:[],fireLit:false,canState:'carried'}));sessionStorage.setItem('seeded-old-yard','1');}});
 await page.goto('/threejs-rpg/');
 await expect(page.locator('#hint')).toContainText('Finde die Dose');
 await page.keyboard.press('KeyE');
 await expect(page.locator('#hint')).not.toContainText('Flammen lodern auf');
 const migrated=await page.evaluate(()=>JSON.parse(localStorage.getItem('waldlicht-yard-v2')!));
 expect(migrated.canState).toBe('available');
 expect(migrated.x).toBeCloseTo(1.1,1);expect(migrated.z).toBeCloseTo(2.2,1);
 expect(await page.evaluate(()=>localStorage.getItem('waldlicht-yard-v1'))).not.toBeNull();
 await page.reload();
 await expect(page.locator('#hint')).toContainText('Finde die Dose');
});
test('spray action animates Amelie, a visible stream and a temporary flare', async ({page}) => {
 await page.goto('/threejs-rpg/');
 await page.waitForFunction(()=>localStorage.getItem('waldlicht-save-v2') !== null);
 const result=await page.evaluate(async () => {
  const [{Character},{World}]=await Promise.all([
   import('/threejs-rpg/src/character.ts'), import('/threejs-rpg/src/world.ts')
  ]);
  const character=await Character.load();
  const canvas=document.createElement('canvas');
  const world=new World(canvas,1.1,2.2,character,'yard');
  world.update(0,0,.1,10);
  const arm=character.object.getObjectByName('arm-right')!;
  const initial=arm.quaternion.toArray();
  const can=character.object.getObjectByName('held-spray-can')!;
  const before=can.visible;
  const started=world.startSpray(10);
  world.update(1,1,.2,10.7);
  world.update(1,1,.2,10.9);
  const during={can:can.visible,arm:arm.quaternion.toArray(),stream:world.spray?.visible,flare:world.burst?.visible, busy:world.isSpraying(),again:world.startSpray(10.9)};
  world.update(0,0,.2,13.1);
  const after={can:can.visible,stream:world.spray?.visible,flare:world.burst?.visible,busy:world.isSpraying()};
  return {before,started,initial,during,after};
 });
 expect(result.before).toBe(false);expect(result.started).toBe(true);
 expect(result.during.can).toBe(true);expect(result.during.stream).toBe(true);expect(result.during.flare).toBe(true);expect(result.during.busy).toBe(true);expect(result.during.again).toBe(false);
 expect(result.during.arm.some((n,i)=>Math.abs(n-result.initial[i])>.02)).toBe(true);
 expect(result.after).toEqual({can:false,stream:false,flare:false,busy:false});
});

test('restart dialog cancels without changing progress and resets only the active level', async ({browser}) => {
 test.setTimeout(60000);
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const page=await context.newPage(); let browserDialog=false;
 page.on('dialog', d=>{browserDialog=true;d.dismiss();});
 await page.addInitScript(()=>{if(!sessionStorage.getItem('seeded-restart')){localStorage.setItem('waldlicht-level','yard');localStorage.setItem('waldlicht-yard-v2',JSON.stringify({x:1.1,z:2.2,collected:[],fireLit:false,canState:'carried'}));localStorage.setItem('waldlicht-save-v2',JSON.stringify({x:0,z:5,collected:[0,1],fireLit:false}));sessionStorage.setItem('seeded-restart','1');}});
 await page.goto('/threejs-rpg/'); await expect(page.locator('#hint')).toContainText('Dose benutzen');
 await page.locator('#reset').tap();
 const dialog=page.getByRole('dialog',{name:'Nochmal von vorn?'});
 await expect(dialog).toBeVisible();
 await expect(page.getByRole('button',{name:'Abbrechen'})).toBeFocused();
 await page.getByRole('button',{name:'Abbrechen'}).tap();
 await expect(dialog).toBeHidden();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('waldlicht-yard-v2')!).canState)).toBe('carried');
 await page.locator('#reset').tap(); await page.keyboard.press('Escape');
 await expect(dialog).toBeHidden();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('waldlicht-yard-v2')!).canState)).toBe('carried');
 await page.locator('#reset').tap(); await page.getByRole('button',{name:'Neu beginnen'}).tap();
 await expect(page.locator('#hint')).toContainText('Finde die Dose');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('waldlicht-save-v2')!).collected)).toEqual([0,1]);
 expect(browserDialog).toBe(false);
 await context.close();
});

test('mobile interface has readable controls and a compact default in portrait and landscape', async ({browser}) => {
 const context=await browser.newContext({viewport:{width:320,height:568},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 const page=await context.newPage(); await page.goto('/threejs-rpg/');
 const card=page.locator('.intro'), toggle=card.locator('summary'), hint=page.locator('#hint');
 await expect(card).not.toHaveAttribute('open','');
 expect((await toggle.boundingBox())!.height).toBeGreaterThanOrEqual(44);
 expect(parseFloat(await toggle.evaluate(el=>getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(14);
 expect(parseFloat(await hint.evaluate(el=>getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(14);
 await expect(hint).toHaveAttribute('aria-live','polite');
 await toggle.tap();
 const button=page.getByRole('button',{name:'Haus & Garage'});
 expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
 expect(parseFloat(await button.evaluate(el=>getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(14);
 await expect(page.getByText('Tippe auf die Welt', {exact:false})).toBeVisible();
 await page.setViewportSize({width:568,height:320});
 const action=await page.locator('#action').boundingBox();
 expect(action!.x+action!.width).toBeLessThanOrEqual(568);
 expect(action!.y+action!.height).toBeLessThanOrEqual(320);
 await context.close();
});
test('reduced motion keeps the fire steady and removes flare sparks', async ({page}) => {
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/threejs-rpg/');
 await page.waitForFunction(()=>localStorage.getItem('waldlicht-save-v2')!==null);
 const result=await page.evaluate(async () => {
  const [{Character},{World}]=await Promise.all([import('/threejs-rpg/src/character.ts'),import('/threejs-rpg/src/world.ts')]);
  const character=await Character.load();
  const world=new World(document.createElement('canvas'),1.1,2.2,character,'yard');
  world.update(0,0,.1,10); const first={scale:world.fire.children[0].scale.y,light:world.fireLight.intensity};
  world.update(0,0,.1,11); const second={scale:world.fire.children[0].scale.y,light:world.fireLight.intensity};
  world.startSpray(11);world.update(0,0,.1,11.8);
  return {first,second,sparks:world.sparks?.visible,flareLight:world.fireLight.intensity};
 });
 expect(result.first).toEqual(result.second);
 expect(result.sparks).toBe(false);expect(result.flareLight).toBe(50);
});
test('short touch remains a walking tap while a longer hold requests running', async ({page}) => {
 await page.goto('/threejs-rpg/');
 const result=await page.evaluate(async () => {
  const {Input}=await import('/threejs-rpg/src/input.ts');
  const input=new Input(); const canvas=document.querySelector<HTMLCanvasElement>('#game')!;
  const originalNow=Object.getOwnPropertyDescriptor(performance,'now');
  const originalCapture=Object.getOwnPropertyDescriptor(canvas,'setPointerCapture');
  let clock=1000;
  Object.defineProperty(performance,'now',{configurable:true,value:()=>clock});
  Object.defineProperty(canvas,'setPointerCapture',{configurable:true,value:()=>{}});
  const event=(type:string)=>canvas.dispatchEvent(new PointerEvent(type,{pointerType:'touch',pointerId:41,clientX:240,clientY:300,bubbles:true}));
  try {
   event('pointerdown');clock=1300;const shortHold=input.read();
   clock=1650;const longHold=input.read();event('pointerup');const released=input.read();
   clock=2000;event('pointerdown');clock=2100;event('pointerup');const tap=input.read();
   return {shortHold,longHold,released,tap};
  } finally {
   if(originalNow)Object.defineProperty(performance,'now',originalNow);else delete (performance as {now?:unknown}).now;
   if(originalCapture)Object.defineProperty(canvas,'setPointerCapture',originalCapture);else delete (canvas as {setPointerCapture?:unknown}).setPointerCapture;
  }
 });
 expect(result.shortHold.hold).toEqual({x:240,y:300});expect(result.shortHold.running).toBe(false);
 expect(result.longHold.hold).toEqual({x:240,y:300});expect(result.longHold.running).toBe(true);
 expect(result.released.hold).toBeNull();expect(result.released.running).toBe(false);expect(result.released.tap).toBeNull();
 expect(result.tap.tap).toEqual({x:240,y:300});expect(result.tap.running).toBe(false);
});
test('running increases speed, uses sprint animation and yields to the spray action', async ({page}) => {
 await page.goto('/threejs-rpg/');
 await page.waitForFunction(()=>localStorage.getItem('waldlicht-save-v2')!==null);
 const result=await page.evaluate(async () => {
  const [{Character},{World}]=await Promise.all([import('/threejs-rpg/src/character.ts'),import('/threejs-rpg/src/world.ts')]);
  const character=await Character.load();
  const world=new World(document.createElement('canvas'),0,5,character,'yard');
  world.update(1,0,1/30,1,false);
  const walk=world.body.linvel();const walkSpeed=Math.hypot(walk.x,walk.z);
  world.update(1,0,1/30,1.1,true);
  const run=world.body.linvel();const runSpeed=Math.hypot(run.x,run.z);
  const sprintActive=(character as any).run.isRunning();
  world.startSpray(1.2);world.update(1,0,1/30,1.4,true);
  const spraying=world.isSpraying();const locked=world.body.linvel();
  world.update(0,0,1/30,4.3,false);
  world.update(1,0,1/30,4.4,false);
  return {walkSpeed,runSpeed,sprintActive,spraying,lockedSpeed:Math.hypot(locked.x,locked.z),resumed:!world.isSpraying()&&(character as any).walk.isRunning()};
 });
 expect(result.walkSpeed).toBeGreaterThan(1);
 expect(result.runSpeed).toBeGreaterThan(result.walkSpeed*1.5);
 expect(result.sprintActive).toBe(true);expect(result.spraying).toBe(true);
 expect(result.lockedSpeed).toBeLessThan(.1);expect(result.resumed).toBe(true);
});
