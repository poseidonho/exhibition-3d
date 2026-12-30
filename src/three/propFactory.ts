import * as THREE from 'three';
import { PersonStyle, SceneItem } from '../types/scene';
import { buildGraphicMaterial } from './textureManager';
import { buildSampleMachine } from './sampleMachine';

function stdMat(color: string | number, roughness = 0.55, metalness = 0.05): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function addShadow(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

function buildChair(seatColor: string, frameColor: string): THREE.Group {
  const g = new THREE.Group();
  const seatMat = stdMat(seatColor, 0.72, 0.02);
  const legMat = stdMat(frameColor, 0.38, 0.55);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.045, 0.41), seatMat);
  seat.position.set(0, 0.45, 0);
  g.add(seat);

  const back = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.34, 0.04), seatMat);
  back.position.set(0, 0.64, -0.185);
  back.rotation.x = -0.1;
  g.add(back);

  const legGeo = new THREE.CylinderGeometry(0.013, 0.011, 0.44, 10);
  for (const lx of [-0.17, 0.17]) {
    for (const lz of [-0.16, 0.16]) {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(lx, 0.22, lz);
      g.add(leg);
    }
  }
  return g;
}

function buildPerson(
  pose: 'standing' | 'presenting' | 'inspecting' | 'seated',
  style: PersonStyle,
  baseColor: string,
  accentColor: string
): THREE.Group {
  const g = new THREE.Group();

  let bodyMat: THREE.Material;
  let accentMat: THREE.Material;
  let headMat: THREE.Material;

  if (style === 'frosted') {
    bodyMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4f7fa,
      roughness: 0.25,
      metalness: 0,
      transparent: true,
      opacity: 0.62,
    });
    accentMat = bodyMat;
    headMat = bodyMat;
  } else if (style === 'architectural') {
    bodyMat = stdMat(0xe5e9ee, 0.72, 0.02);
    accentMat = stdMat(0xcfd6de, 0.68, 0.02);
    headMat = stdMat(0xedeff2, 0.68, 0.02);
  } else {
    bodyMat = stdMat(accentColor, 0.66, 0.04);
    accentMat = stdMat(baseColor, 0.75, 0.02);
    headMat = stdMat(0xe4c7b0, 0.62, 0.0);
  }

  const shoeMat = stdMat(style === 'accent' ? 0x262e38 : 0xc6cdd6, 0.6, 0.1);

  if (pose === 'seated') {
    // Seated hips & thighs facing +Z
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.24), accentMat);
    pelvis.position.set(0, 0.52, -0.02);
    g.add(pelvis);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.155, 0.48, 14), bodyMat);
    torso.scale.set(1.15, 1, 0.7);
    torso.position.set(0, 0.80, -0.05);
    torso.rotation.x = 0.05;
    g.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.102, 18, 16), headMat);
    head.position.set(0, 1.18, -0.03);
    g.add(head);

    for (const sx of [-0.09, 0.09]) {
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.26, 6, 10), accentMat);
      thigh.rotation.x = Math.PI / 2;
      thigh.position.set(sx, 0.52, 0.14);
      g.add(thigh);

      const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.34, 6, 10), accentMat);
      calf.position.set(sx, 0.26, 0.28);
      g.add(calf);

      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.19), shoeMat);
      shoe.position.set(sx, 0.03, 0.34);
      g.add(shoe);
    }

    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.36, 6, 10), bodyMat);
      arm.position.set(side * 0.21, 0.79, 0.05);
      arm.rotation.x = -0.55;
      g.add(arm);
    }
    return g;
  }

  // Standing base height ~1.72–1.76m
  // Subtle architectural base disc for clean grounding & shadow
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.17, 0.012, 24),
    stdMat(style === 'accent' ? 0xd9e0e7 : 0xd0d6de, 0.65, 0.08)
  );
  disc.position.y = 0.006;
  g.add(disc);

  // Legs
  const leftLegX = -0.085;
  const rightLegX = 0.085;
  const stepZ = pose === 'presenting' ? 0.05 : 0;

  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.70, 6, 12), accentMat);
  legL.position.set(leftLegX, 0.44, stepZ);
  g.add(legL);

  const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.70, 6, 12), accentMat);
  legR.position.set(rightLegX, 0.44, -stepZ);
  g.add(legR);

  const shoeGeo = new THREE.BoxGeometry(0.09, 0.065, 0.20);
  const shoeL = new THREE.Mesh(shoeGeo, shoeMat);
  shoeL.position.set(leftLegX, 0.042, stepZ + 0.04);
  g.add(shoeL);
  const shoeR = new THREE.Mesh(shoeGeo, shoeMat);
  shoeR.position.set(rightLegX, 0.042, -stepZ + 0.04);
  g.add(shoeR);

  // Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.135, 0.56, 16), bodyMat);
  torso.scale.set(1.18, 1, 0.68);
  torso.position.set(0, 1.12, 0);
  if (pose === 'inspecting') torso.rotation.x = 0.12;
  g.add(torso);

  // Neck & Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.054, 0.09, 12), headMat);
  neck.position.set(0, 1.43, pose === 'inspecting' ? 0.03 : 0);
  g.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 16), headMat);
  head.scale.set(0.95, 1.08, 1.0);
  head.position.set(0, 1.56, pose === 'inspecting' ? 0.06 : 0);
  g.add(head);

  // Shoulders & Arms
  if (pose === 'presenting') {
    // Left arm relaxed, right arm raised gesturing forward
    const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.46, 6, 10), bodyMat);
    armL.position.set(-0.22, 1.08, 0.02);
    armL.rotation.z = -0.14;
    g.add(armL);

    const rightShoulder = new THREE.Group();
    rightShoulder.position.set(0.22, 1.32, 0.01);
    const upperR = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.24, 6, 10), bodyMat);
    upperR.position.set(0, -0.13, 0.07);
    upperR.rotation.set(-0.55, 0, 0.08);
    rightShoulder.add(upperR);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), bodyMat);
    elbow.position.set(0.015, -0.24, 0.145);
    rightShoulder.add(elbow);

    const foreR = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.23, 6, 10), headMat);
    foreR.position.set(0.02, -0.19, 0.27);
    foreR.rotation.set(-1.32, 0, 0);
    rightShoulder.add(foreR);
    g.add(rightShoulder);
  } else if (pose === 'inspecting') {
    // Arms slightly forward/folded observing machine
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.42, 6, 10), bodyMat);
      arm.position.set(side * 0.21, 1.12, 0.09);
      arm.rotation.set(-0.42, 0, side * 0.24);
      g.add(arm);
    }
  } else {
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.48, 6, 10), bodyMat);
      arm.position.set(side * 0.22, 1.09, 0);
      arm.rotation.z = side * 0.1;
      g.add(arm);
    }
  }

  return g;
}

function makeDeltaLogoTexture(shirtColor = '#0077c8'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = shirtColor;
  ctx.fillRect(0, 0, 256, 128);

  // Triangle Delta emblem (white)
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(46, 32);
  ctx.lineTo(14, 96);
  ctx.lineTo(78, 96);
  ctx.closePath();
  ctx.fill();

  // Inner circle cutout
  ctx.fillStyle = shirtColor;
  ctx.beginPath();
  ctx.arc(46, 74, 15, 0, Math.PI * 2);
  ctx.fill();

  // Small inner dot
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(46, 74, 5, 0, Math.PI * 2);
  ctx.fill();

  // "DELTA" wordmark
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 44px system-ui, -apple-system, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('DELTA', 92, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildDeltaCharacter(pantsColor = '#2e3a48', shirtColor = '#0077c8'): THREE.Group {
  const g = new THREE.Group();

  const shirtMat = stdMat(shirtColor, 0.65, 0.04);
  const pantsMat = stdMat(pantsColor, 0.72, 0.02);
  const skinMat = stdMat(0xf0c9a8, 0.62, 0.0);
  const shoeMat = stdMat(0x232a32, 0.52, 0.1);
  const soleMat = stdMat(0xf1f5f9, 0.75, 0.0);
  const capMat = stdMat(0x0b4f82, 0.6, 0.05);
  const hairMat = stdMat(0x2c221c, 0.85, 0.0);

  // Ground disc
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.28, 0.014, 28),
    stdMat(0xd5dce4, 0.68, 0.05)
  );
  disc.position.y = 0.007;
  g.add(disc);

  // Sturdy legs
  for (const sx of [-0.125, 0.125]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.44, 8, 14), pantsMat);
    leg.position.set(sx, 0.34, 0);
    g.add(leg);

    // Sneakers with white sole
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.075, 0.24), shoeMat);
    shoe.position.set(sx, 0.058, 0.05);
    g.add(shoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, 0.246), soleMat);
    sole.position.set(sx, 0.02, 0.05);
    g.add(sole);
  }

  // Round/chubby belly torso in blue shirt
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 20), shirtMat);
  belly.scale.set(1.06, 1.18, 0.98);
  belly.position.set(0, 0.96, 0.02);
  g.add(belly);

  // Collar trim
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.024, 10, 24), stdMat(0xffffff, 0.6, 0.0));
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.32, 0.01);
  g.add(collar);

  // Belt
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.305, 0.295, 0.055, 24),
    stdMat(0x1f252c, 0.45, 0.25)
  );
  belt.scale.set(1.04, 1, 0.96);
  belt.position.set(0, 0.66, 0.02);
  g.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.055, 0.025), stdMat(0xcbd5e1, 0.25, 0.85));
  buckle.position.set(0, 0.66, 0.31);
  g.add(buckle);

  // Crisp Delta logo badge on front chest & back
  const logoTex = makeDeltaLogoTexture(shirtColor);
  const logoMat = new THREE.MeshStandardMaterial({ map: logoTex, roughness: 0.55, metalness: 0.02 });
  const frontLogo = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.14), logoMat);
  frontLogo.position.set(0, 1.07, 0.332);
  frontLogo.rotation.x = -0.22;
  g.add(frontLogo);

  const backLogo = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.16), logoMat);
  backLogo.position.set(0, 1.05, -0.288);
  backLogo.rotation.y = Math.PI;
  backLogo.rotation.x = 0.2;
  g.add(backLogo);

  // Chubby arms with short blue sleeves
  for (const side of [-1, 1]) {
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.16, 6, 12), shirtMat);
    sleeve.position.set(side * 0.35, 1.13, 0.01);
    sleeve.rotation.z = side * 0.38;
    g.add(sleeve);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.24, 6, 12), skinMat);
    forearm.position.set(side * 0.41, 0.92, 0.04);
    forearm.rotation.set(-0.22, 0, side * 0.12);
    g.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), skinMat);
    hand.position.set(side * 0.43, 0.77, 0.08);
    g.add(hand);
  }

  // Neck & friendly round head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.095, 0.09, 14), skinMat);
  neck.position.set(0, 1.35, 0.01);
  g.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 24, 20), skinMat);
  head.scale.set(1.02, 1.04, 1.0);
  head.position.set(0, 1.50, 0.02);
  g.add(head);

  // Subtle hair ring at sides/back
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.158, 18, 12, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.28),
    hairMat
  );
  hair.position.set(0, 1.50, 0.01);
  g.add(hair);

  // Simple eyes & smile facing +Z
  const eyeMat = stdMat(0x1e252e, 0.35, 0.05);
  for (const ex of [-0.055, 0.055]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 10), eyeMat);
    eye.position.set(ex, 1.50, 0.165);
    g.add(eye);
  }

  // Baseball cap crown + visor brim
  const capCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.168, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    capMat
  );
  capCrown.position.set(0, 1.525, 0.015);
  g.add(capCrown);

  const capButton = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), stdMat(0xffffff, 0.4, 0.05));
  capButton.position.set(0, 1.695, 0.015);
  g.add(capButton);

  // Curved visor brim pointing forward (+Z)
  const brim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.168, 0.168, 0.018, 24, 1, false, -Math.PI * 0.45, Math.PI * 0.9),
    capMat
  );
  brim.scale.set(0.95, 1, 1.32);
  brim.position.set(0, 1.545, 0.12);
  brim.rotation.x = 0.08;
  g.add(brim);

  // Tiny white Delta triangle patch on front of cap
  const capBadge = new THREE.Mesh(
    new THREE.ConeGeometry(0.026, 0.04, 3),
    stdMat(0xffffff, 0.4, 0.0)
  );
  capBadge.position.set(0, 1.60, 0.168);
  capBadge.rotation.x = -0.25;
  g.add(capBadge);

  return g;
}

export function buildPropObject(item: SceneItem): THREE.Group {
  const root = new THREE.Group();
  root.userData.itemId = item.id;
  root.name = item.name;

  const primary = item.color || '#eef1f4';
  const accent = item.accentColor || '#0f5c75';

  switch (item.kind) {
    case 'sample_machine': {
      root.add(buildSampleMachine(primary, accent));
      break;
    }

    case 'reception_counter': {
      const w = 1.3;
      const d = 0.55;
      const h = 1.0;
      const bodyMat = stdMat(primary, 0.45, 0.08);
      const trimMat = stdMat(0x2a333e, 0.35, 0.55);
      const topMat = stdMat(0xffffff, 0.25, 0.05);

      const base = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.05, d), bodyMat);
      base.position.y = (h - 0.05) / 2;
      root.add(base);

      // Plinth kickplate
      const kick = new THREE.Mesh(new THREE.BoxGeometry(w + 0.01, 0.08, d + 0.01), trimMat);
      kick.position.y = 0.04;
      root.add(kick);

      // Countertop overhang
      const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.05, d + 0.08), topMat);
      top.position.y = h - 0.025;
      root.add(top);

      // Front graphic panel facing +Z
      const graphicMat = item.graphic
        ? buildGraphicMaterial(item.graphic, w - 0.08, h - 0.20)
        : stdMat(accent, 0.42, 0.1);
      const frontPanel = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.08, h - 0.20), graphicMat);
      frontPanel.position.set(0, 0.52, d / 2 + 0.004);
      root.add(frontPanel);
      break;
    }

    case 'meeting_table': {
      const tw = 1.6;
      const td = 0.9;
      const th = 0.75;
      const topMat = stdMat(primary, 0.32, 0.04);
      const legMat = stdMat(accent, 0.35, 0.65);

      const top = new THREE.Mesh(new THREE.BoxGeometry(tw, 0.045, td), topMat);
      top.position.y = th - 0.0225;
      root.add(top);

      const legGeo = new THREE.BoxGeometry(0.05, th - 0.045, 0.05);
      for (const lx of [-tw / 2 + 0.12, tw / 2 - 0.12]) {
        for (const lz of [-td / 2 + 0.12, td / 2 - 0.12]) {
          const leg = new THREE.Mesh(legGeo, legMat);
          leg.position.set(lx, (th - 0.045) / 2, lz);
          root.add(leg);
        }
      }

      // 4 chairs facing inward
      const chairs: [number, number, number][] = [
        [-0.42, -0.58, 0],
        [0.42, -0.58, 0],
        [-0.42, 0.58, Math.PI],
        [0.42, 0.58, Math.PI],
      ];
      for (const [cx, cz, rot] of chairs) {
        const chair = buildChair(accent, '#2c3642');
        chair.position.set(cx, 0, cz);
        chair.rotation.y = rot;
        root.add(chair);
      }
      break;
    }

    case 'cocktail_table': {
      const metalMat = stdMat(0xbac2cb, 0.25, 0.85);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.025, 24), metalMat);
      base.position.y = 0.0125;
      root.add(base);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 1.02, 18), metalMat);
      pole.position.y = 0.52;
      root.add(pole);

      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.035, 32), stdMat(primary, 0.26, 0.04));
      top.position.y = 1.04;
      root.add(top);

      // 2 bar stools
      for (const side of [-1, 1]) {
        const sGroup = new THREE.Group();
        const sBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 0.02, 20), metalMat);
        sBase.position.y = 0.01;
        sGroup.add(sBase);
        const sPole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.72, 14), metalMat);
        sPole.position.y = 0.37;
        sGroup.add(sPole);
        const sRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.01, 10, 20), metalMat);
        sRing.rotation.x = Math.PI / 2;
        sRing.position.y = 0.28;
        sGroup.add(sRing);
        const sSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.17, 0.055, 24), stdMat(accent, 0.65, 0.05));
        sSeat.position.y = 0.75;
        sGroup.add(sSeat);
        sGroup.position.set(side * 0.58, 0, 0);
        root.add(sGroup);
      }
      break;
    }

    case 'plinth': {
      const pw = item.customWidth ?? 0.9;
      const ph = item.customHeight ?? 0.85;
      const pd = item.customDepth ?? 0.9;

      const body = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, pd), stdMat(primary, 0.42, 0.05));
      body.position.y = ph / 2;
      root.add(body);

      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(pw + 0.016, 0.035, pd + 0.016),
        stdMat(accent, 0.32, 0.35)
      );
      trim.position.y = 0.02;
      root.add(trim);

      const topEdge = new THREE.Mesh(
        new THREE.BoxGeometry(pw + 0.012, 0.022, pd + 0.012),
        stdMat(accent, 0.3, 0.3)
      );
      topEdge.position.y = ph - 0.011;
      root.add(topEdge);
      break;
    }

    case 'rollup_banner': {
      const w = 0.85;
      const h = 2.0;
      const aluMat = stdMat(0xc3cbd4, 0.28, 0.85);

      const cassette = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.085, 0.19), aluMat);
      cassette.position.y = 0.0425;
      root.add(cassette);

      // Stabilizer feet
      for (const fx of [-w / 2 + 0.08, w / 2 - 0.08]) {
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.36), aluMat);
        foot.position.set(fx, 0.01, 0);
        root.add(foot);
      }

      // Rear pole
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, h, 10), aluMat);
      pole.position.set(0, h / 2 + 0.04, -0.055);
      root.add(pole);

      // Top clamp bar
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.032, 0.035), aluMat);
      topBar.position.set(0, h + 0.04, 0);
      root.add(topBar);

      // Front graphic panel + opaque white backing
      const gMat = item.graphic
        ? buildGraphicMaterial(item.graphic, w, h - 0.06, { side: THREE.FrontSide })
        : stdMat(primary, 0.5, 0.02);
      const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h - 0.06), gMat);
      front.position.set(0, h / 2 + 0.04, 0.008);
      root.add(front);

      const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h - 0.06), stdMat(0xdde2e7, 0.78, 0));
      back.rotation.y = Math.PI;
      back.position.set(0, h / 2 + 0.04, 0.006);
      root.add(back);
      break;
    }

    case 'lightbox_banner': {
      const w = 1.6;
      const h = 2.3;
      const frameMat = stdMat(0x28303b, 0.32, 0.65);

      const footGeo = new THREE.BoxGeometry(0.12, 0.028, 0.48);
      const fl = new THREE.Mesh(footGeo, frameMat);
      fl.position.set(-w / 2 + 0.16, 0.014, 0);
      root.add(fl);
      const fr = new THREE.Mesh(footGeo, frameMat);
      fr.position.set(w / 2 - 0.16, 0.014, 0);
      root.add(fr);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, h + 0.06, 0.12), frameMat);
      frame.position.y = h / 2 + 0.04;
      root.add(frame);

      const gMat = item.graphic
        ? buildGraphicMaterial(item.graphic, w - 0.04, h - 0.04, { emissive: 0.32 })
        : new THREE.MeshStandardMaterial({
            color: primary,
            emissive: primary,
            emissiveIntensity: 0.18,
            roughness: 0.45,
          });
      const front = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.04, h - 0.04), gMat);
      front.position.set(0, h / 2 + 0.04, 0.062);
      root.add(front);

      const back = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.04, h - 0.04), gMat);
      back.rotation.y = Math.PI;
      back.position.set(0, h / 2 + 0.04, -0.062);
      root.add(back);
      break;
    }

    case 'hanging_banner': {
      const radius = 1.3;
      const height = 0.72;
      const ringMat = item.graphic
        ? buildGraphicMaterial(item.graphic, Math.PI * 2 * radius, height, {
            side: THREE.DoubleSide,
            emissive: 0.18,
          })
        : stdMat(primary, 0.45, 0.05);
      if (!item.graphic) (ringMat as THREE.MeshStandardMaterial).side = THREE.DoubleSide;

      const cylinder = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, height, 48, 1, true),
        ringMat
      );
      cylinder.position.y = height / 2;
      root.add(cylinder);

      const aluMat = stdMat(0xc5cdd6, 0.25, 0.85);
      const topTrim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.025, 10, 48), aluMat);
      topTrim.rotation.x = Math.PI / 2;
      topTrim.position.y = height;
      root.add(topTrim);
      const botTrim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.025, 10, 48), aluMat);
      botTrim.rotation.x = Math.PI / 2;
      botTrim.position.y = 0;
      root.add(botTrim);

      // Suspension cables reaching upward
      const cableMat = stdMat(0x88929e, 0.4, 0.7);
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + Math.PI / 4;
        const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 2.2, 6), cableMat);
        cable.position.set(Math.cos(ang) * radius, height + 1.1, Math.sin(ang) * radius);
        root.add(cable);
      }
      break;
    }

    case 'tv_stand': {
      const baseMat = stdMat(0x1f262e, 0.36, 0.65);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.035, 0.48), baseMat);
      base.position.y = 0.0175;
      root.add(base);

      for (const px of [-0.14, 0.14]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 1.48, 14), baseMat);
        pole.position.set(px, 0.76, -0.02);
        root.add(pole);
      }

      const tvW = 1.45;
      const tvH = 0.83;
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(tvW, tvH, 0.052), baseMat);
      chassis.position.set(0, 1.46, 0.02);
      root.add(chassis);

      const screenMat = item.graphic
        ? buildGraphicMaterial(item.graphic, tvW - 0.05, tvH - 0.05, { emissive: 0.52 })
        : new THREE.MeshStandardMaterial({
            color: 0x0e2636,
            emissive: 0x163d54,
            emissiveIntensity: 0.4,
            roughness: 0.2,
          });
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(tvW - 0.05, tvH - 0.05), screenMat);
      screen.position.set(0, 1.46, 0.048);
      root.add(screen);
      break;
    }

    case 'flag_banner': {
      const poleMat = stdMat(0x2d3640, 0.35, 0.7);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.03, 20), poleMat);
      base.position.y = 0.015;
      root.add(base);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.018, 2.55, 10), poleMat);
      pole.position.set(-0.22, 1.29, 0);
      root.add(pole);

      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.lineTo(0.62, 0.14);
      shape.quadraticCurveTo(0.72, 1.0, 0.50, 1.75);
      shape.quadraticCurveTo(0.28, 2.02, 0, 2.04);
      shape.lineTo(0, 0);

      const flagMat = item.graphic
        ? buildGraphicMaterial(item.graphic, 0.7, 2.04, { side: THREE.DoubleSide })
        : new THREE.MeshStandardMaterial({
            color: primary,
            roughness: 0.72,
            side: THREE.DoubleSide,
          });
      const flag = new THREE.Mesh(new THREE.ShapeGeometry(shape), flagMat);
      flag.position.set(-0.21, 0.52, 0);
      root.add(flag);
      break;
    }

    case 'partition_wall': {
      const pw = item.customWidth ?? 1.8;
      const ph = item.customHeight ?? 2.2;
      const pd = item.customDepth ?? 0.08;
      const body = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, pd), stdMat(primary, 0.75, 0.02));
      body.position.y = ph / 2;
      root.add(body);

      const frameMat = stdMat(0xbec6d0, 0.3, 0.7);
      const topCap = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.01, 0.03, pd + 0.01), frameMat);
      topCap.position.y = ph;
      root.add(topCap);

      for (const fx of [-pw / 2 + 0.18, pw / 2 - 0.18]) {
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.022, 0.42), frameMat);
        foot.position.set(fx, 0.011, 0);
        root.add(foot);
      }

      if (item.graphic?.dataUrl) {
        const gMat = buildGraphicMaterial(item.graphic, pw, ph);
        const f = new THREE.Mesh(new THREE.PlaneGeometry(pw - 0.02, ph - 0.02), gMat);
        f.position.set(0, ph / 2, pd / 2 + 0.003);
        root.add(f);
        const b = new THREE.Mesh(new THREE.PlaneGeometry(pw - 0.02, ph - 0.02), gMat);
        b.rotation.y = Math.PI;
        b.position.set(0, ph / 2, -pd / 2 - 0.003);
        root.add(b);
      }
      break;
    }

    case 'person_standing':
    case 'person_presenting':
    case 'person_inspecting':
    case 'person_seated': {
      const pose = item.kind.replace('person_', '') as 'standing' | 'presenting' | 'inspecting' | 'seated';
      root.add(buildPerson(pose, item.personStyle ?? 'accent', primary, accent));
      break;
    }

    case 'person_delta': {
      root.add(buildDeltaCharacter(primary, accent));
      break;
    }

    case 'plant': {
      const potMat = stdMat(primary, 0.65, 0.04);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.46, 20), potMat);
      pot.position.y = 0.23;
      root.add(pot);

      const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.03, 18), stdMat(0x4a3b2c, 0.95, 0));
      soil.position.y = 0.45;
      root.add(soil);

      const stemMat = stdMat(0x5c4734, 0.85, 0);
      const leafMat = stdMat(accent, 0.72, 0.02);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.035, 0.62, 10), stemMat);
      stem.position.y = 0.72;
      root.add(stem);

      const clusters: [number, number, number, number][] = [
        [0, 1.08, 0, 0.22],
        [-0.14, 0.96, 0.11, 0.17],
        [0.15, 0.98, -0.09, 0.18],
        [0.08, 1.16, 0.12, 0.16],
        [-0.1, 1.12, -0.14, 0.15],
        [0.16, 0.86, 0.1, 0.14],
        [-0.16, 0.88, -0.08, 0.14],
      ];
      clusters.forEach(([x, y, z, r]) => {
        const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leafMat);
        leaf.position.set(x, y, z);
        leaf.scale.set(1, 0.88, 1);
        root.add(leaf);
      });
      break;
    }

    case 'brochure_rack': {
      const aluMat = stdMat(primary, 0.3, 0.8);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.03, 0.34), aluMat);
      base.position.y = 0.015;
      root.add(base);

      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.32, 0.04), aluMat);
      spine.position.set(0, 0.67, -0.06);
      spine.rotation.x = 0.14;
      root.add(spine);

      const trayGeo = new THREE.BoxGeometry(0.28, 0.30, 0.04);
      const pageMat = stdMat(0xffffff, 0.65, 0);
      const headerMat = stdMat(accent, 0.5, 0);
      for (let i = 0; i < 3; i++) {
        const y = 0.48 + i * 0.32;
        const z = -0.02 + i * 0.042;
        const tray = new THREE.Mesh(trayGeo, aluMat);
        tray.position.set(0, y, z);
        tray.rotation.x = -0.32;
        root.add(tray);

        const flyer = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.28, 0.018), pageMat);
        flyer.position.set(0, y + 0.03, z + 0.022);
        flyer.rotation.x = -0.32;
        root.add(flyer);

        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.06, 0.02), headerMat);
        stripe.position.set(0, y + 0.12, z + 0.002);
        stripe.rotation.x = -0.32;
        root.add(stripe);
      }
      break;
    }

    case 'stanchion': {
      const chromeMat = stdMat(primary, 0.18, 0.92);
      const beltMat = stdMat(accent, 0.72, 0.05);
      for (const sx of [-0.8, 0.8]) {
        const sBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.035, 20), chromeMat);
        sBase.position.set(sx, 0.0175, 0);
        root.add(sBase);
        const sPost = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.9, 16), chromeMat);
        sPost.position.set(sx, 0.46, 0);
        root.add(sPost);
        const sCap = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.08, 16), chromeMat);
        sCap.position.set(sx, 0.9, 0);
        root.add(sCap);
      }
      const belt = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.055, 0.01), beltMat);
      belt.position.set(0, 0.87, 0);
      root.add(belt);
      break;
    }

    case 'sofa': {
      const fabricMat = stdMat(primary, 0.88, 0.0);
      const legMat = stdMat(accent, 0.35, 0.55);
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.24, 0.78), fabricMat);
      base.position.y = 0.28;
      root.add(base);

      for (const cx of [-0.38, 0.38]) {
        const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.12, 0.64), fabricMat);
        cushion.position.set(cx, 0.44, 0.04);
        root.add(cushion);
      }

      const back = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.42, 0.16), fabricMat);
      back.position.set(0, 0.58, -0.31);
      root.add(back);

      for (const ax of [-0.73, 0.73]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.78), fabricMat);
        arm.position.set(ax, 0.45, 0);
        root.add(arm);
      }

      const legGeo = new THREE.CylinderGeometry(0.022, 0.016, 0.17, 10);
      for (const lx of [-0.7, 0.7]) {
        for (const lz of [-0.3, 0.3]) {
          const leg = new THREE.Mesh(legGeo, legMat);
          leg.position.set(lx, 0.085, lz);
          root.add(leg);
        }
      }
      break;
    }

    case 'spotlight': {
      const darkMat = stdMat(primary, 0.38, 0.75);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 0.028, 20), darkMat);
      base.position.y = 0.014;
      root.add(base);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 1.85, 12), darkMat);
      pole.position.y = 0.94;
      root.add(pole);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.20, 16), darkMat);
      head.position.set(0, 1.88, 0.04);
      head.rotation.x = Math.PI / 2 + 0.38;
      root.add(head);
      const lens = new THREE.Mesh(
        new THREE.CircleGeometry(0.068, 16),
        new THREE.MeshStandardMaterial({
          color: 0xfff7e0,
          emissive: 0xffe4a0,
          emissiveIntensity: 1.8,
          roughness: 0.2,
        })
      );
      lens.position.set(0, 1.84, 0.13);
      lens.rotation.x = 0.38;
      root.add(lens);
      break;
    }

    default:
      break;
  }

  addShadow(root, true, true);
  return root;
}
