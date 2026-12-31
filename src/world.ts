import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Character } from './character';
import { barrelPosition, createYard } from './yard';
export const WALK_SPEED = 3.2;
export const RUN_SPEED = 5.5;
export const woodPositions: [number,number][] = [[-5,-3],[5,-5],[-7,4],[7,4],[0,-8]];
export const firePosition = {x:0, z:-6.8};
const mat=(color:number)=>new THREE.MeshStandardMaterial({color,roughness:1});
export class World {
 scene=new THREE.Scene(); camera=new THREE.OrthographicCamera(-10,10,10,-10,.1,100); renderer: THREE.WebGLRenderer; physics: RAPIER.World; player: THREE.Group; body: RAPIER.RigidBody; wood: THREE.Group[]=[]; character: Character; fire: THREE.Group; fireLight: THREE.PointLight; can?: THREE.Group; marker?: THREE.Mesh; burst?: THREE.Group; sparks?: THREE.Group; spray?: THREE.Group; private sprayStart=-Infinity; private sprayActive=false; private nozzlePosition=new THREE.Vector3(); private readonly sprayTarget=new THREE.Vector3(barrelPosition.x,1.35,barrelPosition.z); private readonly reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
 constructor(canvas: HTMLCanvasElement, x:number,z:number, character: Character, level: 'forest'|'yard' = 'forest') {
 this.character = character;
 this.scene.background=new THREE.Color(0x263e40); this.scene.fog=new THREE.Fog(0x263e40,23,48);
 this.renderer=new THREE.WebGLRenderer({canvas,antialias:true}); this.renderer.setPixelRatio(Math.min(devicePixelRatio,2)); this.renderer.shadowMap.enabled=true; this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 this.scene.add(new THREE.HemisphereLight(0x90a9ac,0x293f3c,1.05)); const sun=new THREE.DirectionalLight(0xb8c9d4,0.9); sun.position.set(-8,18,8); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18}); this.scene.add(sun);
 this.physics=new RAPIER.World({x:0,y:-9.81,z:0});
 const floor=new THREE.Mesh(new THREE.BoxGeometry(28,1,28),mat(0x496b58)); floor.position.y=-.55; floor.receiveShadow=true; this.scene.add(floor); this.physics.createCollider(RAPIER.ColliderDesc.cuboid(14,.5,14).setTranslation(0,-.55,0));
 if(level === 'forest') {
 // A pale winding path grounds the scene.
 for(let i=0;i<9;i++){ const p=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.15,.025,7),mat(i%2?0x8c8873:0x9b9479)); p.position.set(Math.sin(i*.65)*.7,.01,8-i*1.65); p.rotation.y=i; p.receiveShadow=true; this.scene.add(p); }
 const tree=(x:number,z:number,s:number)=>{const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18*s,.25*s,1.35*s,6),mat(0x795b43)); trunk.position.set(x,.67*s,z); trunk.castShadow=true; this.scene.add(trunk); for(let j=0;j<2;j++){const crown=new THREE.Mesh(new THREE.ConeGeometry((1.05-j*.18)*s,1.8*s,7),mat(j?0x477f60:0x568b67)); crown.position.set(x,(1.6+j*.65)*s,z); crown.castShadow=true; this.scene.add(crown);} this.physics.createCollider(RAPIER.ColliderDesc.cylinder(.7*s,.3*s).setTranslation(x,.7*s,z));};
 [[-10,-9,1.2],[-8,-7,1],[-4,-10,1.1],[4,-10,1.2],[9,-8,1],[11,-4,1.1],[-11,-3,1.2],[-10,1,1],[10,0,1.2],[-10,7,1.1],[10,8,1],[-5,9,1.2],[5,10,1.1],[-3,1,.8],[4,2,.8]].forEach(a=>tree(a[0],a[1],a[2]));
 for(let i=0;i<35;i++){let x=Math.sin(i*37)*12,z=Math.cos(i*71)*12;if(Math.abs(x)<2)continue;const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.12+(i%3)*.06,0),mat(i%2?0xb7c4a4:0x738e74));rock.position.set(x,.12,z);this.scene.add(rock);}
 }
 this.player=character.object; this.scene.add(this.player);
 this.body=this.physics.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x,.65,z).lockRotations().setLinearDamping(8)); this.physics.createCollider(RAPIER.ColliderDesc.capsule(.3,.3).setFriction(0),this.body);
 if(level === 'forest') {
 woodPositions.forEach(([x,z],i)=>{const group=new THREE.Group(); const log=new THREE.Mesh(new THREE.CylinderGeometry(.17,.18,1.0,7),mat(0x865637)); log.rotation.z=Math.PI/2;log.rotation.y=i*.7;log.position.y=.2;log.castShadow=true;group.add(log); for(const end of [-.51,.51]) {const cut=new THREE.Mesh(new THREE.CylinderGeometry(.155,.155,.018,7),mat(0xc69b69));cut.rotation.z=Math.PI/2;cut.position.set(end*Math.cos(i*.7),.2,-end*Math.sin(i*.7));group.add(cut);} group.position.set(x,0,z);this.scene.add(group);this.wood.push(group);});
 const hearth=new THREE.Group(); hearth.position.set(firePosition.x,0,firePosition.z); this.scene.add(hearth);
 for(let i=0;i<9;i++){const stone=new THREE.Mesh(new THREE.DodecahedronGeometry(.27,0),mat(i%2?0x8c9283:0x6d796f)); const angle=i*Math.PI*2/9;stone.position.set(Math.cos(angle)*.85,.17,Math.sin(angle)*.85);stone.scale.y=.7;stone.castShadow=true;hearth.add(stone);}
 for(let i=0;i<3;i++){const log=new THREE.Mesh(new THREE.CylinderGeometry(.15,.16,1.2,6),mat(0x67452e));log.rotation.z=Math.PI/2;log.rotation.y=i*Math.PI/3;log.position.y=.17+i*.05;hearth.add(log);}
 this.fire=new THREE.Group(); this.fire.visible=false; hearth.add(this.fire);
 for(let i=0;i<3;i++){const flame=new THREE.Mesh(new THREE.ConeGeometry(.26-i*.045,.8-i*.13,5),new THREE.MeshStandardMaterial({color:[0xe76f30,0xffac38,0xffdf83][i],emissive:[0xbe3c0d,0xda710b,0xffa01f][i],emissiveIntensity:1.2}));flame.position.set((i-1)*.18,.52+i*.08,(i%2)*.08);this.fire.add(flame);}
 this.fireLight=new THREE.PointLight(0xff9a3e,0,9,2);this.fireLight.position.set(0,1.4,0);hearth.add(this.fireLight);

 } else { const yard=createYard(this.scene,this.physics);this.fire=yard.fire;this.fireLight=yard.light;this.can=yard.can;this.marker=yard.marker;this.burst=yard.burst;this.sparks=yard.sparks;this.spray=yard.spray; }

 this.resize(); window.addEventListener('resize',()=>this.resize());
 }
 setCanVisible(visible:boolean){if(this.can)this.can.visible=visible;}
 isSpraying(){return this.sprayActive;}
 startSpray(time:number){
  if(this.sprayActive || !this.spray || !this.burst) return false;
  const p=this.body.translation();
  this.player.rotation.y=Math.atan2(barrelPosition.x-p.x,barrelPosition.z-p.z);
  this.sprayActive=true;this.sprayStart=time;this.character.startSpray();
  return true;
 }
 setFire(lit:boolean){this.fire.visible=lit;this.fireLight.intensity=lit?45:0;}
 screenToWorld(x:number,y:number) { const ray=new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x / window.innerWidth * 2 - 1, -(y / window.innerHeight) * 2 + 1),this.camera); const point=new THREE.Vector3(); return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),point); }
 resize(){ const w=window.innerWidth,h=window.innerHeight, aspect=w/h, size=aspect<.8?12:9; this.camera.left=-size*aspect;this.camera.right=size*aspect;this.camera.top=size;this.camera.bottom=-size;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h); }
 update(dx:number,dy:number,dt:number,time:number,running=false){const length=Math.hypot(dx,dy); if(length>1){dx/=length;dy/=length;} // screen axes projected into the isometric world
 if(this.sprayActive){dx=0;dy=0;} const speed=running?RUN_SPEED:WALK_SPEED; const vx=(dx+dy)*speed/Math.SQRT2,vz=(dy-dx)*speed/Math.SQRT2;const v=this.body.linvel();this.body.setLinvel({x:vx,y:v.y,z:vz},true);this.physics.timestep=Math.min(dt,1/30);this.physics.step();const p=this.body.translation(); if(Math.abs(p.x)>13||Math.abs(p.z)>13||p.y < -5){this.body.setTranslation({x:Math.max(-12.5,Math.min(12.5,p.x)),y:.7,z:Math.max(-12.5,Math.min(12.5,p.z))},true);} this.player.position.set(p.x,p.y-.6,p.z); if(!this.sprayActive && length>.1)this.player.rotation.y=Math.atan2(vx,vz); this.character.update(Math.hypot(this.body.linvel().x,this.body.linvel().z)>.1,dt,running && !this.sprayActive); this.camera.position.set(p.x+12,14,p.z+12);this.camera.lookAt(p.x,0,p.z);if(this.fire.visible){this.fire.children.forEach((f,i)=>{f.scale.y=this.reducedMotion.matches?1:1+.14*Math.sin(time*9+i*2);f.rotation.z=this.reducedMotion.matches?0:.12*Math.sin(time*5+i);});this.fireLight.intensity=this.reducedMotion.matches?40:40+5*Math.sin(time*11)+3*Math.sin(time*17);}if(this.marker){this.marker.position.y=this.reducedMotion.matches?1.03:1.03+Math.sin(time*3)*.08;this.marker.rotation.y=this.reducedMotion.matches?0:time*2;} if(this.spray && this.burst){
  const elapsed=time-this.sprayStart;
  if(this.sprayActive && elapsed>=3){this.sprayActive=false;this.character.stopSpray();}
  const spraying=this.sprayActive && elapsed>=.32 && elapsed<2.5;
  this.spray.visible=spraying;
  this.burst.visible=this.sprayActive && elapsed>=.5 && elapsed<2.8;
  if(spraying){
   this.character.getNozzlePosition(this.nozzlePosition);
   this.spray.children.forEach((child,i)=>{
    const t=((elapsed-.32)*.95+i/this.spray!.children.length)%1;
    child.position.lerpVectors(this.nozzlePosition,this.sprayTarget,t);
    child.position.x+=Math.sin(i*12.7+elapsed*5)*t*.11;
    child.position.y+=Math.sin(i*8.3+elapsed*6)*t*.09;
    child.position.z+=Math.cos(i*9.1+elapsed*5)*t*.11;
    child.scale.setScalar(.025+.12*t);
    (child as THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>).material.opacity=(1-t)*.75;
   });
  }
  if(this.burst.visible){
   const fade=Math.min(1,(elapsed-.5)*5,(2.8-elapsed)*3);
   const flicker=this.reducedMotion.matches?1:1+.1*Math.sin(time*17)+.05*Math.sin(time*29);
   this.burst.scale.set(.9+fade*.45, .35+fade*1.35*flicker, .9+fade*.45);
   this.fireLight.intensity=this.reducedMotion.matches?50:55+80*fade*flicker;
   if(this.sparks)this.sparks.visible=!this.reducedMotion.matches;
   this.sparks?.children.forEach((spark,i)=>{
    const t=(elapsed*.8+i/12)%1, angle=i*2.4;
    spark.position.set(Math.cos(angle)*(.15+t*.6),1.2+t*2.4,Math.sin(angle)*(.15+t*.6));
    spark.scale.setScalar(Math.max(.05,1-t));
   });
  }
 }this.renderer.render(this.scene,this.camera);return p;}
}
