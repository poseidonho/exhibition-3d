import * as THREE from 'three';
import { GraphicSpec } from '../types/scene';

const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  let promise = imageCache.get(dataUrl);
  if (!promise) {
    promise = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = dataUrl;
    });
    imageCache.set(dataUrl, promise);
  }
  return promise;
}

/**
 * Render a GraphicSpec onto a THREE.CanvasTexture sized to match the target surface aspect ratio.
 * Supports cover / contain / stretch, zoom, horizontal/vertical offset, flipX, and solid background color.
 */
export function buildGraphicMaterial(
  spec: GraphicSpec,
  surfaceWidth: number,
  surfaceHeight: number,
  options?: { emissive?: number; side?: THREE.Side }
): THREE.MeshStandardMaterial {
  const aspect = Math.max(0.1, surfaceWidth / Math.max(0.05, surfaceHeight));
  const maxDim = 1536;
  let cw = maxDim;
  let ch = Math.round(maxDim / aspect);
  if (ch > maxDim) {
    ch = maxDim;
    cw = Math.round(maxDim * aspect);
  }
  cw = Math.max(256, Math.min(2048, cw));
  ch = Math.max(256, Math.min(2048, ch));

  const gloss = spec.gloss ?? 0.12;
  const roughness = Math.max(0.15, Math.min(0.95, 0.88 - gloss * 0.65));

  const mat = new THREE.MeshStandardMaterial({
    color: spec.dataUrl ? 0xffffff : new THREE.Color(spec.bgColor || '#f4f6f8'),
    roughness,
    metalness: 0.02,
    side: options?.side ?? THREE.FrontSide,
  });

  if (options?.emissive && spec.dataUrl) {
    mat.emissive = new THREE.Color(0xffffff);
    mat.emissiveIntensity = options.emissive;
  }

  if (!spec.dataUrl) {
    return mat;
  }

  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = spec.bgColor || '#f4f6f8';
  ctx.fillRect(0, 0, cw, ch);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  mat.map = tex;
  if (options?.emissive) {
    mat.emissiveMap = tex;
  }

  let cancelled = false;
  mat.userData.cancelTexture = () => {
    cancelled = true;
  };

  loadImage(spec.dataUrl)
    .then((img) => {
      if (cancelled) return;
      ctx.fillStyle = spec.bgColor || '#f4f6f8';
      ctx.fillRect(0, 0, cw, ch);

      const iw = img.naturalWidth || img.width || cw;
      const ih = img.naturalHeight || img.height || ch;
      const imgAspect = iw / Math.max(1, ih);
      const canAspect = cw / ch;

      let dw = cw;
      let dh = ch;
      if (spec.fit === 'cover') {
        if (imgAspect > canAspect) {
          dh = ch;
          dw = ch * imgAspect;
        } else {
          dw = cw;
          dh = cw / imgAspect;
        }
      } else if (spec.fit === 'contain') {
        if (imgAspect > canAspect) {
          dw = cw;
          dh = cw / imgAspect;
        } else {
          dh = ch;
          dw = ch * imgAspect;
        }
      }

      const scale = Math.max(0.2, Math.min(4, spec.scale || 1));
      dw *= scale;
      dh *= scale;

      const ox = (spec.offsetX || 0) * cw * 0.5;
      const oy = (spec.offsetY || 0) * ch * 0.5;

      ctx.save();
      ctx.translate(cw / 2 + ox, ch / 2 + oy);
      if (spec.flipX) ctx.scale(-1, 1);
      ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();

      tex.needsUpdate = true;
    })
    .catch(() => {
      // Fallback to solid background color on decode error
    });

  return mat;
}
