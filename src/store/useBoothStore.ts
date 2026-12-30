import { create } from 'zustand';
import {
  BoothConfig,
  CadUnit,
  CameraPresetId,
  DrawerTab,
  GraphicSpec,
  ImportStatus,
  LightingPreset,
  ProjectData,
  PropCatalogEntry,
  PropKind,
  SceneItem,
  SelectionTarget,
  TransformMode,
  UnitSystem,
  Vec3,
  ViewMode,
  WallId,
  defaultGraphic,
} from '../types/scene';

export const PROP_CATALOG: PropCatalogEntry[] = [
  // Tables & Counters
  {
    kind: 'reception_counter',
    category: 'tables',
    name: 'Reception Counter',
    dims: '1.3 × 0.55 × 1.0m',
    defaultColor: '#f7f9fb',
    defaultAccent: '#0f5c75',
    hasGraphic: true,
  },
  {
    kind: 'meeting_table',
    category: 'tables',
    name: 'Meeting Table + 4',
    dims: '1.6 × 0.9 × 0.75m',
    defaultColor: '#ebeef2',
    defaultAccent: '#364152',
  },
  {
    kind: 'cocktail_table',
    category: 'tables',
    name: 'Cocktail Table + 2',
    dims: '0.75Ø × 1.05m',
    defaultColor: '#ffffff',
    defaultAccent: '#2c3540',
  },
  {
    kind: 'plinth',
    category: 'tables',
    name: 'Display Plinth',
    dims: '0.9 × 0.9 × 0.85m',
    defaultColor: '#f4f6f8',
    defaultAccent: '#0f5c75',
  },
  // Banners & Signage
  {
    kind: 'rollup_banner',
    category: 'banners',
    name: 'Roll-Up Banner',
    dims: '0.85 × 2.0m',
    defaultColor: '#0f5c75',
    hasGraphic: true,
  },
  {
    kind: 'lightbox_banner',
    category: 'banners',
    name: 'Backlit Lightbox',
    dims: '1.6 × 2.3m',
    defaultColor: '#13313f',
    hasGraphic: true,
  },
  {
    kind: 'hanging_banner',
    category: 'banners',
    name: 'Hanging Ring Sign',
    dims: '2.6Ø × 0.7m',
    defaultColor: '#0f5c75',
    hasGraphic: true,
    isHanging: true,
  },
  {
    kind: 'tv_stand',
    category: 'banners',
    name: '65" Display TV',
    dims: '1.45 × 1.9m',
    defaultColor: '#1e252e',
    hasGraphic: true,
  },
  {
    kind: 'flag_banner',
    category: 'banners',
    name: 'Feather Flag',
    dims: '0.7 × 2.6m',
    defaultColor: '#0f5c75',
    hasGraphic: true,
  },
  {
    kind: 'partition_wall',
    category: 'banners',
    name: 'Divider Wall',
    dims: '1.8 × 2.2m',
    defaultColor: '#f4f6f8',
    hasGraphic: true,
  },
  // Dummy People
  {
    kind: 'person_standing',
    category: 'people',
    name: 'Standing Visitor',
    dims: '1.72m figure',
    defaultColor: '#d7dde4',
    defaultAccent: '#0f5c75',
  },
  {
    kind: 'person_presenting',
    category: 'people',
    name: 'Presenter',
    dims: '1.76m gesture',
    defaultColor: '#ced6df',
    defaultAccent: '#1b6b84',
  },
  {
    kind: 'person_inspecting',
    category: 'people',
    name: 'Inspecting Guest',
    dims: '1.70m looking',
    defaultColor: '#dfe4ea',
    defaultAccent: '#4a5c6a',
  },
  {
    kind: 'person_seated',
    category: 'people',
    name: 'Seated Person',
    dims: '1.28m seated',
    defaultColor: '#d4dbe2',
    defaultAccent: '#2f6d60',
  },
  {
    kind: 'person_delta',
    category: 'people',
    name: 'Delta Cap Mascot',
    dims: '1.72m cap & blue shirt',
    defaultColor: '#2e3a48',
    defaultAccent: '#0077c8',
  },
  // Extras
  {
    kind: 'sample_machine',
    category: 'extras',
    name: 'Demo CNC Machine',
    dims: '1.45 × 1.1 × 1.85m',
    defaultColor: '#eef1f4',
    defaultAccent: '#0f5c75',
  },
  {
    kind: 'plant',
    category: 'extras',
    name: 'Potted Planter',
    dims: '0.5Ø × 1.25m',
    defaultColor: '#e9ecef',
    defaultAccent: '#3e6f4e',
  },
  {
    kind: 'brochure_rack',
    category: 'extras',
    name: 'Brochure Rack',
    dims: '0.45 × 1.35m',
    defaultColor: '#cbd2d9',
    defaultAccent: '#0f5c75',
  },
  {
    kind: 'stanchion',
    category: 'extras',
    name: 'Belt Stanchions',
    dims: '1.6m span',
    defaultColor: '#bfc6ce',
    defaultAccent: '#1b2633',
  },
  {
    kind: 'sofa',
    category: 'extras',
    name: 'Lounge Sofa',
    dims: '1.6 × 0.78 × 0.78m',
    defaultColor: '#c9d1d9',
    defaultAccent: '#3a424d',
  },
  {
    kind: 'spotlight',
    category: 'extras',
    name: 'Floor Spotlight',
    dims: '0.4Ø × 1.9m',
    defaultColor: '#252c35',
    defaultAccent: '#fff4d8',
  },
];

let uidCounter = 1;
export function createId(prefix = 'obj'): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter.toString(36)}`;
}

/** Generate crisp SVG data URLs so starter booth looks showcase-ready instantly */
function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function makeBackWallGraphic(): string {
  return svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="760" viewBox="0 0 1600 760">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b3040"/>
      <stop offset="55%" stop-color="#0f546b"/>
      <stop offset="100%" stop-color="#176d86"/>
    </linearGradient>
    <linearGradient id="glow" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#5ec6df" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#5ec6df" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="1600" height="760" fill="url(#bg)"/>
  <circle cx="1320" cy="180" r="420" fill="#46b8d4" fill-opacity="0.11"/>
  <circle cx="1160" cy="680" r="320" fill="#8ce2f2" fill-opacity="0.08"/>
  <path d="M980 0 L1600 0 L1600 760 L1240 760 Z" fill="url(#glow)"/>
  <g stroke="rgba(255,255,255,0.08)" stroke-width="1.5">
    <line x1="90" y1="590" x2="1510" y2="590"/>
    <line x1="1040" y1="120" x2="1480" y2="120"/>
    <line x1="1040" y1="120" x2="1040" y2="500"/>
    <rect x="1100" y="185" width="320" height="250" rx="12" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="2"/>
    <circle cx="1260" cy="310" r="76" fill="none" stroke="#6fd2e8" stroke-width="3" stroke-opacity="0.55"/>
    <circle cx="1260" cy="310" r="44" fill="none" stroke="#ffffff" stroke-width="2" stroke-opacity="0.35"/>
    <line x1="1150" y1="310" x2="1370" y2="310" stroke="#6fd2e8" stroke-opacity="0.3"/>
    <line x1="1260" y1="200" x2="1260" y2="420" stroke="#6fd2e8" stroke-opacity="0.3"/>
  </g>
  <rect x="92" y="146" width="54" height="6" rx="3" fill="#6ad2ea"/>
  <text x="92" y="218" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="600" letter-spacing="6" fill="#8adbf0">PRECISION AUTOMATION</text>
  <text x="90" y="340" font-family="system-ui, -apple-system, sans-serif" font-size="112" font-weight="800" letter-spacing="-2" fill="#ffffff">KINETIX M5</text>
  <text x="94" y="408" font-family="system-ui, -apple-system, sans-serif" font-size="31" font-weight="400" fill="rgba(255,255,255,0.82)">Next-generation 5-axis industrial machining cell</text>
  <rect x="94" y="468" width="236" height="54" rx="27" fill="#ffffff"/>
  <text x="212" y="503" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="700" fill="#0d485b">LIVE DEMO · HALL A</text>
  <text x="94" y="655" font-family="monospace" font-size="21" fill="rgba(255,255,255,0.68)">±0.002 mm REPEATABILITY   ·   24,000 RPM SPINDLE   ·   BOOTH 402</text>
</svg>`);
}

function makeLeftWallGraphic(): string {
  return svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="840" height="760" viewBox="0 0 840 760">
  <rect width="840" height="760" fill="#f3f6f8"/>
  <rect x="0" y="0" width="840" height="14" fill="#0f5c75"/>
  <rect x="64" y="96" width="44" height="5" rx="2.5" fill="#0f5c75"/>
  <text x="64" y="156" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="700" letter-spacing="4" fill="#0f5c75">ENGINEERED FOR</text>
  <text x="62" y="232" font-family="system-ui, -apple-system, sans-serif" font-size="72" font-weight="800" letter-spacing="-1.5" fill="#141b24">Throughput</text>
  <text x="62" y="308" font-family="system-ui, -apple-system, sans-serif" font-size="72" font-weight="800" letter-spacing="-1.5" fill="#0f5c75">&amp; Clarity</text>
  <line x1="64" y1="362" x2="776" y2="362" stroke="#d5dce3" stroke-width="2"/>
  <g font-family="system-ui, -apple-system, sans-serif">
    <text x="64" y="446" font-size="52" font-weight="800" fill="#141b24">38%</text>
    <text x="64" y="482" font-size="22" fill="#526071">Faster cycle time</text>
    <text x="340" y="446" font-size="52" font-weight="800" fill="#141b24">0.002</text>
    <text x="340" y="482" font-size="22" fill="#526071">mm positioning</text>
    <text x="612" y="446" font-size="52" font-weight="800" fill="#141b24">24/7</text>
    <text x="612" y="482" font-size="22" fill="#526071">Lights-out ready</text>
  </g>
  <rect x="64" y="560" width="712" height="118" rx="14" fill="#0f5c75"/>
  <text x="104" y="616" font-family="system-ui, -apple-system, sans-serif" font-size="28" font-weight="700" fill="#ffffff">Upload your own wall artwork anytime</text>
  <text x="104" y="652" font-family="system-ui, -apple-system, sans-serif" font-size="19" fill="rgba(255,255,255,0.8)">Click any wall or banner to replace graphics (PNG, JPG, WebP, SVG)</text>
</svg>`);
}

function makeRollupGraphic(): string {
  return svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="510" height="1200" viewBox="0 0 510 1200">
  <defs>
    <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0f5c75"/>
      <stop offset="65%" stop-color="#0a3949"/>
      <stop offset="100%" stop-color="#072833"/>
    </linearGradient>
  </defs>
  <rect width="510" height="1200" fill="url(#rg)"/>
  <circle cx="430" cy="180" r="220" fill="#5ec6df" fill-opacity="0.14"/>
  <rect x="46" y="100" width="60" height="8" rx="4" fill="#6ad2ea"/>
  <text x="46" y="176" font-family="system-ui, sans-serif" font-size="28" font-weight="700" letter-spacing="4" fill="#8adbf0">KINETIX</text>
  <text x="46" y="290" font-family="system-ui, sans-serif" font-size="68" font-weight="800" fill="#ffffff">Built</text>
  <text x="46" y="366" font-family="system-ui, sans-serif" font-size="68" font-weight="800" fill="#ffffff">for Scale.</text>
  <text x="46" y="454" font-family="system-ui, sans-serif" font-size="24" fill="rgba(255,255,255,0.8)">Smart factory modules</text>
  <text x="46" y="490" font-family="system-ui, sans-serif" font-size="24" fill="rgba(255,255,255,0.8)">ready for live STEP</text>
  <text x="46" y="526" font-family="system-ui, sans-serif" font-size="24" fill="rgba(255,255,255,0.8)">&amp; STL inspection.</text>
  <rect x="46" y="660" width="418" height="280" rx="18" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.2)" stroke-width="2"/>
  <circle cx="255" cy="800" r="88" fill="none" stroke="#6ad2ea" stroke-width="5"/>
  <circle cx="255" cy="800" r="52" fill="none" stroke="#ffffff" stroke-width="3" stroke-opacity="0.5"/>
  <text x="255" y="1064" text-anchor="middle" font-family="monospace" font-size="22" font-weight="600" fill="#8adbf0">HALL A · BOOTH 402</text>
  <text x="255" y="1108" text-anchor="middle" font-family="system-ui, sans-serif" font-size="20" fill="rgba(255,255,255,0.72)">kinetix-demo.example</text>
</svg>`);
}

function makeCounterGraphic(): string {
  return svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
  <rect width="800" height="520" fill="#0f5c75"/>
  <rect x="0" y="0" width="800" height="16" fill="#6ad2ea"/>
  <circle cx="710" cy="400" r="210" fill="#ffffff" fill-opacity="0.06"/>
  <text x="400" y="250" text-anchor="middle" font-family="system-ui, sans-serif" font-size="78" font-weight="800" letter-spacing="4" fill="#ffffff">KINETIX</text>
  <text x="400" y="308" text-anchor="middle" font-family="system-ui, sans-serif" font-size="24" font-weight="600" letter-spacing="6" fill="#8adbf0">INFORMATION &amp; DEMOS</text>
</svg>`);
}

function makeTvGraphic(): string {
  return svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
  <rect width="1280" height="720" fill="#0c202c"/>
  <rect x="64" y="64" width="1152" height="592" rx="18" fill="#102d3d" stroke="#22556b" stroke-width="3"/>
  <text x="120" y="156" font-family="monospace" font-size="22" fill="#6ad2ea">LIVE SYSTEM TELEMETRY</text>
  <text x="120" y="232" font-family="system-ui, sans-serif" font-size="56" font-weight="800" fill="#ffffff">M5 Cell Overview</text>
  <g transform="translate(120, 300)">
    <rect width="310" height="170" rx="12" fill="rgba(255,255,255,0.06)"/>
    <text x="32" y="62" font-family="system-ui, sans-serif" font-size="20" fill="#9bc2d1">SPINDLE LOAD</text>
    <text x="32" y="128" font-family="monospace" font-size="58" font-weight="700" fill="#6ad2ea">64%</text>
  </g>
  <g transform="translate(460, 300)">
    <rect width="310" height="170" rx="12" fill="rgba(255,255,255,0.06)"/>
    <text x="32" y="62" font-family="system-ui, sans-serif" font-size="20" fill="#9bc2d1">OUTPUT TODAY</text>
    <text x="32" y="128" font-family="monospace" font-size="58" font-weight="700" fill="#62e0a5">1,284</text>
  </g>
  <g transform="translate(800, 300)">
    <rect width="340" height="170" rx="12" fill="rgba(255,255,255,0.06)"/>
    <text x="32" y="62" font-family="system-ui, sans-serif" font-size="20" fill="#9bc2d1">THERMAL DRIFT</text>
    <text x="32" y="128" font-family="monospace" font-size="58" font-weight="700" fill="#ffffff">0.8µm</text>
  </g>
  <polyline points="120,580 260,545 380,560 540,510 680,535 840,495 1000,520 1140,485" fill="none" stroke="#6ad2ea" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`);
}

function createInitialBooth(): BoothConfig {
  return {
    name: 'Exhibition Booth 402',
    boothNumber: 'J204',
    width: 6,
    length: 3,
    height: 2.8,
    wallThickness: 0.08,
    platformHeight: 0.06,
    floorFinish: 'carpet',
    floorColor: '#cfd5dc',
    trimColor: '#485463',
    showHallContext: true,
    showRulers: true,
    showOverheadTruss: false,
    showFascia: true,
    fasciaHeight: 0.32,
    fasciaGraphic: {
      ...defaultGraphic('#0f5c75'),
      dataUrl: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="120" viewBox="0 0 1200 120">
        <rect width="1200" height="120" fill="#0f5c75"/>
        <text x="600" y="74" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="52" font-weight="800" letter-spacing="6" fill="#ffffff">KINETIX AUTOMATION</text>
      </svg>`),
      fileName: 'fascia-banner.svg',
    },
    walls: {
      north: {
        id: 'north',
        enabled: true,
        innerGraphic: { ...defaultGraphic('#0f546b'), dataUrl: makeBackWallGraphic(), fileName: 'back-wall-demo.svg' },
        outerGraphic: defaultGraphic('#e6eaef'),
      },
      south: {
        id: 'south',
        enabled: false,
        innerGraphic: defaultGraphic('#f4f6f8'),
        outerGraphic: defaultGraphic('#e6eaef'),
      },
      west: {
        id: 'west',
        enabled: true,
        innerGraphic: { ...defaultGraphic('#f3f6f8'), dataUrl: makeLeftWallGraphic(), fileName: 'left-wall-demo.svg' },
        outerGraphic: defaultGraphic('#e6eaef'),
      },
      east: {
        id: 'east',
        enabled: false,
        innerGraphic: defaultGraphic('#f4f6f8'),
        outerGraphic: defaultGraphic('#e6eaef'),
      },
    },
  };
}

function createInitialItems(): SceneItem[] {
  return [
    {
      id: 'item_demo_machine',
      name: 'Kinetix M5 Demo Machine',
      kind: 'sample_machine',
      position: { x: 0.25, y: 0, z: -0.45 },
      rotation: { x: 0, y: 0.22, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
      color: '#eef2f5',
      accentColor: '#0f5c75',
      footprint: { x: 1.45, y: 1.85, z: 1.1 },
    },
    {
      id: 'item_counter',
      name: 'Reception Counter',
      kind: 'reception_counter',
      position: { x: 2.05, y: 0, z: 0.78 },
      rotation: { x: 0, y: -0.25, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
      color: '#f7f9fb',
      accentColor: '#0f5c75',
      graphic: { ...defaultGraphic('#0f5c75'), dataUrl: makeCounterGraphic(), fileName: 'counter-front.svg' },
      footprint: { x: 1.3, y: 1.0, z: 0.55 },
    },
    {
      id: 'item_meeting_table',
      name: 'Meeting Table + 4 Chairs',
      kind: 'meeting_table',
      position: { x: -1.85, y: 0, z: 0.42 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
      color: '#eceff3',
      accentColor: '#364152',
      footprint: { x: 1.65, y: 0.82, z: 1.5 },
    },
    {
      id: 'item_rollup',
      name: 'Roll-Up Banner',
      kind: 'rollup_banner',
      position: { x: -2.42, y: 0, z: -0.95 },
      rotation: { x: 0, y: 0.48, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
      color: '#0f5c75',
      graphic: { ...defaultGraphic('#0f5c75'), dataUrl: makeRollupGraphic(), fileName: 'rollup-demo.svg' },
      footprint: { x: 0.88, y: 2.0, z: 0.35 },
    },
    {
      id: 'item_tv',
      name: '65" Display TV',
      kind: 'tv_stand',
      position: { x: 1.95, y: 0, z: -0.98 },
      rotation: { x: 0, y: -0.45, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
      color: '#1e252e',
      graphic: { ...defaultGraphic('#0c202c'), dataUrl: makeTvGraphic(), fileName: 'telemetry-screen.svg' },
      footprint: { x: 1.45, y: 1.9, z: 0.5 },
    },
    {
      id: 'item_plant_1',
      name: 'Potted Planter',
      kind: 'plant',
      position: { x: -2.55, y: 0, z: 1.12 },
      rotation: { x: 0, y: 0.3, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
      color: '#eaedf0',
      accentColor: '#3f7351',
      footprint: { x: 0.5, y: 1.25, z: 0.5 },
    },
    {
      id: 'item_person_presenter',
      name: 'Presenter',
      kind: 'person_presenting',
      position: { x: -0.58, y: 0, z: 0.32 },
      rotation: { x: 0, y: 0.8, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
      color: '#cfd7e0',
      accentColor: '#0f5c75',
      personStyle: 'accent',
      footprint: { x: 0.52, y: 1.76, z: 0.42 },
    },
    {
      id: 'item_person_guest',
      name: 'Visiting Guest',
      kind: 'person_inspecting',
      position: { x: 0.72, y: 0, z: 0.76 },
      rotation: { x: 0, y: -2.65, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
      color: '#e1e6ec',
      accentColor: '#485a6a',
      personStyle: 'architectural',
      footprint: { x: 0.48, y: 1.7, z: 0.4 },
    },
  ];
}

interface Snapshot {
  booth: BoothConfig;
  items: SceneItem[];
}

function cloneSnapshot(booth: BoothConfig, items: SceneItem[]): Snapshot {
  return {
    booth: JSON.parse(JSON.stringify(booth)) as BoothConfig,
    items: JSON.parse(JSON.stringify(items)) as SceneItem[],
  };
}

export interface CameraRequest {
  preset: CameraPresetId;
  nonce: number;
}

export interface BoothState {
  units: UnitSystem;
  lighting: LightingPreset;
  viewMode: ViewMode;
  transformMode: TransformMode;
  activeTab: DrawerTab;
  drawerOpen: boolean;
  snapGrid: boolean;
  snapAngle: boolean;
  keepGrounded: boolean;
  booth: BoothConfig;
  items: SceneItem[];
  selection: SelectionTarget;
  cameraRequest: CameraRequest | null;
  importStatus: ImportStatus;
  toastMessage: string | null;
  exportModalOpen: boolean;
  outOfBoundsIds: string[];
  historyPast: Snapshot[];
  historyFuture: Snapshot[];

  // Actions
  setUnits: (units: UnitSystem) => void;
  setLighting: (lighting: LightingPreset) => void;
  setViewMode: (mode: ViewMode) => void;
  setTransformMode: (mode: TransformMode) => void;
  setActiveTab: (tab: DrawerTab) => void;
  setDrawerOpen: (open: boolean) => void;
  toggleSnapGrid: () => void;
  toggleSnapAngle: () => void;
  toggleKeepGrounded: () => void;
  requestCamera: (preset: CameraPresetId) => void;
  setSelection: (sel: SelectionTarget) => void;
  setExportModalOpen: (open: boolean) => void;
  setOutOfBoundsIds: (ids: string[]) => void;
  setImportStatus: (status: Partial<ImportStatus>) => void;
  showToast: (msg: string) => void;

  // Booth mutations
  updateBooth: (partial: Partial<BoothConfig>, recordHistory?: boolean) => void;
  toggleWall: (wallId: WallId) => void;
  applyWallPreset: (count: 0 | 1 | 2 | 3 | 4) => void;
  updateWallGraphic: (wallId: WallId, side: 'inner' | 'outer', partial: Partial<GraphicSpec>) => void;
  updateFasciaGraphic: (partial: Partial<GraphicSpec>) => void;
  resetBooth: () => void;

  // Item mutations
  addProp: (kind: PropKind, pos?: Partial<Vec3>) => SceneItem;
  addCadItem: (item: SceneItem) => void;
  updateItem: (id: string, partial: Partial<SceneItem>, recordHistory?: boolean) => void;
  updateItemGraphic: (id: string, partial: Partial<GraphicSpec>) => void;
  updateItemCadUnit: (id: string, unit: CadUnit) => void;
  duplicateItem: (id: string) => void;
  removeItem: (id: string) => void;
  centerItemInBooth: (id: string) => void;
  dropItemToFloor: (id: string) => void;
  placeSelectedOnPlinth: (id: string) => void;

  // History
  pushHistory: () => void;
  undo: () => void;
  redo: () => void;

  // Persistence
  loadProject: (data: ProjectData) => void;
  getProjectData: () => ProjectData;
}

const MAX_HISTORY = 40;
let toastTimer: number | undefined;

export const useBoothStore = create<BoothState>((set, get) => ({
  units: 'm',
  lighting: 'tradeshow',
  viewMode: 'edit',
  transformMode: 'translate',
  activeTab: 'booth',
  drawerOpen: true,
  snapGrid: true,
  snapAngle: true,
  keepGrounded: true,
  booth: createInitialBooth(),
  items: createInitialItems(),
  selection: { type: 'none' },
  cameraRequest: null,
  importStatus: { active: false, label: '', progress: 0, error: null, warning: null },
  toastMessage: null,
  exportModalOpen: false,
  outOfBoundsIds: [],
  historyPast: [],
  historyFuture: [],

  setUnits: (units) => set({ units }),
  setLighting: (lighting) => set({ lighting }),
  setViewMode: (viewMode) =>
    set((s) => ({
      viewMode,
      selection: viewMode === 'gallery' ? { type: 'none' } : s.selection,
      cameraRequest:
        viewMode === 'plan'
          ? { preset: 'top', nonce: Date.now() }
          : viewMode === 'gallery'
            ? { preset: 'eye', nonce: Date.now() }
            : s.cameraRequest,
    })),
  setTransformMode: (transformMode) => set({ transformMode }),
  setActiveTab: (activeTab) => set({ activeTab, drawerOpen: true }),
  setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
  toggleSnapGrid: () => set((s) => ({ snapGrid: !s.snapGrid })),
  toggleSnapAngle: () => set((s) => ({ snapAngle: !s.snapAngle })),
  toggleKeepGrounded: () => set((s) => ({ keepGrounded: !s.keepGrounded })),
  requestCamera: (preset) => set({ cameraRequest: { preset, nonce: Date.now() } }),
  setSelection: (selection) => set({ selection }),
  setExportModalOpen: (exportModalOpen) => set({ exportModalOpen }),
  setOutOfBoundsIds: (outOfBoundsIds) => set({ outOfBoundsIds }),
  setImportStatus: (partial) => set((s) => ({ importStatus: { ...s.importStatus, ...partial } })),
  showToast: (msg) => {
    window.clearTimeout(toastTimer);
    set({ toastMessage: msg });
    toastTimer = window.setTimeout(() => set({ toastMessage: null }), 2600);
  },

  pushHistory: () =>
    set((s) => {
      const snap = cloneSnapshot(s.booth, s.items);
      const past = [...s.historyPast, snap];
      if (past.length > MAX_HISTORY) past.shift();
      return { historyPast: past, historyFuture: [] };
    }),

  undo: () => {
    const s = get();
    if (s.historyPast.length === 0) return;
    const prev = s.historyPast[s.historyPast.length - 1];
    const current = cloneSnapshot(s.booth, s.items);
    set({
      booth: prev.booth,
      items: prev.items,
      historyPast: s.historyPast.slice(0, -1),
      historyFuture: [current, ...s.historyFuture],
      selection: { type: 'none' },
    });
    s.showToast('Undid last change');
  },

  redo: () => {
    const s = get();
    if (s.historyFuture.length === 0) return;
    const next = s.historyFuture[0];
    const current = cloneSnapshot(s.booth, s.items);
    set({
      booth: next.booth,
      items: next.items,
      historyPast: [...s.historyPast, current],
      historyFuture: s.historyFuture.slice(1),
      selection: { type: 'none' },
    });
    s.showToast('Redid change');
  },

  updateBooth: (partial, recordHistory = true) => {
    if (recordHistory) get().pushHistory();
    set((s) => ({ booth: { ...s.booth, ...partial } }));
  },

  toggleWall: (wallId) => {
    get().pushHistory();
    set((s) => ({
      booth: {
        ...s.booth,
        walls: {
          ...s.booth.walls,
          [wallId]: {
            ...s.booth.walls[wallId],
            enabled: !s.booth.walls[wallId].enabled,
          },
        },
      },
    }));
  },

  applyWallPreset: (count) => {
    get().pushHistory();
    set((s) => {
      const mapping: Record<0 | 1 | 2 | 3 | 4, Record<WallId, boolean>> = {
        0: { north: false, south: false, west: false, east: false },
        1: { north: true, south: false, west: false, east: false },
        2: { north: true, south: false, west: true, east: false },
        3: { north: true, south: false, west: true, east: true },
        4: { north: true, south: true, west: true, east: true },
      };
      const flags = mapping[count];
      const nextWalls = { ...s.booth.walls };
      (Object.keys(flags) as WallId[]).forEach((id) => {
        nextWalls[id] = { ...nextWalls[id], enabled: flags[id] };
      });
      return {
        booth: {
          ...s.booth,
          walls: nextWalls,
          showOverheadTruss: count === 0 ? true : s.booth.showOverheadTruss,
        },
        selection: { type: 'none' },
      };
    });
    const labels: Record<0 | 1 | 2 | 3 | 4, string> = {
      0: 'Island Booth (0 Walls + Truss)',
      1: 'Peninsula Booth (1 Wall)',
      2: 'Corner Booth (2 Walls)',
      3: 'Inline Booth (3 Walls)',
      4: 'Enclosed Booth (4 Walls)',
    };
    get().showToast(`Switched to ${labels[count]}`);
  },

  updateWallGraphic: (wallId, side, partial) => {
    get().pushHistory();
    set((s) => {
      const key = side === 'inner' ? 'innerGraphic' : 'outerGraphic';
      return {
        booth: {
          ...s.booth,
          walls: {
            ...s.booth.walls,
            [wallId]: {
              ...s.booth.walls[wallId],
              [key]: { ...s.booth.walls[wallId][key], ...partial },
            },
          },
        },
      };
    });
  },

  updateFasciaGraphic: (partial) => {
    get().pushHistory();
    set((s) => ({
      booth: {
        ...s.booth,
        fasciaGraphic: { ...s.booth.fasciaGraphic, ...partial },
      },
    }));
  },

  resetBooth: () => {
    get().pushHistory();
    set({
      booth: createInitialBooth(),
      items: createInitialItems(),
      selection: { type: 'none' },
      lighting: 'tradeshow',
      cameraRequest: { preset: 'hero', nonce: Date.now() },
    });
    get().showToast('Reset to starter booth');
  },

  addProp: (kind, pos) => {
    get().pushHistory();
    const entry = PROP_CATALOG.find((p) => p.kind === kind);
    const { booth, items } = get();
    const jitter = (items.length % 5) * 0.22 - 0.44;
    const isHanging = entry?.isHanging;
    const minSpan = Math.min(booth.width, booth.length);
    const hangingScale = isHanging && minSpan < 3.2 ? Number((minSpan / 3.05).toFixed(2)) : 1;
    const newItem: SceneItem = {
      id: createId(kind),
      name: entry?.name ?? kind,
      kind,
      position: {
        x: pos?.x ?? (isHanging ? 0 : Math.max(-booth.width / 2 + 0.6, Math.min(booth.width / 2 - 0.6, jitter))),
        y: pos?.y ?? (isHanging ? Math.max(booth.height + 0.68, 3.35) : 0),
        z: pos?.z ?? (isHanging ? 0 : Math.max(-booth.length / 2 + 0.6, Math.min(booth.length / 2 - 0.6, 0.25 + jitter * 0.4))),
      },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: hangingScale, y: hangingScale, z: hangingScale },
      color: entry?.defaultColor ?? '#eef1f4',
      accentColor: entry?.defaultAccent ?? '#0f5c75',
      graphic: entry?.hasGraphic ? defaultGraphic(entry.defaultColor) : undefined,
      personStyle: kind.startsWith('person_') ? 'accent' : undefined,
      customWidth: kind === 'plinth' ? 0.9 : kind === 'partition_wall' ? 1.8 : undefined,
      customHeight: kind === 'plinth' ? 0.85 : kind === 'partition_wall' ? 2.2 : undefined,
      customDepth: kind === 'plinth' ? 0.9 : kind === 'partition_wall' ? 0.08 : undefined,
    };
    set((s) => ({
      items: [...s.items, newItem],
      selection: { type: 'item', itemId: newItem.id },
    }));
    get().showToast(`Added ${newItem.name}`);
    return newItem;
  },

  addCadItem: (item) => {
    get().pushHistory();
    set((s) => ({
      items: [...s.items, item],
      selection: { type: 'item', itemId: item.id },
    }));
  },

  updateItem: (id, partial, recordHistory = false) => {
    if (recordHistory) get().pushHistory();
    set((s) => ({
      items: s.items.map((it) => (it.id === id ? { ...it, ...partial } : it)),
    }));
  },

  updateItemGraphic: (id, partial) => {
    get().pushHistory();
    set((s) => ({
      items: s.items.map((it) =>
        it.id === id
          ? {
              ...it,
              graphic: { ...(it.graphic ?? defaultGraphic(it.color)), ...partial },
            }
          : it
      ),
    }));
  },

  updateItemCadUnit: (id, unit) => {
    get().pushHistory();
    set((s) => ({
      items: s.items.map((it) => {
        if (it.id !== id || !it.cad) return it;
        return {
          ...it,
          cad: { ...it.cad, unit },
        };
      }),
    }));
  },

  duplicateItem: (id) => {
    const s = get();
    const target = s.items.find((it) => it.id === id);
    if (!target) return;
    s.pushHistory();
    const copy: SceneItem = {
      ...(JSON.parse(JSON.stringify(target)) as SceneItem),
      id: createId(target.kind),
      name: `${target.name} Copy`,
      position: {
        x: target.position.x + 0.55,
        y: target.position.y,
        z: target.position.z + 0.35,
      },
    };
    set({
      items: [...s.items, copy],
      selection: { type: 'item', itemId: copy.id },
    });
    s.showToast(`Duplicated ${target.name}`);
  },

  removeItem: (id) => {
    const s = get();
    const target = s.items.find((it) => it.id === id);
    if (!target) return;
    s.pushHistory();
    set({
      items: s.items.filter((it) => it.id !== id),
      selection:
        s.selection.type === 'item' && s.selection.itemId === id ? { type: 'none' } : s.selection,
    });
    s.showToast(`Removed ${target.name}`);
  },

  centerItemInBooth: (id) => {
    get().pushHistory();
    set((s) => ({
      items: s.items.map((it) =>
        it.id === id
          ? {
              ...it,
              position: { x: 0, y: it.kind === 'hanging_banner' ? it.position.y : 0, z: 0 },
            }
          : it
      ),
    }));
    get().showToast('Centered in booth');
  },

  dropItemToFloor: (id) => {
    get().pushHistory();
    set((s) => ({
      items: s.items.map((it) =>
        it.id === id
          ? {
              ...it,
              position: { ...it.position, y: 0 },
            }
          : it
      ),
    }));
    get().showToast('Grounded on booth floor');
  },

  placeSelectedOnPlinth: (id) => {
    const s = get();
    const target = s.items.find((it) => it.id === id);
    if (!target) return;
    s.pushHistory();
    const plinthH = 0.85;
    const plinth: SceneItem = {
      id: createId('plinth'),
      name: 'Display Plinth',
      kind: 'plinth',
      position: { x: target.position.x, y: 0, z: target.position.z },
      rotation: { x: 0, y: target.rotation.y, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
      color: '#f4f6f8',
      accentColor: '#0f5c75',
      customWidth: Math.max(0.8, Math.min(2.2, (target.footprint?.x ?? 0.9) + 0.16)),
      customHeight: plinthH,
      customDepth: Math.max(0.8, Math.min(2.2, (target.footprint?.z ?? 0.9) + 0.16)),
    };
    set({
      items: [
        ...s.items.map((it) =>
          it.id === id ? { ...it, position: { ...it.position, y: plinthH } } : it
        ),
        plinth,
      ],
      selection: { type: 'item', itemId: id },
    });
    s.showToast('Placed on matching plinth');
  },

  loadProject: (data) => {
    set({
      units: data.units ?? 'm',
      lighting: data.lighting ?? 'tradeshow',
      booth: data.booth,
      items: data.items,
      selection: { type: 'none' },
      historyPast: [],
      historyFuture: [],
      cameraRequest: { preset: 'hero', nonce: Date.now() },
    });
  },

  getProjectData: () => {
    const s = get();
    return {
      version: 1,
      updatedAt: Date.now(),
      units: s.units,
      lighting: s.lighting,
      booth: s.booth,
      items: s.items,
    };
  },
}));
