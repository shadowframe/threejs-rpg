import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** The model and animations stay independent of physics and input. */
export class Character {
 readonly object = new THREE.Group();
 private readonly mixer: THREE.AnimationMixer;
 private readonly idle: THREE.AnimationAction;
 private readonly walk: THREE.AnimationAction;
 private readonly spray: THREE.AnimationAction;
 private readonly heldCan: THREE.Group;
 private readonly nozzle: THREE.Object3D;
 private moving = false;
 private spraying = false;

 private constructor(model: THREE.Group, clips: THREE.AnimationClip[]) {
  model.name = 'Amelie';
  model.traverse(child => { if (child instanceof THREE.Mesh) { child.castShadow = true; child.receiveShadow = true; } });
  const bounds = new THREE.Box3().setFromObject(model);
  const height = bounds.max.y - bounds.min.y;
  if (!Number.isFinite(height) || height <= 0) throw new Error('Amelies Modell hat keine gültige Größe.');
  const scale = 1.65 / height;
  model.scale.setScalar(scale);
  model.position.y = -bounds.min.y * scale;
  this.object.add(model);
  this.mixer = new THREE.AnimationMixer(model);
  const base = THREE.AnimationClip.findByName(clips, 'static');
  const idle = THREE.AnimationClip.findByName(clips, 'idle');
  const walk = THREE.AnimationClip.findByName(clips, 'walk');
  const spray = THREE.AnimationClip.findByName(clips, 'holding-right-shoot');
  if (!base || !idle || !walk || !spray) throw new Error('Amelies Animationen fehlen.');
  // The idle clip only animates the upper body; include the bind-pose tracks so
  // legs and root blend back smoothly after walking instead of freezing mid-step.
  const complete = (clip: THREE.AnimationClip) => {
   const names = new Set(clip.tracks.map(track => track.name));
   return new THREE.AnimationClip(clip.name, clip.duration, [
    ...clip.tracks.map(track => track.clone()),
    ...base.tracks.filter(track => !names.has(track.name)).map(track => track.clone()),
   ]);
  };
  this.idle = this.mixer.clipAction(complete(idle));
  this.walk = this.mixer.clipAction(complete(walk));
  this.spray = this.mixer.clipAction(complete(spray));
  const arm = model.getObjectByName('arm-right');
  if (!arm) throw new Error('Amelies rechter Arm fehlt.');
  // Kenney's rig has an arm bone but no hand bone. The prop is attached at
  // the end of that bone, so it follows the actual animated arm.
  this.heldCan = new THREE.Group();
  this.heldCan.name = 'held-spray-can';
  this.heldCan.position.set(-.265, 0, 0);
  this.heldCan.visible = false;
  const red = new THREE.MeshStandardMaterial({color:0xd43f31,roughness:.65});
  const cream = new THREE.MeshStandardMaterial({color:0xf6e9ca,roughness:.7});
  const metal = new THREE.MeshStandardMaterial({color:0xbcc4bd,roughness:.5});
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.15,10),red);
  const label = new THREE.Mesh(new THREE.CylinderGeometry(.036,.036,.048,10),cream);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.022,.032,.025,10),metal);
  cap.position.y=.082;
  this.heldCan.add(body,label,cap);
  this.nozzle = new THREE.Object3D();this.nozzle.position.set(0,.1,.025);this.heldCan.add(this.nozzle);
  arm.add(this.heldCan);
  this.idle.play();
 }

 static async load(): Promise<Character> {
  const url = `${import.meta.env.BASE_URL}assets/kenney-mini-characters/Models/GLB%20format/character-female-f.glb`;
  const gltf = await new GLTFLoader().loadAsync(url);
  return new Character(gltf.scene, gltf.animations);
 }

 /** Start a full-body pose; callers end it when the effect finishes. */
 startSpray() {
  if (this.spraying) return;
  this.spraying = true;
  this.heldCan.visible = true;
  const previous = this.moving ? this.walk : this.idle;
  this.spray.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
  previous.crossFadeTo(this.spray, .25, false);
 }

 stopSpray() {
  if (!this.spraying) return;
  this.spraying = false;
  this.moving = false;
  this.idle.reset().setEffectiveWeight(1).play();
  this.spray.crossFadeTo(this.idle, .25, false);
  this.heldCan.visible = false;
 }

 getNozzlePosition(target: THREE.Vector3) {
  this.object.updateMatrixWorld(true);
  return this.nozzle.getWorldPosition(target);
 }

 update(moving: boolean, dt: number) {
  if (!this.spraying && moving !== this.moving) {
   const next = moving ? this.walk : this.idle;
   const previous = moving ? this.idle : this.walk;
   next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
   previous.crossFadeTo(next, .18, false);
   this.moving = moving;
  }
  this.mixer.update(dt);
 }
}
