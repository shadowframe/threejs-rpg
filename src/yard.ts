import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

export const barrelPosition = {x:1.1,z:1.2};
export const canPosition = {x:4.7,z:.4};

/** A small, explorable yard with collidable buildings and a burning barrel. */
export function createYard(scene: THREE.Scene, physics: RAPIER.World) {
 const material=(color:number)=>new THREE.MeshStandardMaterial({color,roughness:1});
 const box=(w:number,h:number,d:number,color:number,x:number,y:number,z:number,collide=false)=>{
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(color));mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
  if(collide) physics.createCollider(RAPIER.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z));
  return mesh;
 };
 // House, tiled roof and front details.
 box(5,3.2,4,0xcabda2,-3,1.6,-4,true);
 const roof=new THREE.Mesh(new THREE.ConeGeometry(4.1,1.7,4),material(0x865b4f));roof.rotation.y=Math.PI/4;roof.position.set(-3,4.05,-4);roof.castShadow=true;scene.add(roof);
 box(1.05,2,.12,0x684d3c,-3,1,-1.94);box(.8,.8,.12,0xe9c87c,-4.55,1.95,-1.93);box(.8,.8,.12,0xe9c87c,-1.45,1.95,-1.93);
 box(.12,.8,.14,0x665144,-4.55,1.95,-1.86);box(.12,.8,.14,0x665144,-1.45,1.95,-1.86);
 // Garage sits beside the house; door faces the yard and a short drive leads to it.
 box(3.8,2.6,3.5,0xa7aaa0,3.25,1.3,-4,true);box(4.1,.35,3.8,0x5b625d,3.25,2.75,-4);
 box(2.6,2,.1,0x747c78,3.25,1,-2.2);for(let y=.4;y<2;y+=.4)box(2.5,.025,.025,0xb4bbb0,3.25,y,-2.13);
 box(3.2,.03,6,0x82877d,3.25,.01,1);
 for(let i=0;i<5;i++){const stone=new THREE.Mesh(new THREE.CylinderGeometry(.7,.75,.03,7),material(0xaaa68d));stone.position.set(-3,.02,-1+i*1.1);scene.add(stone);}
 // Barrel is in front of the garage and remains lit.
 const barrel=new THREE.Group();barrel.position.set(barrelPosition.x,0,barrelPosition.z);scene.add(barrel);
 const drum=new THREE.Mesh(new THREE.CylinderGeometry(.44,.4,1.05,10),material(0x75463b));drum.position.y=.53;drum.castShadow=true;barrel.add(drum);
 for(const y of [.2,.82]){const band=new THREE.Mesh(new THREE.CylinderGeometry(.455,.455,.09,10),material(0x39464a));band.position.y=y;barrel.add(band);}
 const fire=new THREE.Group();barrel.add(fire);
 for(let i=0;i<3;i++){const flame=new THREE.Mesh(new THREE.ConeGeometry(.25-i*.04,.75-i*.1,5),new THREE.MeshStandardMaterial({color:[0xe46c24,0xffa531,0xffdf7c][i],emissive:[0xb9400c,0xdc700e,0xffaa23][i],emissiveIntensity:1.2}));flame.position.set((i-1)*.16,1.35+i*.08,(i%2)*.08);fire.add(flame);}
 const light=new THREE.PointLight(0xff9a3e,40,9,2);light.position.y=1.5;barrel.add(light);
 // A brightly colored collectible can by the garage.
 const can=new THREE.Group();can.position.set(canPosition.x,0,canPosition.z);scene.add(can);
 const canBody=new THREE.Mesh(new THREE.CylinderGeometry(.15,.15,.55,10),material(0xd23d31));canBody.position.y=.32;canBody.castShadow=true;can.add(canBody);
 const label=new THREE.Mesh(new THREE.CylinderGeometry(.154,.154,.19,10),material(0xf6e9ca));label.position.y=.33;can.add(label);
 const cap=new THREE.Mesh(new THREE.CylinderGeometry(.11,.15,.1,10),material(0xbcc4bd));cap.position.y=.64;can.add(cap);
 const marker=new THREE.Mesh(new THREE.OctahedronGeometry(.12),new THREE.MeshStandardMaterial({color:0xffe6a1,emissive:0xd38838,emissiveIntensity:.8}));marker.position.y=1.03;can.add(marker);
 // The burst is an animated game effect, separate from the steady fire.
 const burst=new THREE.Group();burst.visible=false;barrel.add(burst);
 for(let i=0;i<4;i++){const flame=new THREE.Mesh(new THREE.ConeGeometry(.38-i*.05,2.2-i*.23,6),new THREE.MeshStandardMaterial({color:[0xf26520,0xffa52f,0xffd25c,0xffedb5][i],emissive:[0xc33c09,0xe5790d,0xff9c16,0xffd364][i],emissiveIntensity:1.7}));flame.position.set((i-1.5)*.11,1.85+i*.06,(i%2)*.08);burst.add(flame);}
 // Small low-poly embers travel upward with the flare.
 const sparks=new THREE.Group();burst.add(sparks);
 for(let i=0;i<12;i++){const spark=new THREE.Mesh(new THREE.OctahedronGeometry(.055+(i%3)*.016),new THREE.MeshBasicMaterial({color:i%2?0xffbe4a:0xffe6a1}));sparks.add(spark);}
 // A visible, animated spray stream runs from the held can to the barrel.
 const spray=new THREE.Group();spray.visible=false;scene.add(spray);
 for(let i=0;i<14;i++){const puff=new THREE.Mesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshBasicMaterial({color:0xe9f9ef,transparent:true,opacity:.75,depthWrite:false}));spray.add(puff);}
 // A tree and a low fence frame the yard.
 for(const [x,z] of [[-8,-7],[8,-8],[-9,6],[9,7]]){box(.35,1.6,.35,0x6a4a35,x,.8,z);const crown=new THREE.Mesh(new THREE.ConeGeometry(1.25,2.4,7),material(0x507a5c));crown.position.set(x,2.5,z);crown.castShadow=true;scene.add(crown);}
 for(let x=-10;x<=10;x+=2)box(.18,1,.18,0x9a7958,x,.5,9);
 box(20,.12,.12,0x9a7958,0,.7,9);
 return {fire,light,can,marker,burst,sparks,spray};
}
