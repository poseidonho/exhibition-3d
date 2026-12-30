export type UnitSystem = 'm' | 'ft';
export type WallId = 'north' | 'south' | 'west' | 'east';
export type ViewMode = 'edit' | 'plan' | 'gallery';
export type TransformMode = 'translate' | 'rotate' | 'scale';
export type LightingPreset = 'tradeshow' | 'gallery' | 'daylight';
export type FloorFinish = 'carpet' | 'concrete' | 'wood' | 'tile';
export type ImageFit = 'cover' | 'contain' | 'stretch';
export type CadUnit = 'mm' | 'cm' | 'm' | 'in';
export type CadFinish = 'original' | 'steel' | 'aluminum' | 'matte_dark' | 'powder_white' | 'safety_yellow' | 'accent';
export type DrawerTab = 'booth' | 'graphics' | 'cad' | 'props';

export type CameraPresetId = 'hero' | 'front' | 'left' | 'right' | 'top' | 'eye';

export interface GraphicSpec {
  dataUrl: string | null; // uploaded image or generated data URL
  fileName?: string;
  fit: ImageFit;
  scale: number; // 0.25 - 4
  offsetX: number; // -1 - 1
  offsetY: number; // -1 - 1
  flipX?: boolean;
  gloss?: number; // 0 (matte) - 1 (satin)
  bgColor: string;
}

export interface WallConfig {
  id: WallId;
  enabled: boolean;
  innerGraphic: GraphicSpec;
  outerGraphic: GraphicSpec;
}

export interface BoothConfig {
  name: string;
  boothNumber: string;
  width: number; // meters (X)
  length: number; // meters (Z)
  height: number; // meters (Y)
  wallThickness: number; // meters
  platformHeight: number; // meters (0 - 0.18)
  floorFinish: FloorFinish;
  floorColor: string;
  trimColor: string;
  showHallContext: boolean;
  showRulers: boolean;
  showOverheadTruss: boolean;
  showFascia: boolean;
  fasciaHeight: number; // meters (0.2 - 0.6)
  fasciaGraphic: GraphicSpec;
  walls: Record<WallId, WallConfig>;
}

export type PropKind =
  | 'sample_machine'
  | 'cad_machine'
  | 'reception_counter'
  | 'meeting_table'
  | 'cocktail_table'
  | 'plinth'
  | 'rollup_banner'
  | 'lightbox_banner'
  | 'flag_banner'
  | 'hanging_banner'
  | 'tv_stand'
  | 'partition_wall'
  | 'person_standing'
  | 'person_presenting'
  | 'person_inspecting'
  | 'person_seated'
  | 'person_delta'
  | 'plant'
  | 'brochure_rack'
  | 'stanchion'
  | 'sofa'
  | 'spotlight';

export type PersonStyle = 'architectural' | 'frosted' | 'accent';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface CadMetadata {
  assetId: string; // key in IndexedDB & runtime mesh cache
  fileName: string;
  format: 'step' | 'stl' | 'glb' | 'obj' | 'iges' | 'brep';
  unit: CadUnit;
  finish: CadFinish;
  customColor: string;
  triangleCount: number;
  meshCount: number;
  rawSize: Vec3; // native bounding box before unit conversion
  turntable?: boolean;
  showClearance?: boolean;
}

export interface SceneItem {
  id: string;
  name: string;
  kind: PropKind;
  position: Vec3; // meters; Y is bottom relative to booth floor deck unless hanging
  rotation: Vec3; // radians
  scale: Vec3;
  color: string;
  accentColor?: string;
  locked?: boolean;
  visible?: boolean;
  // Graphic surface (for banners, counters, TV, partitions, hanging banner)
  graphic?: GraphicSpec;
  // Plinth / Partition custom size overrides
  customWidth?: number;
  customHeight?: number;
  customDepth?: number;
  // Dummy people style
  personStyle?: PersonStyle;
  // CAD imported model metadata
  cad?: CadMetadata;
  // Runtime computed footprint size (meters)
  footprint?: Vec3;
}

export type SelectionTarget =
  | { type: 'none' }
  | { type: 'wall'; wallId: WallId; side: 'inner' | 'outer' }
  | { type: 'item'; itemId: string };

export interface ImportStatus {
  active: boolean;
  label: string;
  progress: number; // 0-100
  error?: string | null;
  warning?: string | null;
}

export interface ProjectData {
  version: number;
  updatedAt: number;
  units: UnitSystem;
  lighting: LightingPreset;
  booth: BoothConfig;
  items: SceneItem[];
}

export interface PropCatalogEntry {
  kind: PropKind;
  category: 'tables' | 'banners' | 'people' | 'extras';
  name: string;
  dims: string;
  defaultColor: string;
  defaultAccent?: string;
  hasGraphic?: boolean;
  isHanging?: boolean;
}

export const CAD_UNIT_SCALE: Record<CadUnit, number> = {
  mm: 0.001,
  cm: 0.01,
  m: 1,
  in: 0.0254,
};

export const WALL_LABELS: Record<WallId, string> = {
  north: 'Back',
  south: 'Front',
  west: 'Left',
  east: 'Right',
};

export function getBoothTypeLabel(walls: Record<WallId, WallConfig>): string {
  const count = Object.values(walls).filter((w) => w.enabled).length;
  switch (count) {
    case 0:
      return 'Island · 0 Walls';
    case 1:
      return 'Peninsula · 1 Wall';
    case 2:
      return 'Corner · 2 Walls';
    case 3:
      return 'Inline · 3 Walls';
    default:
      return 'Enclosed · 4 Walls';
  }
}

export function formatLength(meters: number, units: UnitSystem, decimals = 2): string {
  if (units === 'ft') {
    return `${(meters * 3.28084).toFixed(decimals)} ft`;
  }
  return `${meters.toFixed(decimals)} m`;
}

export function formatArea(sqMeters: number, units: UnitSystem): string {
  if (units === 'ft') {
    return `${(sqMeters * 10.7639).toFixed(0)} ft²`;
  }
  return `${sqMeters.toFixed(1)} m²`;
}

export function toDisplayUnit(meters: number, units: UnitSystem): number {
  return units === 'ft' ? Number((meters * 3.28084).toFixed(2)) : Number(meters.toFixed(2));
}

export function fromDisplayUnit(value: number, units: UnitSystem): number {
  return units === 'ft' ? value / 3.28084 : value;
}

export function defaultGraphic(bgColor = '#f4f6f8'): GraphicSpec {
  return {
    dataUrl: null,
    fit: 'cover',
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    flipX: false,
    gloss: 0.12,
    bgColor,
  };
}
