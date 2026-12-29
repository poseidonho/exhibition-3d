import * as THREE from 'three';
import { BoothConfig, UnitSystem, WallId, formatLength } from '../types/scene';
import { getFloorMaterial } from './materialPresets';
import { buildGraphicMaterial } from './textureManager';

function makeLabelSprite(text: string, color = '#0f5c75'): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 68;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.strokeStyle = 'rgba(15, 92, 117, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(10, 10, 236, 48, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 35);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.15, 0.30, 1);
  sprite.renderOrder = 20;
  return sprite;
}

export function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (m.userData?.cancelTexture) m.userData.cancelTexture();
        const std = m as THREE.MeshStandardMaterial;
        if (std.map) std.map.dispose();
        if (std.emissiveMap) std.emissiveMap.dispose();
        m.dispose();
      });
    }
  });
}

export function buildBoothStructure(booth: BoothConfig, units: UnitSystem): {
  boothGroup: THREE.Group;
  wallPickables: THREE.Object3D[];
} {
  const boothGroup = new THREE.Group();
  boothGroup.name = 'booth_structure';
  const wallPickables: THREE.Object3D[] = [];

  const W = booth.width;
  const L = booth.length;
  const H = booth.height;
  const T = booth.wallThickness;
  const pH = Math.max(0.006, booth.platformHeight);

  // Subtle exhibition hall surround context
  if (booth.showHallContext) {
    const hallMat = new THREE.MeshStandardMaterial({
      color: 0xe3e7ec,
      roughness: 0.92,
      metalness: 0.02,
    });
    const hallFloor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), hallMat);
    hallFloor.rotation.x = -Math.PI / 2;
    hallFloor.position.y = -0.002;
    hallFloor.receiveShadow = true;
    boothGroup.add(hallFloor);

    // Subtle hall grid lines
    const grid = new THREE.GridHelper(60, 60, 0xcad1da, 0xd8dee6);
    grid.position.y = 0.001;
    boothGroup.add(grid);

    // Surrounding aisle outline tape
    const aisleMargin = 1.6;
    const tapeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(W + aisleMargin * 2, 0.005, L + aisleMargin * 2));
    const tape = new THREE.LineSegments(
      tapeGeo,
      new THREE.LineDashedMaterial({ color: 0x9aa6b4, dashSize: 0.25, gapSize: 0.18 })
    );
    tape.computeLineDistances();
    tape.position.y = 0.004;
    boothGroup.add(tape);

    // Architectural distant hall columns for scale depth
    const colMat = new THREE.MeshStandardMaterial({ color: 0xd5dbe3, roughness: 0.85, metalness: 0.05 });
    const colGeo = new THREE.BoxGeometry(0.65, 8.5, 0.65);
    const colDistX = Math.max(12, W + 6);
    const colDistZ = Math.max(10, L + 6);
    for (const cx of [-colDistX, colDistX]) {
      for (const cz of [-colDistZ, colDistZ]) {
        const col = new THREE.Mesh(colGeo, colMat);
        col.position.set(cx, 4.25, cz);
        col.receiveShadow = true;
        boothGroup.add(col);
      }
    }
  }

  // Booth Platform Deck
  const floorMat = getFloorMaterial(booth.floorFinish, booth.floorColor, W, L);
  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(booth.trimColor || '#485463'),
    roughness: 0.42,
    metalness: 0.55,
  });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(W, pH, L), [
    trimMat,
    trimMat,
    floorMat,
    trimMat,
    trimMat,
    trimMat,
  ]);
  deck.position.set(0, pH / 2, 0);
  deck.receiveShadow = true;
  deck.castShadow = pH > 0.02;
  boothGroup.add(deck);

  // Subtle aluminum extrusion border strip around platform
  if (pH >= 0.02) {
    const lipGeo = new THREE.BoxGeometry(W + 0.04, 0.012, L + 0.04);
    const lip = new THREE.Mesh(lipGeo, new THREE.MeshStandardMaterial({ color: 0xbac2cc, roughness: 0.3, metalness: 0.8 }));
    lip.position.y = pH - 0.005;
    lip.receiveShadow = true;
    boothGroup.add(lip);
  }

  // Perimeter Walls (0 to 4 independently toggled)
  const aluTrimMat = new THREE.MeshStandardMaterial({
    color: 0xc2cbd4,
    roughness: 0.3,
    metalness: 0.78,
  });

  const buildWall = (id: WallId) => {
    const wc = booth.walls[id];
    if (!wc.enabled) return;

    const isHorizontal = id === 'north' || id === 'south';
    const span = isHorizontal ? W : L;
    const wg = new THREE.Group();
    wg.name = `wall_${id}`;

    // Structural core
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(span, H, T),
      new THREE.MeshStandardMaterial({ color: 0xe6eaef, roughness: 0.75, metalness: 0.04 })
    );
    core.castShadow = true;
    core.receiveShadow = true;
    wg.add(core);

    // Top aluminum cap rail
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(span + 0.012, 0.032, T + 0.014), aluTrimMat);
    topCap.position.y = H / 2 + 0.012;
    wg.add(topCap);

    // Bottom baseboard trim
    const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(span + 0.008, 0.05, T + 0.01), aluTrimMat);
    baseTrim.position.y = -H / 2 + 0.025;
    wg.add(baseTrim);

    // Side edge posts
    const postGeo = new THREE.BoxGeometry(0.032, H + 0.03, T + 0.014);
    const lp = new THREE.Mesh(postGeo, aluTrimMat);
    lp.position.x = -span / 2;
    wg.add(lp);
    const rp = new THREE.Mesh(postGeo, aluTrimMat);
    rp.position.x = span / 2;
    wg.add(rp);

    // Inner graphic face (+Z in local wall space faces into booth)
    const innerMat = buildGraphicMaterial(wc.innerGraphic, span, H);
    const innerPlane = new THREE.Mesh(new THREE.PlaneGeometry(span - 0.01, H - 0.01), innerMat);
    innerPlane.position.set(0, 0, T / 2 + 0.003);
    innerPlane.receiveShadow = true;
    innerPlane.userData = { wallId: id, side: 'inner' };
    wg.add(innerPlane);
    wallPickables.push(innerPlane);

    // Outer graphic face (-Z in local wall space faces out to aisle)
    const outerMat = buildGraphicMaterial(wc.outerGraphic, span, H);
    const outerPlane = new THREE.Mesh(new THREE.PlaneGeometry(span - 0.01, H - 0.01), outerMat);
    outerPlane.rotation.y = Math.PI;
    outerPlane.position.set(0, 0, -T / 2 - 0.003);
    outerPlane.receiveShadow = true;
    outerPlane.userData = { wallId: id, side: 'outer' };
    wg.add(outerPlane);
    wallPickables.push(outerPlane);

    const wy = pH + H / 2;
    if (id === 'north') {
      wg.position.set(0, wy, -L / 2 + T / 2);
      wg.rotation.y = 0; // +Z points south (inward)
    } else if (id === 'south') {
      wg.position.set(0, wy, L / 2 - T / 2);
      wg.rotation.y = Math.PI; // +Z points north (inward)
    } else if (id === 'west') {
      wg.position.set(-W / 2 + T / 2, wy, 0);
      wg.rotation.y = Math.PI / 2; // +Z points east (inward)
    } else if (id === 'east') {
      wg.position.set(W / 2 - T / 2, wy, 0);
      wg.rotation.y = -Math.PI / 2; // +Z points west (inward)
    }

    boothGroup.add(wg);
  };

  (['north', 'south', 'west', 'east'] as WallId[]).forEach(buildWall);

  // Shell-Scheme Aluminum Corner Posts & Overhead Fascia Header Board (like standard trade show booths)
  if (booth.showFascia) {
    const fH = Math.max(0.2, Math.min(0.6, booth.fasciaHeight || 0.32));
    const postSize = 0.045;
    const fasciaY = pH + H - fH / 2;
    const openSides = (['north', 'south', 'west', 'east'] as WallId[]).filter(
      (id) => !booth.walls[id].enabled
    );

    const makeNumberBadge = (num: string): THREE.CanvasTexture => {
      const canvas = document.createElement('canvas');
      canvas.width = 192;
      canvas.height = 96;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 192, 96);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, 188, 92);
      ctx.fillStyle = '#1e293b';
      ctx.font = '700 44px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(num || '402', 96, 50);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const badgeTex = makeNumberBadge(booth.boothNumber || '402');
    const badgeMat = new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.45, metalness: 0.05 });

    // Corner posts at all 4 booth corners
    const corners: [number, number][] = [
      [-W / 2 + postSize / 2, -L / 2 + postSize / 2],
      [W / 2 - postSize / 2, -L / 2 + postSize / 2],
      [-W / 2 + postSize / 2, L / 2 - postSize / 2],
      [W / 2 - postSize / 2, L / 2 - postSize / 2],
    ];
    const cornerPostGeo = new THREE.BoxGeometry(postSize, H + 0.02, postSize);
    for (const [cx, cz] of corners) {
      const post = new THREE.Mesh(cornerPostGeo, aluTrimMat);
      post.position.set(cx, pH + H / 2, cz);
      post.castShadow = true;
      post.receiveShadow = true;
      boothGroup.add(post);
    }

    // Fascia header beams along every open side
    const backWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f4f7, roughness: 0.72, metalness: 0.05 });
    for (const side of openSides) {
      const isHorizontal = side === 'north' || side === 'south';
      const span = isHorizontal ? W : L;
      const beamSpan = Math.max(0.4, span - postSize * 2);
      const fg = new THREE.Group();
      fg.name = `fascia_${side}`;

      // Aluminum top & bottom rails
      const railGeo = new THREE.BoxGeometry(span, 0.028, 0.048);
      const topRail = new THREE.Mesh(railGeo, aluTrimMat);
      topRail.position.y = fH / 2 + 0.012;
      fg.add(topRail);
      const botRail = new THREE.Mesh(railGeo, aluTrimMat);
      botRail.position.y = -fH / 2 - 0.012;
      fg.add(botRail);

      // Structural fascia core
      const core = new THREE.Mesh(new THREE.BoxGeometry(beamSpan, fH, 0.036), backWhiteMat);
      core.castShadow = true;
      fg.add(core);

      // Outer graphic banner facing outward (+Z in local fascia coords)
      const fasciaSpec = booth.fasciaGraphic ?? {
        dataUrl: null,
        fit: 'cover' as const,
        scale: 1,
        offsetX: 0,
        offsetY: 0,
        bgColor: '#0f5c75',
      };
      const fMat = buildGraphicMaterial(fasciaSpec, beamSpan, fH);
      const outerFace = new THREE.Mesh(new THREE.PlaneGeometry(beamSpan, fH - 0.008), fMat);
      outerFace.position.z = 0.021;
      fg.add(outerFace);

      // Booth number badge on the right-end of the fascia header (like J204 in reference photo)
      const badgeW = Math.min(0.44, beamSpan * 0.2);
      const badgeH = fH - 0.012;
      const badge = new THREE.Mesh(new THREE.PlaneGeometry(badgeW, badgeH), badgeMat);
      badge.position.set(beamSpan / 2 - badgeW / 2 - 0.01, 0, 0.023);
      fg.add(badge);

      if (side === 'north') {
        fg.position.set(0, fasciaY, -L / 2 + postSize / 2);
        fg.rotation.y = Math.PI;
      } else if (side === 'south') {
        fg.position.set(0, fasciaY, L / 2 - postSize / 2);
        fg.rotation.y = 0;
      } else if (side === 'west') {
        fg.position.set(-W / 2 + postSize / 2, fasciaY, 0);
        fg.rotation.y = -Math.PI / 2;
      } else if (side === 'east') {
        fg.position.set(W / 2 - postSize / 2, fasciaY, 0);
        fg.rotation.y = Math.PI / 2;
      }

      boothGroup.add(fg);
    }
  }

  // Optional Overhead Truss Frame (auto-enabled on Island / 0-wall preset)
  if (booth.showOverheadTruss) {
    const trussH = Math.max(H + 1.45, 4.15);
    const trussMat = new THREE.MeshStandardMaterial({ color: 0xbac3cd, roughness: 0.28, metalness: 0.85 });
    const barSize = 0.14;

    const tw = Math.max(2, W - 0.5);
    const tl = Math.max(1.8, L - 0.5);

    const hx = new THREE.Mesh(new THREE.BoxGeometry(tw, barSize, barSize), trussMat);
    hx.position.set(0, trussH, -tl / 2);
    hx.castShadow = true;
    boothGroup.add(hx);

    const hx2 = hx.clone();
    hx2.position.set(0, trussH, tl / 2);
    boothGroup.add(hx2);

    const hz = new THREE.Mesh(new THREE.BoxGeometry(barSize, barSize, tl), trussMat);
    hz.position.set(-tw / 2, trussH, 0);
    hz.castShadow = true;
    boothGroup.add(hz);

    const hz2 = hz.clone();
    hz2.position.set(tw / 2, trussH, 0);
    boothGroup.add(hz2);

    // 4 subtle corner rigging cables going up
    const cableMat = new THREE.MeshStandardMaterial({ color: 0x8994a0, roughness: 0.5, metalness: 0.6 });
    for (const cx of [-tw / 2, tw / 2]) {
      for (const cz of [-tl / 2, tl / 2]) {
        const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 2.8, 6), cableMat);
        cable.position.set(cx, trussH + 1.4, cz);
        boothGroup.add(cable);
      }
    }

    // Track spotlight pods under truss
    const podMat = new THREE.MeshStandardMaterial({ color: 0x222931, roughness: 0.35, metalness: 0.7 });
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0xfff8e6,
      emissive: 0xffe4ad,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    const podOffsets = [-tw * 0.3, 0, tw * 0.3];
    for (const px of podOffsets) {
      for (const pz of [-tl / 2, tl / 2]) {
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.14, 12), podMat);
        pod.position.set(px, trussH - 0.11, pz);
        pod.rotation.x = pz > 0 ? -0.35 : 0.35;
        boothGroup.add(pod);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.052, 12), lensMat);
        lens.position.set(px, trussH - 0.18, pz + (pz > 0 ? -0.025 : 0.025));
        lens.rotation.x = Math.PI / 2 + (pz > 0 ? -0.35 : 0.35);
        boothGroup.add(lens);
      }
    }
  }

  // Live 3D Dimension Rulers
  if (booth.showRulers) {
    const rulerMat = new THREE.LineBasicMaterial({ color: 0x0f5c75, transparent: true, opacity: 0.75 });
    const offset = 0.45;
    const ry = 0.02;

    // Width line (front edge, +Z)
    const wPts = [
      new THREE.Vector3(-W / 2, ry, L / 2 + offset),
      new THREE.Vector3(W / 2, ry, L / 2 + offset),
      new THREE.Vector3(-W / 2, ry, L / 2 + offset - 0.12),
      new THREE.Vector3(-W / 2, ry, L / 2 + offset + 0.12),
      new THREE.Vector3(W / 2, ry, L / 2 + offset - 0.12),
      new THREE.Vector3(W / 2, ry, L / 2 + offset + 0.12),
    ];
    const wGeo = new THREE.BufferGeometry().setFromPoints(wPts);
    const wLine = new THREE.LineSegments(wGeo, rulerMat);
    boothGroup.add(wLine);

    const wSprite = makeLabelSprite(formatLength(W, units, units === 'ft' ? 1 : 2));
    wSprite.position.set(0, 0.14, L / 2 + offset + 0.25);
    boothGroup.add(wSprite);

    // Length line (right edge, +X)
    const lPts = [
      new THREE.Vector3(W / 2 + offset, ry, -L / 2),
      new THREE.Vector3(W / 2 + offset, ry, L / 2),
      new THREE.Vector3(W / 2 + offset - 0.12, ry, -L / 2),
      new THREE.Vector3(W / 2 + offset + 0.12, ry, -L / 2),
      new THREE.Vector3(W / 2 + offset - 0.12, ry, L / 2),
      new THREE.Vector3(W / 2 + offset + 0.12, ry, L / 2),
    ];
    const lGeo = new THREE.BufferGeometry().setFromPoints(lPts);
    const lLine = new THREE.LineSegments(lGeo, rulerMat);
    boothGroup.add(lLine);

    const lSprite = makeLabelSprite(formatLength(L, units, units === 'ft' ? 1 : 2));
    lSprite.position.set(W / 2 + offset + 0.35, 0.14, 0);
    boothGroup.add(lSprite);
  }

  return { boothGroup, wallPickables };
}
