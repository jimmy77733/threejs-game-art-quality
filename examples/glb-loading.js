// GLB 載入管線範例（three r187）：inspect 先行、三 decoder、SkeletonUtils.clone
// 方法學自 awesome-gamedev-agent-skills（Apache-2.0），程式為自寫範例。
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

export function makeLoader(renderer) {
  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/libs/draco/gltf/');
  loader.setDRACOLoader(draco);
  const ktx2 = new KTX2Loader();
  ktx2.setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/libs/basis/');
  ktx2.detectSupport(renderer);
  loader.setKTX2Loader(ktx2);
  loader.setMeshoptDecoder(MeshoptDecoder);
  return loader;
}

// 載入前/後量測：面數、貼圖、骨骼、clips、具名節點
export function inspect(gltf) {
  let tris = 0, meshes = 0, bones = 0;
  const names = [];
  gltf.scene.traverse((o) => {
    if (o.isMesh) {
      meshes++;
      const g = o.geometry;
      tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
    }
    if (o.isBone) bones++;
    if (o.name) names.push(o.name);
  });
  return { triangles: Math.round(tris), meshes, bones, clips: gltf.animations.map(a => a.name), names };
}

export async function loadCharacter(loader, url) {
  const gltf = await loader.loadAsync(url);
  console.log('[glb inspect]', url, inspect(gltf));
  return gltf;
}

// 複製蒙皮角色必須用 SkeletonUtils.clone，一般 clone 骨骼會指回原模型
export function cloneCharacter(gltf) {
  const root = SkeletonUtils.clone(gltf.scene);
  const mixer = new THREE.AnimationMixer(root);
  return { root, mixer, clips: gltf.animations };
}
