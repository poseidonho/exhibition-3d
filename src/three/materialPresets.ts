import * as THREE from 'three';
import { CadFinish, FloorFinish } from '../types/scene';

const floorTextureCache = new Map<string, THREE.CanvasTexture>();

export function getFloorMaterial(finish: FloorFinish, colorHex: string, width: number, length: number): THREE.MeshStandardMaterial {
  const key = `${finish}_${colorHex}`;
  let tex = floorTextureCache.get(key);

  if (!tex) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = colorHex;
    ctx.fillRect(0, 0, 512, 512);

    if (finish === 'carpet') {
      // Fine woven exhibition carpet grain
      const img = ctx.getImageData(0, 0, 512, 512);
      const data = img.data;
      let seed = 42;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let i = 0; i < data.length; i += 4) {
        const py = Math.floor((i / 4) / 512);
        const px = (i / 4) % 512;
        const weave = ((px + py) % 4 === 0 ? -4 : 0) + ((px - py + 512) % 6 === 0 ? 3 : 0);
        const noise = (rand() - 0.5) * 18 + weave;
        data[i] = Math.max(0, Math.min(255, data[i] + noise));
        data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise));
        data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise));
      }
      ctx.putImageData(img, 0, 0);
      // Subtle carpet tile seam
      ctx.strokeStyle = 'rgba(0,0,0,0.06)';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, 256, 256);
      ctx.strokeRect(256, 256, 256, 256);
      ctx.strokeRect(256, 0, 256, 256);
      ctx.strokeRect(0, 256, 256, 256);
    } else if (finish === 'wood') {
      const plankCount = 8;
      const plankH = 512 / plankCount;
      for (let p = 0; p < plankCount; p++) {
        const y = p * plankH;
        const shade = ((p * 37) % 18) - 9;
        ctx.fillStyle = shade >= 0 ? `rgba(255,245,230,${shade * 0.008})` : `rgba(40,25,10,${-shade * 0.01})`;
        ctx.fillRect(0, y, 512, plankH);
        ctx.strokeStyle = 'rgba(45, 28, 12, 0.14)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(512, y);
        ctx.stroke();
        // Vertical end joint staggered
        const jointX = (p * 173 + 90) % 512;
        ctx.beginPath();
        ctx.moveTo(jointX, y);
        ctx.lineTo(jointX, y + plankH);
        ctx.stroke();
        // Subtle grain lines
        ctx.strokeStyle = 'rgba(60, 38, 18, 0.05)';
        ctx.lineWidth = 1;
        for (let g = 0; g < 6; g++) {
          ctx.beginPath();
          const gy = y + 6 + g * (plankH / 6.5);
          ctx.moveTo(0, gy);
          ctx.bezierCurveTo(170, gy + ((g % 2) * 3 - 1.5), 340, gy - ((g % 2) * 2 - 1), 512, gy);
          ctx.stroke();
        }
      }
    } else if (finish === 'tile') {
      const step = 256;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)';
          ctx.fillRect(c * step, r * step, step, step);
        }
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 4;
      ctx.strokeRect(0, 0, step, step);
      ctx.strokeRect(step, 0, step, step);
      ctx.strokeRect(0, step, step, step);
      ctx.strokeRect(step, step, step, step);
    } else {
      // Concrete subtle clouding
      let seed = 133;
      const rand = () => {
        seed = (seed * 48271) % 2147483647;
        return seed / 2147483647;
      };
      for (let i = 0; i < 60; i++) {
        const rx = rand() * 512;
        const ry = rand() * 512;
        const rr = 24 + rand() * 90;
        const grd = ctx.createRadialGradient(rx, ry, 2, rx, ry, rr);
        const dark = rand() > 0.5;
        grd.addColorStop(0, dark ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.035)');
        grd.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(rx, ry, rr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    floorTextureCache.set(key, tex);
  }

  const clone = tex.clone();
  clone.needsUpdate = true;
  const tileSize = finish === 'wood' ? 1.8 : finish === 'tile' ? 1.2 : 1.5;
  clone.repeat.set(Math.max(1, width / tileSize), Math.max(1, length / tileSize));

  const roughnessMap: Record<FloorFinish, number> = {
    carpet: 0.94,
    concrete: 0.82,
    wood: 0.62,
    tile: 0.24,
  };
  const metalnessMap: Record<FloorFinish, number> = {
    carpet: 0.0,
    concrete: 0.04,
    wood: 0.02,
    tile: 0.08,
  };

  return new THREE.MeshStandardMaterial({
    map: clone,
    roughness: roughnessMap[finish],
    metalness: metalnessMap[finish],
  });
}

export interface CadFinishSpec {
  label: string;
  color: string;
  metalness: number;
  roughness: number;
}

export const CAD_FINISH_PRESETS: Record<CadFinish, CadFinishSpec> = {
  original: { label: 'Original CAD', color: '#cfd6de', metalness: 0.45, roughness: 0.38 },
  steel: { label: 'Brushed Steel', color: '#b7c0c9', metalness: 0.88, roughness: 0.28 },
  aluminum: { label: 'Anodized Alu', color: '#dce2e8', metalness: 0.78, roughness: 0.34 },
  matte_dark: { label: 'Matte Graphite', color: '#2b323b', metalness: 0.22, roughness: 0.62 },
  powder_white: { label: 'Powder White', color: '#edf0f3', metalness: 0.08, roughness: 0.48 },
  safety_yellow: { label: 'Safety Yellow', color: '#e5a910', metalness: 0.14, roughness: 0.38 },
  accent: { label: 'Custom Color', color: '#0f5c75', metalness: 0.25, roughness: 0.42 },
};

export const FLOOR_FINISH_OPTIONS: { id: FloorFinish; label: string; defaultColor: string }[] = [
  { id: 'carpet', label: 'Carpet', defaultColor: '#cfd5dc' },
  { id: 'concrete', label: 'Concrete', defaultColor: '#d3d6da' },
  { id: 'wood', label: 'Oak Wood', defaultColor: '#b9936c' },
  { id: 'tile', label: 'Tile', defaultColor: '#e6eaee' },
];

export const FLOOR_COLOR_SWATCHES = [
  '#cfd5dc', // Slate Light Carpet
  '#8c99a6', // Steel Grey
  '#38424d', // Charcoal Show Carpet
  '#1b4965', // Navy Exhibition
  '#b9936c', // Warm Oak
  '#8f6b47', // Walnut
  '#e6eaee', // Gallery White Tile
  '#c7b9a6', // Warm Sand
];
