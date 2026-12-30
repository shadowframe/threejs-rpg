import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** The model and animations stay independent of physics and input. */
export class Character {
 readonly object = new THREE.Group();
 private readonly mixer: THREE.AnimationMixer;
 private readonly idle: THREE.AnimationAction;
 private readonly walk: THREE.AnimationAction;
 private moving = false;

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
  if (!base || !idle || !walk) throw new Error('Amelies Animationen fehlen.');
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
  this.idle.play();
 }

 static async load(): Promise<Character> {
  const url = `${import.meta.env.BASE_URL}assets/kenney-mini-characters/Models/GLB%20format/character-female-f.glb`;
  const gltf = await new GLTFLoader().loadAsync(url);
  return new Character(gltf.scene, gltf.animations);
 }

 update(moving: boolean, dt: number) {
  if (moving !== this.moving) {
   const next = moving ? this.walk : this.idle;
   const previous = moving ? this.idle : this.walk;
   next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
   previous.crossFadeTo(next, .18, false);
   this.moving = moving;
  }
  this.mixer.update(dt);
 }
}
