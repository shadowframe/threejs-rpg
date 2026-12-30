import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
export const relicPositions: [number,number][] = [[-5,-3],[5,-5],[-7,4],[7,4],[0,-8]];
const mat=(color:number)=>new THREE.MeshStandardMaterial({color,roughness:1});
export class World {
 scene=new THREE.Scene(); camera=new THREE.OrthographicCamera(-10,10,10,-10,.1,100); renderer: THREE.WebGLRenderer; physics: RAPIER.World; player: THREE.Group; body: RAPIER.RigidBody; relics: THREE.Group[]=[];
 constructor(canvas: HTMLCanvasElement, x:number,z:number) {
 this.scene.background=new THREE.Color(0xb9d7c8); this.scene.fog=new THREE.Fog(0xb9d7c8,23,48);
 this.renderer=new THREE.WebGLRenderer({canvas,antialias:true}); this.renderer.setPixelRatio(Math.min(devicePixelRatio,2)); this.renderer.shadowMap.enabled=true; this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 this.scene.add(new THREE.HemisphereLight(0xfff5dc,0x557868,2)); const sun=new THREE.DirectionalLight(0xffe6b6,2.4); sun.position.set(-8,18,8); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18}); this.scene.add(sun);
 this.physics=new RAPIER.World({x:0,y:-9.81,z:0});
 const floor=new THREE.Mesh(new THREE.BoxGeometry(28,1,28),mat(0x86a96f)); floor.position.y=-.55; floor.receiveShadow=true; this.scene.add(floor); this.physics.createCollider(RAPIER.ColliderDesc.cuboid(14,.5,14).setTranslation(0,-.55,0));
 // A pale winding path grounds the scene.
 for(let i=0;i<9;i++){ const p=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.15,.025,7),mat(i%2?0xc7bd94:0xd3c6a0)); p.position.set(Math.sin(i*.65)*.7,.01,8-i*1.65); p.rotation.y=i; p.receiveShadow=true; this.scene.add(p); }
 const tree=(x:number,z:number,s:number)=>{const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18*s,.25*s,1.35*s,6),mat(0x795b43)); trunk.position.set(x,.67*s,z); trunk.castShadow=true; this.scene.add(trunk); for(let j=0;j<2;j++){const crown=new THREE.Mesh(new THREE.ConeGeometry((1.05-j*.18)*s,1.8*s,7),mat(j?0x477f60:0x568b67)); crown.position.set(x,(1.6+j*.65)*s,z); crown.castShadow=true; this.scene.add(crown);} this.physics.createCollider(RAPIER.ColliderDesc.cylinder(.7*s,.3*s).setTranslation(x,.7*s,z));};
 [[-10,-9,1.2],[-8,-7,1],[-4,-10,1.1],[4,-10,1.2],[9,-8,1],[11,-4,1.1],[-11,-3,1.2],[-10,1,1],[10,0,1.2],[-10,7,1.1],[10,8,1],[-5,9,1.2],[5,10,1.1],[-3,1,.8],[4,2,.8]].forEach(a=>tree(a[0],a[1],a[2]));
 for(let i=0;i<35;i++){let x=Math.sin(i*37)*12,z=Math.cos(i*71)*12;if(Math.abs(x)<2)continue;const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.12+(i%3)*.06,0),mat(i%2?0xb7c4a4:0x738e74));rock.position.set(x,.12,z);this.scene.add(rock);}
 this.player=new THREE.Group(); const body=new THREE.Mesh(new THREE.ConeGeometry(.42,.95,6),mat(0xd38c63)); body.position.y=.75; body.castShadow=true; this.player.add(body); const head=new THREE.Mesh(new THREE.SphereGeometry(.27,8,6),mat(0xf1c5a1)); head.position.y=1.38; head.castShadow=true; this.player.add(head); const hat=new THREE.Mesh(new THREE.ConeGeometry(.4,.55,6),mat(0x365f53)); hat.position.y=1.68; this.player.add(hat); this.scene.add(this.player);
 this.body=this.physics.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x,.65,z).lockRotations().setLinearDamping(8)); this.physics.createCollider(RAPIER.ColliderDesc.capsule(.3,.3).setFriction(0),this.body);
 relicPositions.forEach(([x,z])=>{const group=new THREE.Group();const stone=new THREE.Mesh(new THREE.CylinderGeometry(.55,.65,.25,7),mat(0x829c83));stone.position.y=.13; group.add(stone); const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.35),new THREE.MeshStandardMaterial({color:0xf8d77f,emissive:0xd69e30,emissiveIntensity:.7,roughness:.4}));gem.position.y=.8; group.add(gem);group.position.set(x,0,z);this.scene.add(group);this.relics.push(group);});
 this.resize(); window.addEventListener('resize',()=>this.resize());
 }
 screenToWorld(x:number,y:number) { const ray=new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x / window.innerWidth * 2 - 1, -(y / window.innerHeight) * 2 + 1),this.camera); const point=new THREE.Vector3(); return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),point); }
 resize(){ const w=window.innerWidth,h=window.innerHeight, aspect=w/h, size=aspect<.8?12:9; this.camera.left=-size*aspect;this.camera.right=size*aspect;this.camera.top=size;this.camera.bottom=-size;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h); }
 update(dx:number,dy:number,dt:number,time:number){const length=Math.hypot(dx,dy); if(length>1){dx/=length;dy/=length;} // screen axes projected into the isometric world
 const vx=(dx+dy)*3.2/Math.SQRT2,vz=(dy-dx)*3.2/Math.SQRT2;const v=this.body.linvel();this.body.setLinvel({x:vx,y:v.y,z:vz},true);this.physics.timestep=Math.min(dt,1/30);this.physics.step();const p=this.body.translation(); if(Math.abs(p.x)>13||Math.abs(p.z)>13||p.y < -5){this.body.setTranslation({x:Math.max(-12.5,Math.min(12.5,p.x)),y:.7,z:Math.max(-12.5,Math.min(12.5,p.z))},true);} this.player.position.set(p.x,p.y-.6,p.z); if(length>.1)this.player.rotation.y=Math.atan2(vx,vz); this.camera.position.set(p.x+12,14,p.z+12);this.camera.lookAt(p.x,0,p.z);this.relics.forEach((g,i)=>{g.children[1].rotation.y=time+i;g.children[1].position.y=.8+Math.sin(time*2+i)*.1;});this.renderer.render(this.scene,this.camera);return p;}
}
