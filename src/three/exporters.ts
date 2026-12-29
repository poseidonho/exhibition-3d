import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { ProjectData } from '../types/scene';

function triggerDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function exportScreenshotPng(canvas: HTMLCanvasElement, fileName = 'exhibition-booth.png') {
  canvas.toBlob((blob) => {
    if (blob) triggerDownload(blob, fileName);
  }, 'image/png');
}

export function exportSceneGlb(root: THREE.Object3D, fileName = 'exhibition-booth.glb'): Promise<void> {
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();
    exporter.parse(
      root,
      (result) => {
        if (result instanceof ArrayBuffer) {
          triggerDownload(new Blob([result], { type: 'model/gltf-binary' }), fileName);
        } else {
          const json = JSON.stringify(result, null, 2);
          triggerDownload(new Blob([json], { type: 'application/json' }), fileName.replace(/\.glb$/, '.gltf'));
        }
        resolve();
      },
      (err) => reject(err),
      { binary: true }
    );
  });
}

export function exportProjectJson(data: ProjectData, fileName = 'booth-project.json') {
  const json = JSON.stringify(data, null, 2);
  triggerDownload(new Blob([json], { type: 'application/json' }), fileName);
}

export async function readProjectJsonFile(file: File): Promise<ProjectData> {
  const text = await file.text();
  const parsed = JSON.parse(text) as ProjectData;
  if (!parsed || !parsed.booth || !Array.isArray(parsed.items)) {
    throw new Error('Invalid booth project JSON file.');
  }
  return parsed;
}
