import { test, expect } from '@playwright/test';
test('loads, moves, and persists progress', async ({page})=>{ const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/threejs-rpg/');await expect(page.getByText('Erkunde die Lichtung')).toBeVisible();await page.waitForTimeout(2200);const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('waldlicht-save-v1')!));await page.keyboard.down('KeyW');await page.waitForTimeout(800);await page.keyboard.up('KeyW');await page.waitForTimeout(2200);const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('waldlicht-save-v1')!));expect(Math.hypot(after.x-before.x,after.z-before.z)).toBeGreaterThan(.2);await page.reload();await expect(page.getByText('Erkunde die Lichtung')).toBeVisible();expect(errors).toEqual([]);});
test('restores collected relics and resets after confirmation',async({page})=>{await page.addInitScript(()=>{ if (!sessionStorage.getItem('seeded')) {localStorage.setItem('waldlicht-save-v1',JSON.stringify({x:0,z:5,collected:[0,1]}));sessionStorage.setItem('seeded','1');} });await page.goto('/threejs-rpg/');await expect(page.locator('#count')).toHaveText('2 / 5');page.once('dialog',d=>d.accept());await page.locator('#reset').click();await expect(page.locator('#count')).toHaveText('0 / 5');});
test('mobile joystick moves, releases and collects a nearby relic', async ({ browser }) => {
 const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
 const page = await context.newPage();
 await page.addInitScript(() => { if (!sessionStorage.getItem('seeded')) {localStorage.setItem('waldlicht-save-v1', JSON.stringify({x:-5,z:-3,collected:[]}));sessionStorage.setItem('seeded','1');} });
 await page.goto('/threejs-rpg/');
 const joystick = page.getByRole('application', {name:'Bewegen: virtueller Joystick'});
 await expect(joystick).toBeVisible();
 await expect(page.getByRole('button', {name:'Interagieren'})).toBeVisible();
 await expect(page.locator('#hint')).toContainText('Sammeln');
 await page.getByRole('button', {name:'Interagieren'}).tap();
 await expect(page.locator('#count')).toHaveText('1 / 5');
 const box = (await joystick.boundingBox())!;
 const knob = page.locator('#joystick-knob');
 await page.mouse.move(box.x + box.width/2, box.y + box.height/2);
 await page.mouse.down();
 await page.mouse.move(box.x + box.width*.8, box.y + box.height*.2);
 await expect(knob).not.toHaveCSS('transform', 'none');
 await page.waitForTimeout(1000);
 await page.mouse.up();
 await expect(knob).toHaveCSS('transform', 'none');
 await page.waitForTimeout(2200);
 const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('waldlicht-save-v1')!));
 expect(Math.hypot(saved.x + 5, saved.z + 3)).toBeGreaterThan(.1);
 expect(saved.collected).toEqual([0]);
 await context.close();
});
test('touch controls fit in landscape', async ({ browser }) => {
 const context = await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
 const page = await context.newPage(); await page.goto('/threejs-rpg/');
 for (const locator of [page.locator('#joystick'), page.locator('#action')]) {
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
 const position = () => page.evaluate(() => JSON.parse(localStorage.getItem('waldlicht-save-v1')!));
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
