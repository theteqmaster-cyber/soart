/**
 * model_loader.js — Shared Offline Three.js r160 GLTF/GLB Cache, Auto Cache-Buster & Live Override Injector
 *
 * Loads custom Blender 4.2.9 LTS .glb assets from /soart/assets/models/ once and returns
 * clean independent clones preserving all named animated pivots & crisp flat shading.
 *
 * Studio Integration:
 *  - Fetches /soart/assets/models/manifest.json & /soart/assets/models/overrides.json once on boot:
 *      • Automatically appends per-model SHA-1 hash (?v=<hash>) so Blender re-exports update live immediately!
 *      • Automatically applies Studio lookdev overrides (scale, yOffset, yawDeg, flatShading, per-material
 *        color/emissive/roughness/metalness) via an inner wrapper group so live game transforms compose cleanly!
 */

import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';

const loader = new GLTFLoader();
const cache = new Map();
const inFlight = new Map();

let registryPromise = null;
let manifestHashes = {};
let overridesMap = {};

function getAssetV() {
  return (typeof window !== 'undefined' && window.SOART_BOOT && window.SOART_BOOT.assetV) || '1';
}

/**
 * Fetch manifest.json (per-model file hashes) and overrides.json (live Studio tweaks) once per boot.
 * Graceful no-op fallback if unavailable (e.g. headless tests or offline static mirror).
 */
export function initModelRegistry(forceReload = false) {
  if (registryPromise && !forceReload) return registryPromise;
  const bust = Date.now();
  registryPromise = Promise.all([
    fetch(`/soart/assets/models/manifest.json?t=${bust}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
    fetch(`/soart/assets/models/overrides.json?t=${bust}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
  ]).then(([man, ov]) => {
    if (man && man.hashes && typeof man.hashes === 'object') {
      manifestHashes = man.hashes;
    }
    if (ov && ov.models && typeof ov.models === 'object') {
      overridesMap = ov.models;
    }
    return { hashes: manifestHashes, overrides: overridesMap };
  });
  return registryPromise;
}

export function getModelOverride(key) {
  return (overridesMap && overridesMap[key]) || null;
}

function normalizeMaterial(mat, flat = true) {
  if (!mat) return mat;
  const m = mat.clone();
  if ('flatShading' in m) m.flatShading = !!flat;
  if ('needsUpdate' in m) m.needsUpdate = true;
  return m;
}

/**
 * Applies a Studio lookdev override object onto a cloned model group.
 * Exported so studio.html and the live game share 100% identical WYSIWYG override math!
 */
export function applyModelOverride(root, ov) {
  if (!root || !ov || typeof ov !== 'object') return root;

  const flat = ov.flatShading !== undefined ? !!ov.flatShading : true;
  const matOv = (ov.materials && typeof ov.materials === 'object') ? ov.materials : null;

  root.traverse((node) => {
    if (!node.isMesh) return;
    const mats = Array.isArray(node.material) ? node.material : [node.material];
    for (const m of mats) {
      if (!m) continue;
      if ('flatShading' in m && m.flatShading !== flat) {
        m.flatShading = flat;
        m.needsUpdate = true;
      }
      if (matOv) {
        const spec = matOv[m.name] || matOv[node.name];
        if (spec && typeof spec === 'object') {
          if (spec.color && m.color) m.color.set(spec.color);
          if (spec.emissive && m.emissive) m.emissive.set(spec.emissive);
          if (typeof spec.emissiveIntensity === 'number' && 'emissiveIntensity' in m) {
            m.emissiveIntensity = spec.emissiveIntensity;
          }
          if (typeof spec.roughness === 'number' && 'roughness' in m) {
            m.roughness = spec.roughness;
          }
          if (typeof spec.metalness === 'number' && 'metalness' in m) {
            m.metalness = spec.metalness;
          }
          m.needsUpdate = true;
        }
      }
    }
  });

  // Compose transform tweaks on an inner wrapper so game code setting root.position / root.rotation.y
  // NEVER overwrites the Studio's scale / yOffset / yawDeg refinements!
  const sc = typeof ov.scale === 'number' && Number.isFinite(ov.scale) ? ov.scale : 1.0;
  const yOff = typeof ov.yOffset === 'number' && Number.isFinite(ov.yOffset) ? ov.yOffset : 0.0;
  const yawDeg = typeof ov.yawDeg === 'number' && Number.isFinite(ov.yawDeg) ? ov.yawDeg : 0.0;

  if (Math.abs(sc - 1.0) > 1e-4 || Math.abs(yOff) > 1e-4 || Math.abs(yawDeg) > 1e-3) {
    let wrap = root.getObjectByName('__StudioOverrideWrap');
    if (!wrap) {
      wrap = new THREE.Group();
      wrap.name = '__StudioOverrideWrap';
      const kids = [...root.children];
      for (const k of kids) wrap.add(k);
      root.add(wrap);
    }
    wrap.scale.setScalar(sc);
    wrap.position.y = yOff;
    wrap.rotation.y = (yawDeg * Math.PI) / 180.0;
  }

  return root;
}

function cloneSceneClean(src, overrideKey = null, parentMaterialKey = null) {
  const clone = src.clone(true);
  clone.traverse((node) => {
    if (node.isMesh) {
      if (Array.isArray(node.material)) {
        node.material = node.material.map((m) => normalizeMaterial(m, true));
      } else if (node.material) {
        node.material = normalizeMaterial(node.material, true);
      }
      node.castShadow = false;
      node.receiveShadow = false;
    }
  });

  // Apply parent pack material overrides first (if sub-model), then exact key override!
  if (parentMaterialKey && overridesMap[parentMaterialKey] && overridesMap[parentMaterialKey].materials) {
    applyModelOverride(clone, {
      flatShading: overridesMap[parentMaterialKey].flatShading,
      materials: overridesMap[parentMaterialKey].materials,
    });
  }
  if (overrideKey && overridesMap[overrideKey]) {
    applyModelOverride(clone, overridesMap[overrideKey]);
  }
  return clone;
}

export async function loadModel(filename, opts = {}) {
  const applyOv = opts.applyOverrides !== false;
  if (!registryPromise && typeof fetch === 'function') {
    await initModelRegistry();
  }

  if (cache.has(filename)) {
    return cloneSceneClean(cache.get(filename), applyOv ? filename : null);
  }
  if (inFlight.has(filename)) {
    const src = await inFlight.get(filename);
    return cloneSceneClean(src, applyOv ? filename : null);
  }

  const ver = (manifestHashes && manifestHashes[filename]) || getAssetV();
  const url = `/soart/assets/models/${filename}?v=${encodeURIComponent(ver)}`;
  const p = new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        const scene = gltf.scene || new THREE.Group();
        cache.set(filename, scene);
        inFlight.delete(filename);
        resolve(scene);
      },
      undefined,
      (err) => {
        console.warn(`[ModelLoader] Failed to load ${filename}:`, err);
        inFlight.delete(filename);
        reject(err);
      }
    );
  });
  inFlight.set(filename, p);
  const src = await p;
  return cloneSceneClean(src, applyOv ? filename : null);
}

export function preloadModels(filenames, onOneDone = null) {
  let done = 0;
  const total = Math.max(1, filenames.length);
  return Promise.allSettled(
    filenames.map((f) =>
      loadModel(f).finally(() => {
        done++;
        if (typeof onOneDone === 'function') onOneDone(done, total, f);
      })
    )
  );
}

/**
 * Fully disposes every cached GLB scene's geometries, materials & textures for hard engine shutdown.
 */
export function clearModelCache() {
  for (const scene of cache.values()) {
    scene.traverse((node) => {
      if (node.isMesh) {
        if (node.geometry) node.geometry.dispose();
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        for (const m of mats) {
          if (!m) continue;
          for (const key of Object.keys(m)) {
            const val = m[key];
            if (val && val.isTexture) val.dispose();
          }
          m.dispose();
        }
      }
    });
  }
  cache.clear();
  inFlight.clear();
}

export function findNode(root, name) {
  if (!root) return null;
  return root.getObjectByName(name) || null;
}

/**
 * Extracts a single named sub-character/prop from a multi-actor Blender pack GLB
 * and centers it cleanly at local origin (0, 0, 0) inside a standalone THREE.Group!
 * Automatically applies both parent pack material overrides & exact `filename#subName` overrides.
 */
export async function loadSubModel(filename, subName, opts = {}) {
  const applyOv = opts.applyOverrides !== false;
  const pack = await loadModel(filename, { applyOverrides: false });
  const target = findNode(pack, subName);
  const wrapper = new THREE.Group();
  wrapper.name = subName;
  if (target) {
    target.position.set(0, 0, 0);
    wrapper.add(target);
  }
  if (applyOv) {
    if (overridesMap[filename] && overridesMap[filename].materials) {
      applyModelOverride(wrapper, {
        flatShading: overridesMap[filename].flatShading,
        materials: overridesMap[filename].materials,
      });
    }
    const subKey = `${filename}#${subName}`;
    if (overridesMap[subKey]) {
      applyModelOverride(wrapper, overridesMap[subKey]);
    }
  }
  return wrapper;
}

export { THREE };
