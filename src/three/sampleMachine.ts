import * as THREE from 'three';

/**
 * Builds a high-detail procedural industrial 5-axis CNC / demo automation cell
 * with its bottom resting cleanly at Y = 0.
 */
export function buildSampleMachine(primaryColor = '#eef2f5', accentColor = '#0f5c75'): THREE.Group {
  const root = new THREE.Group();
  root.name = 'sample_machine';

  const bodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(primaryColor),
    roughness: 0.36,
    metalness: 0.18,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x26303b,
    roughness: 0.44,
    metalness: 0.65,
  });
  const brushedSteelMat = new THREE.MeshStandardMaterial({
    color: 0xc2cbd4,
    roughness: 0.25,
    metalness: 0.88,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentColor),
    roughness: 0.32,
    metalness: 0.28,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9eef5,
    transparent: true,
    opacity: 0.26,
    roughness: 0.08,
    metalness: 0.05,
    depthWrite: false,
  });
  const ledGreenMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  // 4 leveling feet
  const footGeo = new THREE.CylinderGeometry(0.055, 0.068, 0.06, 16);
  for (const fx of [-0.58, 0.58]) {
    for (const fz of [-0.38, 0.38]) {
      const foot = new THREE.Mesh(footGeo, darkMetalMat);
      foot.position.set(fx, 0.03, fz);
      foot.castShadow = true;
      foot.receiveShadow = true;
      root.add(foot);
    }
  }

  // Base cabinet
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.62, 0.96), darkMetalMat);
  base.position.set(0, 0.37, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  root.add(base);

  // Accent plinth skirt stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.40, 0.065, 0.98), accentMat);
  stripe.position.set(0, 0.65, 0);
  root.add(stripe);

  // Front service access doors (recessed panels)
  for (const dx of [-0.34, 0.34]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.025), bodyMat);
    door.position.set(dx, 0.35, 0.485);
    door.castShadow = true;
    root.add(door);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.018, 0.028), brushedSteelMat);
    handle.position.set(dx > 0 ? dx - 0.17 : dx + 0.17, 0.46, 0.505);
    root.add(handle);
  }

  // Upper enclosure shell — back, left, right, top header
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.06, 0.14), bodyMat);
  backWall.position.set(0, 1.21, -0.41);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  root.add(backWall);

  const sideGeo = new THREE.BoxGeometry(0.12, 1.06, 0.96);
  const leftSide = new THREE.Mesh(sideGeo, bodyMat);
  leftSide.position.set(-0.63, 1.21, 0);
  leftSide.castShadow = true;
  root.add(leftSide);

  const rightSide = new THREE.Mesh(sideGeo, bodyMat);
  rightSide.position.set(0.63, 1.21, 0);
  rightSide.castShadow = true;
  root.add(rightSide);

  // Side accent trim vertical bars
  const vTrimGeo = new THREE.BoxGeometry(0.03, 1.06, 0.035);
  const lt = new THREE.Mesh(vTrimGeo, accentMat);
  lt.position.set(-0.695, 1.21, 0.47);
  root.add(lt);
  const rt = new THREE.Mesh(vTrimGeo, accentMat);
  rt.position.set(0.695, 1.21, 0.47);
  root.add(rt);

  // Canopy top cap
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 1.0), bodyMat);
  roof.position.set(0, 1.76, 0);
  roof.castShadow = true;
  roof.receiveShadow = true;
  root.add(roof);

  const roofFascia = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.075, 0.04), accentMat);
  roofFascia.position.set(0, 1.76, 0.5);
  root.add(roofFascia);

  // Front sliding safety glass window
  const windowFrameTop = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.05, 0.04), darkMetalMat);
  windowFrameTop.position.set(0, 1.66, 0.46);
  root.add(windowFrameTop);

  const windowPane = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.94, 0.018), glassMat);
  windowPane.position.set(0, 1.16, 0.455);
  root.add(windowPane);

  // Vertical door handle bar on glass
  const doorHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.38, 12), brushedSteelMat);
  doorHandle.position.set(0.08, 1.16, 0.49);
  root.add(doorHandle);

  // Interior work chamber bed & T-slot table
  const chamberFloor = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.06, 0.72), brushedSteelMat);
  chamberFloor.position.set(0, 0.71, -0.02);
  root.add(chamberFloor);

  // Workpiece fixture & machined aluminum block inside
  const chuck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.11, 24), darkMetalMat);
  chuck.position.set(0, 0.79, 0.02);
  root.add(chuck);

  const partBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.22), brushedSteelMat);
  partBase.position.set(0, 0.9, 0.02);
  root.add(partBase);

  const partRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 12, 24), accentMat);
  partRing.position.set(0, 0.98, 0.02);
  partRing.rotation.x = Math.PI / 2;
  root.add(partRing);

  // Interior gantry rail & Z-axis spindle head
  const rail = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.09, 0.11), brushedSteelMat);
  rail.position.set(0, 1.48, -0.14);
  root.add(rail);

  const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.24), darkMetalMat);
  carriage.position.set(0, 1.4, -0.01);
  root.add(carriage);

  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.048, 0.26, 20), brushedSteelMat);
  spindle.position.set(0, 1.19, 0.02);
  root.add(spindle);

  const bit = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.09, 12), darkMetalMat);
  bit.position.set(0, 1.03, 0.02);
  bit.rotation.x = Math.PI;
  root.add(bit);

  // Interior work LED bar
  const innerLightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe6f6ff,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  const ledBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.022, 0.03), innerLightMat);
  ledBar.position.set(0, 1.64, 0.15);
  root.add(ledBar);

  // Right-side articulated HMI operator control arm & panel
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.055), darkMetalMat);
  arm.position.set(0.79, 1.38, 0.26);
  arm.rotation.y = -0.35;
  root.add(arm);

  const panelGroup = new THREE.Group();
  panelGroup.position.set(0.92, 1.34, 0.34);
  panelGroup.rotation.y = -0.38;

  const panelBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.055), darkMetalMat);
  panelBody.castShadow = true;
  panelGroup.add(panelBody);

  // Crisp HMI screen canvas
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 256;
  screenCanvas.height = 192;
  const ctx = screenCanvas.getContext('2d')!;
  ctx.fillStyle = '#0d2230';
  ctx.fillRect(0, 0, 256, 192);
  ctx.fillStyle = '#153a50';
  ctx.fillRect(14, 14, 228, 36);
  ctx.fillStyle = '#73d8ee';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('KINETIX M5 READY', 24, 38);
  ctx.fillStyle = '#68e3a8';
  ctx.font = 'bold 28px monospace';
  ctx.fillText('X 124.50', 22, 92);
  ctx.fillText('Y  88.20', 22, 128);
  ctx.fillText('Z  14.05', 22, 164);
  ctx.fillStyle = accentColor;
  ctx.fillRect(184, 70, 56, 98);
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.26, 0.195),
    new THREE.MeshStandardMaterial({
      map: screenTex,
      emissiveMap: screenTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    })
  );
  screen.position.set(0, 0.06, 0.029);
  panelGroup.add(screen);

  // Emergency Stop button
  const eStopBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.06, 0.012),
    new THREE.MeshStandardMaterial({ color: 0xf0b400, roughness: 0.4 })
  );
  eStopBase.position.set(0.09, -0.11, 0.03);
  panelGroup.add(eStopBase);
  const eStopCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.018, 0.022, 16),
    new THREE.MeshStandardMaterial({ color: 0xd93025, roughness: 0.3 })
  );
  eStopCap.rotation.x = Math.PI / 2;
  eStopCap.position.set(0.09, -0.11, 0.044);
  panelGroup.add(eStopCap);

  root.add(panelGroup);

  // Status signal tower lamp on roof
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 10), brushedSteelMat);
  pole.position.set(0.56, 1.92, -0.25);
  root.add(pole);

  const stackOff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.026, 0.045, 16),
    new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.3 })
  );
  stackOff.position.set(0.56, 2.04, -0.25);
  root.add(stackOff);

  const stackGreen = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.055, 16), ledGreenMat);
  stackGreen.position.set(0.56, 2.09, -0.25);
  root.add(stackGreen);

  return root;
}
