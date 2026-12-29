import * as THREE from 'three';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CAD_UNIT_SCALE, CadFinish, CadMetadata, CadUnit, Vec3 } from '../types/scene';
import { CAD_FINISH_PRESETS } from './materialPresets';
import { loadCadAssetBlob, saveCadAssetBlob } from '../storage/projectDb';
import { createId } from '../store/useBoothStore';

export interface ParsedCadMesh {
  name: string;
  color: [number, number, number] | null;
  positions: Float32Array;
  normals: Float32Array | null;
  indices: Uint32Array | null;
}

export interface CadImportResult {
  assetId: string;
  fileName: string;
  format: CadMetadata['format'];
  triangleCount: number;
  meshCount: number;
  rawSize: Vec3;
  recommendedUnit: CadUnit;
  warning?: string;
}

const runtimeAssetCache = new Map<string, THREE.Group>();
let activeWorker: Worker | null = null;

function getWorker(): Worker {
  if (!activeWorker) {
    const workerUrl = `${import.meta.env.BASE_URL}cadWorker.js`;
    activeWorker = new Worker(workerUrl);
  }
  return activeWorker;
}

export function cancelCadImport() {
  if (activeWorker) {
    activeWorker.terminate();
    activeWorker = null;
  }
}

export function detectFormat(fileName: string): CadMetadata['format'] | null {
  const ext = fileName.toLowerCase().split('.').pop() || '';
  if (ext === 'step' || ext === 'stp') return 'step';
  if (ext === 'stl') return 'stl';
  if (ext === 'glb' || ext === 'gltf') return 'glb';
  if (ext === 'obj') return 'obj';
  if (ext === 'iges' || ext === 'igs') return 'iges';
  if (ext === 'brep' || ext === 'brp') return 'brep';
  return null;
}

function normalizeAndCenterTemplate(group: THREE.Group): { rawSize: Vec3 } {
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  if (box.isEmpty()) {
    return { rawSize: { x: 1, y: 1, z: 1 } };
  }
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  // Center X/Z and place bottom at Y = 0
  group.children.forEach((child) => {
    child.position.x -= center.x;
    child.position.z -= center.z;
    child.position.y -= box.min.y;
  });

  // Preserve original material snapshots for finish switching
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (!mesh.userData.originalMaterial && mesh.material) {
        mesh.userData.originalMaterial = Array.isArray(mesh.material)
          ? mesh.material.map((m) => m.clone())
          : mesh.material.clone();
      }
    }
  });

  return { rawSize: { x: size.x, y: size.y, z: size.z } };
}

function guessUnit(rawSize: Vec3, format: CadMetadata['format']): CadUnit {
  // occt-import-js outputs meters because we pass linearUnit: 'meter'
  if (format === 'step' || format === 'iges' || format === 'brep') {
    const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z);
    if (maxDim > 80) return 'mm';
    if (maxDim > 12) return 'cm';
    return 'm';
  }
  // STL files are most frequently exported in millimeters
  const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z);
  if (maxDim > 50) return 'mm';
  if (maxDim > 10) return 'cm';
  return 'm';
}

function parseOcctInWorker(
  format: 'step' | 'iges' | 'brep',
  buffer: ArrayBuffer,
  onProgress?: (label: string, progress: number) => void
): Promise<{ group: THREE.Group; triangleCount: number; meshCount: number }> {
  return new Promise((resolve, reject) => {
    const worker = getWorker();
    const reqId = createId('cadreq');

    const handleMessage = (ev: MessageEvent) => {
      const msg = ev.data;
      if (!msg) return;
      if (msg.type === 'progress') {
        onProgress?.(msg.label, msg.progress);
        return;
      }
      if (msg.id !== reqId) return;
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);

      if (msg.type === 'error') {
        reject(new Error(msg.message || 'CAD parse failed'));
        return;
      }

      const group = new THREE.Group();
      const parsedMeshes = msg.meshes as ParsedCadMesh[];

      for (const pm of parsedMeshes) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pm.positions, 3));
        if (pm.normals && pm.normals.length === pm.positions.length) {
          geo.setAttribute('normal', new THREE.BufferAttribute(pm.normals, 3));
        } else {
          geo.computeVertexNormals();
        }
        if (pm.indices) {
          geo.setIndex(new THREE.BufferAttribute(pm.indices, 1));
        }

        const color = pm.color
          ? new THREE.Color(pm.color[0], pm.color[1], pm.color[2])
          : new THREE.Color('#c7cfd8');
        const mat = new THREE.MeshStandardMaterial({
          color,
          metalness: 0.35,
          roughness: 0.42,
          side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.name = pm.name;
        group.add(mesh);
      }

      resolve({
        group,
        triangleCount: msg.triangleCount as number,
        meshCount: parsedMeshes.length,
      });
    };

    const handleError = (err: ErrorEvent) => {
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
      reject(new Error(err.message || 'Worker failed while loading STEP file'));
    };

    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleError);

    // Send a copy so the original buffer can still be persisted to IndexedDB
    const copy = buffer.slice(0);
    worker.postMessage({ id: reqId, format, buffer: copy }, [copy]);
  });
}

async function parseBuffer(
  format: CadMetadata['format'],
  buffer: ArrayBuffer,
  onProgress?: (label: string, progress: number) => void
): Promise<{ group: THREE.Group; triangleCount: number; meshCount: number }> {
  if (format === 'step' || format === 'iges' || format === 'brep') {
    return parseOcctInWorker(format, buffer, onProgress);
  }

  if (format === 'stl') {
    onProgress?.('Parsing STL mesh…', 55);
    const loader = new STLLoader();
    const geometry = loader.parse(buffer);
    geometry.computeVertexNormals();
    // STL files from CAD often use Z-up; rotate gently to Y-up
    geometry.rotateX(-Math.PI / 2);

    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#c4ccd6'),
      metalness: 0.42,
      roughness: 0.38,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.name = 'STL Mesh';
    const group = new THREE.Group();
    group.add(mesh);

    const posAttr = geometry.getAttribute('position');
    const triCount = geometry.index
      ? Math.floor(geometry.index.count / 3)
      : Math.floor((posAttr?.count ?? 0) / 3);
    if (triCount === 0) {
      throw new Error('STL file contains 0 triangles.');
    }
    return { group, triangleCount: triCount, meshCount: 1 };
  }

  if (format === 'obj') {
    onProgress?.('Parsing OBJ mesh…', 55);
    const text = new TextDecoder().decode(buffer);
    const loader = new OBJLoader();
    const group = loader.parse(text);
    let triCount = 0;
    let meshCount = 0;
    group.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh && m.geometry) {
        meshCount += 1;
        m.material = new THREE.MeshStandardMaterial({
          color: new THREE.Color('#c4ccd6'),
          metalness: 0.35,
          roughness: 0.45,
        });
        const pos = m.geometry.getAttribute('position');
        triCount += m.geometry.index
          ? Math.floor(m.geometry.index.count / 3)
          : Math.floor((pos?.count ?? 0) / 3);
      }
    });
    if (triCount === 0) throw new Error('OBJ file contains no geometry.');
    return { group, triangleCount: triCount, meshCount };
  }

  // GLB / GLTF
  onProgress?.('Loading GLTF/GLB model…', 55);
  const loader = new GLTFLoader();
  return new Promise((resolve, reject) => {
    loader.parse(
      buffer,
      '',
      (gltf) => {
        const group = gltf.scene;
        let triCount = 0;
        let meshCount = 0;
        group.traverse((obj) => {
          const m = obj as THREE.Mesh;
          if (m.isMesh && m.geometry) {
            meshCount += 1;
            const pos = m.geometry.getAttribute('position');
            triCount += m.geometry.index
              ? Math.floor(m.geometry.index.count / 3)
              : Math.floor((pos?.count ?? 0) / 3);
          }
        });
        if (triCount === 0) {
          reject(new Error('GLB/GLTF file contains no triangles.'));
          return;
        }
        resolve({ group, triangleCount: triCount, meshCount });
      },
      (err) => reject(new Error(err instanceof Error ? err.message : 'Failed to parse GLB/GLTF'))
    );
  });
}

export async function importCadFile(
  file: File,
  onProgress?: (label: string, progress: number) => void
): Promise<CadImportResult> {
  const format = detectFormat(file.name);
  if (!format) {
    throw new Error('Unsupported format. Upload .step, .stp, .stl, .glb, .gltf, or .obj.');
  }

  onProgress?.(`Reading ${file.name}…`, 10);
  const buffer = await file.arrayBuffer();
  const { group, triangleCount, meshCount } = await parseBuffer(format, buffer, onProgress);
  const { rawSize } = normalizeAndCenterTemplate(group);
  const recommendedUnit = guessUnit(rawSize, format);

  const assetId = createId('asset');
  runtimeAssetCache.set(assetId, group);
  await saveCadAssetBlob(assetId, { fileName: file.name, format, buffer });

  let warning: string | undefined;
  if (triangleCount > 250_000) {
    warning = `High polygon model (${triangleCount.toLocaleString()} tris). Consider simplifying if viewport slows down.`;
  }

  return {
    assetId,
    fileName: file.name,
    format,
    triangleCount,
    meshCount,
    rawSize,
    recommendedUnit,
    warning,
  };
}

export async function getCadObjectInstance(
  cad: CadMetadata,
  onLoaded?: () => void
): Promise<THREE.Group | null> {
  let template = runtimeAssetCache.get(cad.assetId);

  if (!template) {
    const stored = await loadCadAssetBlob(cad.assetId);
    if (!stored) return null;
    try {
      const { group } = await parseBuffer(stored.format as CadMetadata['format'], stored.buffer);
      normalizeAndCenterTemplate(group);
      runtimeAssetCache.set(cad.assetId, group);
      template = group;
      onLoaded?.();
    } catch {
      return null;
    }
  }

  const wrapper = new THREE.Group();
  const clone = template.clone(true);

  // Apply unit conversion scale
  const unitScale =
    cad.format === 'step' || cad.format === 'iges' || cad.format === 'brep'
      ? cad.unit === 'm'
        ? 1
        : CAD_UNIT_SCALE[cad.unit]
      : CAD_UNIT_SCALE[cad.unit];
  clone.scale.setScalar(unitScale);

  // Apply finish preset override or restore original CAD materials
  applyCadFinish(clone, cad.finish, cad.customColor);
  wrapper.add(clone);
  return wrapper;
}

export function applyCadFinish(group: THREE.Group, finish: CadFinish, customColor: string) {
  const preset = CAD_FINISH_PRESETS[finish];
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (finish === 'original') {
      if (mesh.userData.originalMaterial) {
        mesh.material = Array.isArray(mesh.userData.originalMaterial)
          ? mesh.userData.originalMaterial.map((m: THREE.Material) => m.clone())
          : (mesh.userData.originalMaterial as THREE.Material).clone();
      }
      return;
    }
    const color = finish === 'accent' ? customColor : preset.color;
    mesh.material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color),
      metalness: preset.metalness,
      roughness: preset.roughness,
      side: THREE.DoubleSide,
    });
  });
}
