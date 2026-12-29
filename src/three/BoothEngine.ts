import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BoothConfig,
  CameraPresetId,
  LightingPreset,
  SceneItem,
  SelectionTarget,
  TransformMode,
  UnitSystem,
  ViewMode,
} from '../types/scene';
import { buildBoothStructure, disposeGroup } from './boothBuilder';
import { buildPropObject } from './propFactory';
import { getCadObjectInstance } from './cadAssetManager';
import { exportSceneGlb, exportScreenshotPng } from './exporters';

interface EngineCallbacks {
  onSelect: (sel: SelectionTarget) => void;
  onItemTransformStart: () => void;
  onItemTransformChange: (id: string, pos: THREE.Vector3, rot: THREE.Euler, scale: THREE.Vector3) => void;
  onOutOfBoundsChange: (ids: string[]) => void;
  onFootprintMeasured: (id: string, size: { x: number; y: number; z: number }) => void;
}

interface ItemRecord {
  signature: string;
  object: THREE.Group;
  turntable?: boolean;
}

export class BoothEngine {
  private container: HTMLElement;
  private cb: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private perspCamera: THREE.PerspectiveCamera;
  private orthoCamera: THREE.OrthographicCamera;
  private activeCamera: THREE.Camera;
  private orbit: OrbitControls;
  private transform: TransformControls;
  private transformHelper: THREE.Object3D;

  private boothRoot = new THREE.Group();
  private itemsRoot = new THREE.Group();
  private lightRoot = new THREE.Group();
  private wallPickables: THREE.Object3D[] = [];
  private itemMap = new Map<string, ItemRecord>();
  private selectionHelper: THREE.BoxHelper | null = null;
  private wallHighlight: THREE.Mesh | null = null;

  private currentBooth: BoothConfig | null = null;
  private currentViewMode: ViewMode = 'edit';
  private currentSelection: SelectionTarget = { type: 'none' };
  private keepGrounded = true;

  private raycaster = new THREE.Raycaster();
  private pointerDown = new THREE.Vector2();
  private isDraggingGizmo = false;
  private rafId = 0;
  private lastTime = performance.now();
  private disposed = false;

  // Walkthrough state
  private keys = new Set<string>();
  private isLooking = false;
  private lookLast = { x: 0, y: 0 };
  private yaw = 0;
  private pitch = 0;

  // Camera smooth lerp target
  private camAnim: {
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  } = { active: false, pos: new THREE.Vector3(), target: new THREE.Vector3() };

  private lastBoothSig = '';
  private lastLighting: LightingPreset | null = null;

  constructor(container: HTMLElement, cb: EngineCallbacks) {
    this.container = container;
    this.cb = cb;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#e9edf1');

    // Subtle studio environment reflections for brushed steel & aluminum CAD models
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();

    const aspect = Math.max(0.1, container.clientWidth / Math.max(1, container.clientHeight));
    this.perspCamera = new THREE.PerspectiveCamera(42, aspect, 0.08, 220);
    this.perspCamera.position.set(6.4, 4.4, 7.6);

    const frustum = 9;
    this.orthoCamera = new THREE.OrthographicCamera(
      (-frustum * aspect) / 2,
      (frustum * aspect) / 2,
      frustum / 2,
      -frustum / 2,
      0.1,
      100
    );
    this.orthoCamera.position.set(0, 18, 0.01);
    this.orthoCamera.lookAt(0, 0, 0);

    this.activeCamera = this.perspCamera;

    this.orbit = new OrbitControls(this.perspCamera, this.renderer.domElement);
    this.orbit.enableDamping = true;
    this.orbit.dampingFactor = 0.07;
    this.orbit.target.set(0, 1.05, 0);
    this.orbit.maxPolarAngle = Math.PI * 0.495;
    this.orbit.minDistance = 1.2;
    this.orbit.maxDistance = 38;
    this.orbit.update();

    this.transform = new TransformControls(this.perspCamera, this.renderer.domElement);
    this.transform.setSize(0.78);
    this.transformHelper = this.transform.getHelper();
    this.scene.add(this.transformHelper);

    this.transform.addEventListener('dragging-changed', (ev) => {
      const dragging = Boolean(ev.value);
      this.isDraggingGizmo = dragging;
      this.orbit.enabled = !dragging && this.currentViewMode !== 'gallery';
      if (dragging) {
        this.cb.onItemTransformStart();
      }
    });

    this.transform.addEventListener('objectChange', () => {
      const obj = this.transform.object;
      if (!obj || !obj.userData.itemId) return;
      if (this.keepGrounded && this.transform.mode === 'translate' && obj.userData.kind !== 'hanging_banner') {
        const floorY = this.currentBooth?.platformHeight ?? 0;
        if (obj.position.y < floorY) obj.position.y = floorY;
      }
      const floorY = this.currentBooth?.platformHeight ?? 0;
      const relPos = obj.position.clone();
      relPos.y -= floorY;
      this.cb.onItemTransformChange(obj.userData.itemId, relPos, obj.rotation.clone(), obj.scale.clone());
      this.updateSelectionHelper();
      this.checkOutOfBounds();
    });

    this.scene.add(this.lightRoot);
    this.scene.add(this.boothRoot);
    this.scene.add(this.itemsRoot);

    this.applyLighting('tradeshow');
    this.bindEvents();
    this.animate();
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    const aspect = w / h;

    this.renderer.setSize(w, h);
    this.perspCamera.aspect = aspect;
    this.perspCamera.updateProjectionMatrix();

    const frustum = this.computePlanFrustum();
    this.orthoCamera.left = (-frustum * aspect) / 2;
    this.orthoCamera.right = (frustum * aspect) / 2;
    this.orthoCamera.top = frustum / 2;
    this.orthoCamera.bottom = -frustum / 2;
    this.orthoCamera.updateProjectionMatrix();
  };

  private computePlanFrustum(): number {
    const bw = this.currentBooth?.width ?? 6;
    const bl = this.currentBooth?.length ?? 3;
    return Math.max(bw * 1.15, bl * 1.65, 6.8) + 2.2;
  }

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDown.set(e.clientX, e.clientY);
    this.camAnim.active = false;
    if (this.currentViewMode === 'gallery') {
      this.isLooking = true;
      this.lookLast = { x: e.clientX, y: e.clientY };
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (this.currentViewMode === 'gallery' && this.isLooking) {
      const dx = e.clientX - this.lookLast.x;
      const dy = e.clientY - this.lookLast.y;
      this.lookLast = { x: e.clientX, y: e.clientY };
      this.yaw -= dx * 0.0042;
      this.pitch = Math.max(-0.85, Math.min(0.85, this.pitch - dy * 0.0042));
      this.applyWalkthroughOrientation();
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    this.isLooking = false;
    if (this.currentViewMode === 'gallery' || this.isDraggingGizmo) return;

    const moved = Math.hypot(e.clientX - this.pointerDown.x, e.clientY - this.pointerDown.y);
    if (moved > 5) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );

    this.raycaster.setFromCamera(ndc, this.activeCamera);

    // First test items
    const itemRoots = Array.from(this.itemMap.values()).map((r) => r.object);
    const itemHits = this.raycaster.intersectObjects(itemRoots, true);
    if (itemHits.length > 0) {
      let node: THREE.Object3D | null = itemHits[0].object;
      while (node && !node.userData.itemId) {
        node = node.parent;
      }
      if (node?.userData.itemId) {
        this.cb.onSelect({ type: 'item', itemId: node.userData.itemId });
        return;
      }
    }

    // Next test walls
    const wallHits = this.raycaster.intersectObjects(this.wallPickables, false);
    if (wallHits.length > 0) {
      const ud = wallHits[0].object.userData;
      if (ud?.wallId && ud?.side) {
        this.cb.onSelect({ type: 'wall', wallId: ud.wallId, side: ud.side });
        return;
      }
    }

    this.cb.onSelect({ type: 'none' });
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    this.keys.add(e.key.toLowerCase());
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };

  private applyWalkthroughOrientation() {
    const euler = new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ');
    this.perspCamera.quaternion.setFromEuler(euler);
  }

  public applyLighting(preset: LightingPreset) {
    if (this.lastLighting === preset) return;
    this.lastLighting = preset;

    while (this.lightRoot.children.length > 0) {
      this.lightRoot.remove(this.lightRoot.children[0]);
    }

    if (preset === 'gallery') {
      this.scene.background = new THREE.Color('#dfe3e8');
      this.scene.fog = new THREE.Fog('#dfe3e8', 24, 58);
      this.renderer.toneMappingExposure = 0.98;
      this.scene.environmentIntensity = 0.38;

      const hemi = new THREE.HemisphereLight(0xfff5e8, 0x7c8590, 0.72);
      this.lightRoot.add(hemi);

      const key = new THREE.DirectionalLight(0xffe7c2, 1.9);
      key.position.set(5, 9.5, 6);
      key.castShadow = true;
      this.setupShadow(key);
      this.lightRoot.add(key);

      const rim = new THREE.DirectionalLight(0xbcd8f5, 0.6);
      rim.position.set(-7, 5, -5);
      this.lightRoot.add(rim);
    } else if (preset === 'daylight') {
      this.scene.background = new THREE.Color('#eef2f6');
      this.scene.fog = new THREE.Fog('#eef2f6', 32, 72);
      this.renderer.toneMappingExposure = 1.08;
      this.scene.environmentIntensity = 0.62;

      const hemi = new THREE.HemisphereLight(0xffffff, 0xd4dbe3, 1.1);
      this.lightRoot.add(hemi);

      const sun = new THREE.DirectionalLight(0xfffcf5, 1.75);
      sun.position.set(8, 12, 9);
      sun.castShadow = true;
      this.setupShadow(sun);
      this.lightRoot.add(sun);

      const fill = new THREE.DirectionalLight(0xd9eafc, 0.65);
      fill.position.set(-8, 6, -6);
      this.lightRoot.add(fill);
    } else {
      // Bright Trade Show Hall (default)
      this.scene.background = new THREE.Color('#e8edf2');
      this.scene.fog = new THREE.Fog('#e8edf2', 28, 64);
      this.renderer.toneMappingExposure = 1.05;
      this.scene.environmentIntensity = 0.56;

      const hemi = new THREE.HemisphereLight(0xffffff, 0xc9d1da, 0.95);
      this.lightRoot.add(hemi);

      const key = new THREE.DirectionalLight(0xfffaf0, 1.65);
      key.position.set(6.5, 10, 7.5);
      key.castShadow = true;
      this.setupShadow(key);
      this.lightRoot.add(key);

      const fill = new THREE.DirectionalLight(0xcde2f7, 0.62);
      fill.position.set(-6, 5.5, 4);
      this.lightRoot.add(fill);

      const back = new THREE.DirectionalLight(0xffffff, 0.45);
      back.position.set(-3, 7, -8);
      this.lightRoot.add(back);
    }
  }

  private setupShadow(light: THREE.DirectionalLight) {
    light.shadow.mapSize.width = 2048;
    light.shadow.mapSize.height = 2048;
    light.shadow.camera.near = 1;
    light.shadow.camera.far = 36;
    const d = 10;
    light.shadow.camera.left = -d;
    light.shadow.camera.right = d;
    light.shadow.camera.top = d;
    light.shadow.camera.bottom = -d;
    light.shadow.bias = -0.0005;
    light.shadow.normalBias = 0.02;
  }

  public syncBooth(booth: BoothConfig, units: UnitSystem) {
    this.currentBooth = booth;
    const sig = JSON.stringify({ booth, units });
    if (sig === this.lastBoothSig) return;
    this.lastBoothSig = sig;

    while (this.boothRoot.children.length > 0) {
      const child = this.boothRoot.children[0];
      if ((child as THREE.Group).isGroup) disposeGroup(child as THREE.Group);
      this.boothRoot.remove(child);
    }

    const { boothGroup, wallPickables } = buildBoothStructure(booth, units);
    this.boothRoot.add(boothGroup);
    this.wallPickables = wallPickables;
    this.updateWallHighlight();
    this.checkOutOfBounds();
  }

  public syncItems(items: SceneItem[]) {
    const floorY = this.currentBooth?.platformHeight ?? 0;
    const presentIds = new Set(items.map((it) => it.id));

    // Remove deleted items
    for (const [id, rec] of this.itemMap.entries()) {
      if (!presentIds.has(id)) {
        if (this.transform.object === rec.object) this.transform.detach();
        disposeGroup(rec.object);
        this.itemsRoot.remove(rec.object);
        this.itemMap.delete(id);
      }
    }

    for (const item of items) {
      const visualSig = JSON.stringify({
        kind: item.kind,
        color: item.color,
        accentColor: item.accentColor,
        personStyle: item.personStyle,
        graphic: item.graphic,
        customWidth: item.customWidth,
        customHeight: item.customHeight,
        customDepth: item.customDepth,
        cad: item.cad
          ? {
              assetId: item.cad.assetId,
              unit: item.cad.unit,
              finish: item.cad.finish,
              customColor: item.cad.customColor,
            }
          : null,
      });

      const existing = this.itemMap.get(item.id);
      if (!existing || existing.signature !== visualSig) {
        if (existing) {
          if (this.transform.object === existing.object) this.transform.detach();
          disposeGroup(existing.object);
          this.itemsRoot.remove(existing.object);
          this.itemMap.delete(item.id);
        }

        if (item.kind === 'cad_machine' && item.cad) {
          const placeholder = new THREE.Group();
          placeholder.userData.itemId = item.id;
          placeholder.userData.kind = item.kind;
          placeholder.position.set(item.position.x, item.position.y + floorY, item.position.z);
          placeholder.rotation.set(item.rotation.x, item.rotation.y, item.rotation.z);
          placeholder.scale.set(item.scale.x, item.scale.y, item.scale.z);
          this.itemsRoot.add(placeholder);
          this.itemMap.set(item.id, {
            signature: visualSig,
            object: placeholder,
            turntable: item.cad.turntable,
          });

          const cadCopy = { ...item.cad };
          getCadObjectInstance(cadCopy).then((cadGroup) => {
            if (this.disposed || !cadGroup) return;
            const current = this.itemMap.get(item.id);
            if (!current || current.object !== placeholder) return;
            placeholder.add(cadGroup);
            this.measureAndReportFootprint(item.id, placeholder);
            if (this.currentSelection.type === 'item' && this.currentSelection.itemId === item.id) {
              this.applySelection(this.currentSelection);
            }
            this.checkOutOfBounds();
          });
        } else {
          const group = buildPropObject(item);
          group.userData.itemId = item.id;
          group.userData.kind = item.kind;
          group.position.set(item.position.x, item.position.y + floorY, item.position.z);
          group.rotation.set(item.rotation.x, item.rotation.y, item.rotation.z);
          group.scale.set(item.scale.x, item.scale.y, item.scale.z);
          this.itemsRoot.add(group);
          this.itemMap.set(item.id, {
            signature: visualSig,
            object: group,
          });
          this.measureAndReportFootprint(item.id, group);
        }
      } else {
        existing.turntable = item.cad?.turntable ?? false;
        // Skip overwriting object currently dragged by TransformControls
        if (!(this.isDraggingGizmo && this.transform.object === existing.object)) {
          existing.object.position.set(item.position.x, item.position.y + floorY, item.position.z);
          existing.object.rotation.set(item.rotation.x, item.rotation.y, item.rotation.z);
          existing.object.scale.set(item.scale.x, item.scale.y, item.scale.z);
        }
        existing.object.visible = item.visible !== false;
      }
    }

    this.applySelection(this.currentSelection);
    this.checkOutOfBounds();
  }

  private measureAndReportFootprint(id: string, obj: THREE.Object3D) {
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    if (box.isEmpty()) return;
    const size = new THREE.Vector3();
    box.getSize(size);
    this.cb.onFootprintMeasured(id, {
      x: Number(size.x.toFixed(2)),
      y: Number(size.y.toFixed(2)),
      z: Number(size.z.toFixed(2)),
    });
  }

  public applySelection(sel: SelectionTarget) {
    this.currentSelection = sel;

    if (this.selectionHelper) {
      this.scene.remove(this.selectionHelper);
      this.selectionHelper.dispose();
      this.selectionHelper = null;
    }

    if (this.currentViewMode === 'gallery') {
      this.transform.detach();
      this.updateWallHighlight();
      return;
    }

    if (sel.type === 'item') {
      const rec = this.itemMap.get(sel.itemId);
      if (rec) {
        this.transform.attach(rec.object);
        this.selectionHelper = new THREE.BoxHelper(rec.object, 0x0f5c75);
        this.scene.add(this.selectionHelper);
      } else {
        this.transform.detach();
      }
    } else {
      this.transform.detach();
    }

    this.updateWallHighlight();
  }

  private updateWallHighlight() {
    if (this.wallHighlight) {
      this.scene.remove(this.wallHighlight);
      this.wallHighlight.geometry.dispose();
      (this.wallHighlight.material as THREE.Material).dispose();
      this.wallHighlight = null;
    }
    if (this.currentSelection.type !== 'wall' || !this.currentBooth || this.currentViewMode === 'gallery') {
      return;
    }
    const { wallId, side } = this.currentSelection;
    const target = this.wallPickables.find(
      (p) => p.userData.wallId === wallId && p.userData.side === side
    ) as THREE.Mesh | undefined;
    if (!target) return;

    const geom = (target.geometry as THREE.PlaneGeometry).clone();
    const edges = new THREE.EdgesGeometry(geom);
    geom.dispose();
    const frame = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0x0f5c75, linewidth: 2 })
    );
    target.updateMatrixWorld(true);
    frame.applyMatrix4(target.matrixWorld);
    frame.position.addScaledVector(target.getWorldDirection(new THREE.Vector3()), 0.015);
    this.wallHighlight = frame as unknown as THREE.Mesh;
    this.scene.add(frame);
  }

  private updateSelectionHelper() {
    if (this.selectionHelper) {
      this.selectionHelper.update();
    }
  }

  public setTransformOptions(mode: TransformMode, snapGrid: boolean, snapAngle: boolean, keepGrounded: boolean) {
    this.keepGrounded = keepGrounded;
    this.transform.setMode(mode);
    this.transform.setTranslationSnap(snapGrid ? 0.1 : null);
    this.transform.setRotationSnap(snapAngle ? THREE.MathUtils.degToRad(15) : null);
    this.transform.setScaleSnap(snapGrid ? 0.05 : null);
  }

  public setViewMode(mode: ViewMode) {
    if (this.currentViewMode === mode) return;
    this.currentViewMode = mode;

    if (mode === 'plan') {
      this.handleResize();
      this.activeCamera = this.orthoCamera;
      this.transform.camera = this.orthoCamera;
      this.orbit.object = this.orthoCamera;
      this.orbit.enableRotate = false;
      this.orbit.enabled = true;
      this.orthoCamera.position.set(0, 18, 0.01);
      this.orthoCamera.lookAt(0, 0, 0);
      this.orbit.target.set(0, 0, 0);
      this.orbit.update();
      this.transform.showY = false;
    } else if (mode === 'gallery') {
      this.activeCamera = this.perspCamera;
      this.transform.camera = this.perspCamera;
      this.transform.detach();
      this.orbit.enabled = false;
      const bl = this.currentBooth?.length ?? 3;
      const eyeY = (this.currentBooth?.platformHeight ?? 0) + 1.62;
      this.perspCamera.position.set(0, eyeY, bl / 2 + 2.4);
      this.yaw = 0;
      this.pitch = -0.05;
      this.applyWalkthroughOrientation();
      this.updateWallHighlight();
    } else {
      this.activeCamera = this.perspCamera;
      this.transform.camera = this.perspCamera;
      this.orbit.object = this.perspCamera;
      this.orbit.enableRotate = true;
      this.orbit.enabled = true;
      this.transform.showY = true;
      this.goToCameraPreset('hero');
      this.applySelection(this.currentSelection);
    }
  }

  public goToCameraPreset(preset: CameraPresetId) {
    const bw = this.currentBooth?.width ?? 6;
    const bl = this.currentBooth?.length ?? 3;
    const bh = this.currentBooth?.height ?? 2.8;
    const span = Math.max(bw, bl, 4.5);

    if (preset === 'top') {
      this.handleResize();
      this.orthoCamera.position.set(0, 18, 0.01);
      this.orbit.target.set(0, 0, 0);
      this.orthoCamera.lookAt(0, 0, 0);
      this.orbit.update();
      return;
    }

    if (preset === 'eye') {
      const eyeY = (this.currentBooth?.platformHeight ?? 0) + 1.62;
      this.camAnim = {
        active: true,
        pos: new THREE.Vector3(0, eyeY, bl / 2 + 2.2),
        target: new THREE.Vector3(0, eyeY - 0.15, -bl * 0.25),
      };
      this.yaw = 0;
      this.pitch = -0.05;
      return;
    }

    const targets: Record<Exclude<CameraPresetId, 'top' | 'eye'>, { pos: [number, number, number]; t: [number, number, number] }> = {
      hero: { pos: [span * 0.96, bh * 1.48, span * 1.15], t: [0, bh * 0.36, 0] },
      front: { pos: [0, bh * 0.9, span * 1.42], t: [0, bh * 0.42, 0] },
      left: { pos: [-span * 1.32, bh * 1.05, span * 0.52], t: [0, bh * 0.4, 0] },
      right: { pos: [span * 1.32, bh * 1.05, span * 0.52], t: [0, bh * 0.4, 0] },
    };

    const spec = targets[preset];
    this.camAnim = {
      active: true,
      pos: new THREE.Vector3(...spec.pos),
      target: new THREE.Vector3(...spec.t),
    };
  }

  private checkOutOfBounds() {
    if (!this.currentBooth) return;
    const hw = this.currentBooth.width / 2 + 0.08;
    const hl = this.currentBooth.length / 2 + 0.08;
    const oob: string[] = [];

    for (const [id, rec] of this.itemMap.entries()) {
      rec.object.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(rec.object);
      if (box.isEmpty()) continue;
      if (box.min.x < -hw || box.max.x > hw || box.min.z < -hl || box.max.z > hl) {
        oob.push(id);
      }
    }
    this.cb.onOutOfBoundsChange(oob);
  }

  public capturePng(hideHelpers = true) {
    const prevGizmo = this.transformHelper.visible;
    const prevSel = this.selectionHelper?.visible ?? false;
    if (hideHelpers) {
      this.transformHelper.visible = false;
      if (this.selectionHelper) this.selectionHelper.visible = false;
    }
    this.renderer.render(this.scene, this.activeCamera);
    exportScreenshotPng(this.renderer.domElement, `${this.currentBooth?.name.replace(/\s+/g, '-').toLowerCase() || 'booth'}.png`);
    if (hideHelpers) {
      this.transformHelper.visible = prevGizmo;
      if (this.selectionHelper) this.selectionHelper.visible = prevSel;
    }
  }

  public async exportGlb(): Promise<void> {
    const exportGroup = new THREE.Group();
    exportGroup.add(this.boothRoot.clone(true));
    exportGroup.add(this.itemsRoot.clone(true));
    await exportSceneGlb(
      exportGroup,
      `${this.currentBooth?.name.replace(/\s+/g, '-').toLowerCase() || 'booth'}.glb`
    );
  }

  private animate = () => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.animate);

    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    // Gentle turntable rotation for CAD demo machines with turntable enabled
    for (const rec of this.itemMap.values()) {
      if (rec.turntable && !(this.isDraggingGizmo && this.transform.object === rec.object)) {
        rec.object.rotation.y += dt * 0.45;
      }
    }

    if (this.currentViewMode === 'gallery') {
      const speed = 3.2 * dt;
      const forward = new THREE.Vector3();
      this.perspCamera.getWorldDirection(forward);
      forward.y = 0;
      forward.normalize();
      const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

      if (this.keys.has('w') || this.keys.has('arrowup')) this.perspCamera.position.addScaledVector(forward, speed);
      if (this.keys.has('s') || this.keys.has('arrowdown')) this.perspCamera.position.addScaledVector(forward, -speed);
      if (this.keys.has('a') || this.keys.has('arrowleft')) this.perspCamera.position.addScaledVector(right, -speed);
      if (this.keys.has('d') || this.keys.has('arrowright')) this.perspCamera.position.addScaledVector(right, speed);

      const eyeY = (this.currentBooth?.platformHeight ?? 0) + 1.62;
      this.perspCamera.position.y = eyeY;
    } else if (this.camAnim.active) {
      this.perspCamera.position.lerp(this.camAnim.pos, 0.1);
      this.orbit.target.lerp(this.camAnim.target, 0.1);
      if (
        this.perspCamera.position.distanceTo(this.camAnim.pos) < 0.03 &&
        this.orbit.target.distanceTo(this.camAnim.target) < 0.03
      ) {
        this.camAnim.active = false;
      }
      this.orbit.update();
    } else {
      this.orbit.update();
    }

    this.renderer.render(this.scene, this.activeCamera);
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);

    this.orbit.dispose();
    this.transform.dispose();
    disposeGroup(this.boothRoot);
    disposeGroup(this.itemsRoot);
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
