import React, { useRef } from 'react';
import {
  AlignCenter,
  ArrowDownToLine,
  Copy,
  ImagePlus,
  Layers,
  Move,
  RotateCw,
  Scaling,
  Trash2,
  X,
} from 'lucide-react';
import { useBoothStore } from '../store/useBoothStore';
import {
  CadFinish,
  CadUnit,
  GraphicSpec,
  ImageFit,
  PersonStyle,
  WALL_LABELS,
  formatLength,
} from '../types/scene';
import { CAD_FINISH_PRESETS } from '../three/materialPresets';

const GraphicEditor: React.FC<{
  spec: GraphicSpec;
  onChange: (partial: Partial<GraphicSpec>) => void;
  title?: string;
}> = ({ spec, onChange, title = 'Surface Artwork' }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      onChange({ dataUrl: reader.result as string, fileName: file.name });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="section">
      <div className="section-header">
        <span className="section-title">{title}</span>
        {spec.dataUrl && (
          <button
            className="btn btn-sm btn-ghost"
            style={{ height: 22, padding: '0 6px', color: 'var(--danger)' }}
            onClick={() => onChange({ dataUrl: null, fileName: undefined })}
          >
            <Trash2 size={11} />
            <span>Clear</span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        style={{ display: 'none' }}
        onChange={handleFile}
      />

      <div
        className="graphic-thumb"
        style={{ height: 74 }}
        onClick={() => inputRef.current?.click()}
        title="Click to upload or replace image"
      >
        {spec.dataUrl ? (
          <img src={spec.dataUrl} alt="Artwork preview" />
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <ImagePlus size={14} />
            <span>Upload PNG / JPG / SVG</span>
          </div>
        )}
      </div>

      <button className="btn btn-soft btn-sm btn-full" onClick={() => inputRef.current?.click()}>
        <ImagePlus size={13} />
        <span>{spec.dataUrl ? 'Replace Image' : 'Upload Image'}</span>
      </button>

      <div className="field-row">
        <div className="field">
          <label className="field-label">Fit Mode</label>
          <select
            className="input"
            value={spec.fit}
            onChange={(e) => onChange({ fit: e.target.value as ImageFit })}
          >
            <option value="cover">Cover (Fill)</option>
            <option value="contain">Contain (Fit)</option>
            <option value="stretch">Stretch</option>
          </select>
        </div>
        <div className="field">
          <label className="field-label">Base Color</label>
          <div className="color-field">
            <input
              type="color"
              value={spec.bgColor || '#f4f6f8'}
              onChange={(e) => onChange({ bgColor: e.target.value })}
            />
            <span>{spec.bgColor || '#F4F6F8'}</span>
          </div>
        </div>
      </div>

      {spec.dataUrl && (
        <>
          <div className="field">
            <label className="field-label">
              <span>Zoom</span>
              <span className="mono">{Math.round((spec.scale || 1) * 100)}%</span>
            </label>
            <input
              className="slider"
              type="range"
              min={0.3}
              max={2.5}
              step={0.05}
              value={spec.scale || 1}
              onChange={(e) => onChange({ scale: parseFloat(e.target.value) })}
            />
          </div>

          <div className="field-row">
            <div className="field">
              <label className="field-label">
                <span>Offset X</span>
                <span className="mono">{(spec.offsetX || 0).toFixed(2)}</span>
              </label>
              <input
                className="slider"
                type="range"
                min={-1}
                max={1}
                step={0.02}
                value={spec.offsetX || 0}
                onChange={(e) => onChange({ offsetX: parseFloat(e.target.value) })}
              />
            </div>
            <div className="field">
              <label className="field-label">
                <span>Offset Y</span>
                <span className="mono">{(spec.offsetY || 0).toFixed(2)}</span>
              </label>
              <input
                className="slider"
                type="range"
                min={-1}
                max={1}
                step={0.02}
                value={spec.offsetY || 0}
                onChange={(e) => onChange({ offsetY: parseFloat(e.target.value) })}
              />
            </div>
          </div>

          <div className="toggle-row" onClick={() => onChange({ flipX: !spec.flipX })}>
            <span>Mirror Horizontally</span>
            <button type="button" className={`toggle ${spec.flipX ? 'on' : ''}`} />
          </div>
        </>
      )}
    </div>
  );
};

export const InspectorPanel: React.FC = () => {
  const {
    booth,
    items,
    units,
    selection,
    transformMode,
    outOfBoundsIds,
    setSelection,
    setTransformMode,
    updateWallGraphic,
    updateItem,
    updateItemGraphic,
    updateItemCadUnit,
    duplicateItem,
    removeItem,
    centerItemInBooth,
    dropItemToFloor,
    placeSelectedOnPlinth,
  } = useBoothStore();

  if (selection.type === 'none') return null;

  // Wall Inspector
  if (selection.type === 'wall') {
    const wall = booth.walls[selection.wallId];
    if (!wall) return null;
    const activeSpec = selection.side === 'inner' ? wall.innerGraphic : wall.outerGraphic;

    return (
      <aside className="right-inspector glass-panel" aria-label="Wall Inspector">
        <div className="inspector-header">
          <div className="inspector-title-wrap">
            <div className="inspector-eyebrow">Wall Surface</div>
            <div className="inspector-title">{WALL_LABELS[selection.wallId]} Wall</div>
          </div>
          <button
            className="btn btn-icon btn-sm btn-ghost"
            onClick={() => setSelection({ type: 'none' })}
            title="Close inspector"
          >
            <X size={15} />
          </button>
        </div>

        <div className="inspector-body">
          <div className="segmented" style={{ width: '100%' }}>
            <button
              className={`seg-btn ${selection.side === 'inner' ? 'active' : ''}`}
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => setSelection({ type: 'wall', wallId: selection.wallId, side: 'inner' })}
            >
              Inside Face
            </button>
            <button
              className={`seg-btn ${selection.side === 'outer' ? 'active' : ''}`}
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => setSelection({ type: 'wall', wallId: selection.wallId, side: 'outer' })}
            >
              Outside Face
            </button>
          </div>

          <GraphicEditor
            spec={activeSpec}
            onChange={(partial) => updateWallGraphic(selection.wallId, selection.side, partial)}
            title={selection.side === 'inner' ? 'Interior Graphic' : 'Exterior Aisle Graphic'}
          />

          <div className="section">
            <div className="stat-grid">
              <div className="stat-box">
                <div className="stat-label">Width</div>
                <div className="stat-val">
                  {formatLength(
                    selection.wallId === 'north' || selection.wallId === 'south'
                      ? booth.width
                      : booth.length,
                    units
                  )}
                </div>
              </div>
              <div className="stat-box">
                <div className="stat-label">Height</div>
                <div className="stat-val">{formatLength(booth.height, units)}</div>
              </div>
            </div>
          </div>
        </div>
      </aside>
    );
  }

  // Item / Machine Inspector
  const item = items.find((it) => it.id === selection.itemId);
  if (!item) return null;
  const isOob = outOfBoundsIds.includes(item.id);
  const deg = (rad: number) => Math.round((rad * 180) / Math.PI);
  const rad = (d: number) => (d * Math.PI) / 180;

  return (
    <aside className="right-inspector glass-panel" aria-label="Object Inspector">
      <div className="inspector-header">
        <div className="inspector-title-wrap">
          <div className="inspector-eyebrow">
            {item.kind === 'cad_machine'
              ? `CAD · ${item.cad?.format.toUpperCase()}`
              : item.kind.startsWith('person_')
                ? 'Scale Figure'
                : 'Booth Prop'}
          </div>
          <div className="inspector-title">{item.name}</div>
        </div>
        <button
          className="btn btn-icon btn-sm btn-ghost"
          onClick={() => setSelection({ type: 'none' })}
          title="Close inspector"
        >
          <X size={15} />
        </button>
      </div>

      <div className="inspector-body">
        {isOob && (
          <div className="info-banner warning">
            This item extends outside the booth footprint. Move or scale it inward.
          </div>
        )}

        <div className="section">
          <div className="field">
            <label className="field-label" htmlFor="input-item-name">
              Name
            </label>
            <input
              id="input-item-name"
              className="input"
              value={item.name}
              onChange={(e) => updateItem(item.id, { name: e.target.value })}
            />
          </div>

          <div className="segmented" style={{ width: '100%' }}>
            <button
              className={`seg-btn ${transformMode === 'translate' ? 'active' : ''}`}
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => setTransformMode('translate')}
            >
              <Move size={13} />
              <span>Move</span>
            </button>
            <button
              className={`seg-btn ${transformMode === 'rotate' ? 'active' : ''}`}
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => setTransformMode('rotate')}
            >
              <RotateCw size={13} />
              <span>Rotate</span>
            </button>
            <button
              className={`seg-btn ${transformMode === 'scale' ? 'active' : ''}`}
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => setTransformMode('scale')}
            >
              <Scaling size={13} />
              <span>Scale</span>
            </button>
          </div>
        </div>

        {/* Transform Sliders / Inputs */}
        <div className="section">
          <span className="section-title">Position &amp; Rotation</span>
          <div className="field-row-3">
            {(['x', 'y', 'z'] as const).map((axis) => (
              <div className="field" key={axis}>
                <label className="field-label">{axis.toUpperCase()}</label>
                <input
                  type="number"
                  step={0.1}
                  className="input input-mono"
                  value={Number(item.position[axis].toFixed(2))}
                  onChange={(e) =>
                    updateItem(item.id, {
                      position: { ...item.position, [axis]: parseFloat(e.target.value) || 0 },
                    })
                  }
                />
              </div>
            ))}
          </div>

          <div className="field-row">
            <div className="field">
              <label className="field-label">
                <span>Rotate Y</span>
                <span className="mono">{deg(item.rotation.y)}°</span>
              </label>
              <input
                className="slider"
                type="range"
                min={-180}
                max={180}
                step={5}
                value={deg(item.rotation.y)}
                onChange={(e) =>
                  updateItem(item.id, {
                    rotation: { ...item.rotation, y: rad(parseFloat(e.target.value)) },
                  })
                }
              />
            </div>
            <div className="field">
              <label className="field-label">
                <span>Scale</span>
                <span className="mono">{item.scale.x.toFixed(2)}×</span>
              </label>
              <input
                className="slider"
                type="range"
                min={0.2}
                max={3}
                step={0.05}
                value={item.scale.x}
                onChange={(e) => {
                  const s = parseFloat(e.target.value);
                  updateItem(item.id, { scale: { x: s, y: s, z: s } });
                }}
              />
            </div>
          </div>

          <div className="field-row">
            <button className="btn btn-sm" onClick={() => dropItemToFloor(item.id)}>
              <ArrowDownToLine size={12} />
              <span>Ground</span>
            </button>
            <button className="btn btn-sm" onClick={() => centerItemInBooth(item.id)}>
              <AlignCenter size={12} />
              <span>Center</span>
            </button>
          </div>
          {(item.kind === 'cad_machine' || item.kind === 'sample_machine') && (
            <button className="btn btn-sm btn-soft btn-full" onClick={() => placeSelectedOnPlinth(item.id)}>
              <Layers size={12} />
              <span>Place on Matching Plinth</span>
            </button>
          )}
        </div>

        {/* CAD Specific Controls */}
        {item.cad && (
          <div className="section">
            <span className="section-title">CAD Machine Settings</span>
            <div className="field-row">
              <div className="field">
                <label className="field-label">Model Units</label>
                <select
                  className="input"
                  value={item.cad.unit}
                  onChange={(e) => updateItemCadUnit(item.id, e.target.value as CadUnit)}
                >
                  <option value="mm">Millimeters (mm)</option>
                  <option value="cm">Centimeters (cm)</option>
                  <option value="m">Meters (m)</option>
                  <option value="in">Inches (in)</option>
                </select>
              </div>
              <div className="field">
                <label className="field-label">Finish</label>
                <select
                  className="input"
                  value={item.cad.finish}
                  onChange={(e) =>
                    updateItem(item.id, {
                      cad: { ...item.cad!, finish: e.target.value as CadFinish },
                    })
                  }
                >
                  {(Object.keys(CAD_FINISH_PRESETS) as CadFinish[]).map((fk) => (
                    <option key={fk} value={fk}>
                      {CAD_FINISH_PRESETS[fk].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {item.cad.finish === 'accent' && (
              <div className="field">
                <label className="field-label">Override Color</label>
                <div className="color-field">
                  <input
                    type="color"
                    value={item.cad.customColor}
                    onChange={(e) =>
                      updateItem(item.id, { cad: { ...item.cad!, customColor: e.target.value } })
                    }
                  />
                  <span>{item.cad.customColor}</span>
                </div>
              </div>
            )}

            <div
              className="toggle-row"
              onClick={() =>
                updateItem(item.id, { cad: { ...item.cad!, turntable: !item.cad?.turntable } })
              }
            >
              <span>Slow Turntable Spin</span>
              <button type="button" className={`toggle ${item.cad.turntable ? 'on' : ''}`} />
            </div>

            <div className="field-row" style={{ marginTop: 4 }}>
              <button
                className="btn btn-sm btn-soft btn-full"
                onClick={() => {
                  const maxRaw = Math.max(
                    item.cad!.rawSize.x,
                    item.cad!.rawSize.y,
                    item.cad!.rawSize.z,
                    0.0001
                  );
                  const unitMult =
                    item.cad!.unit === 'mm'
                      ? 0.001
                      : item.cad!.unit === 'cm'
                        ? 0.01
                        : item.cad!.unit === 'in'
                          ? 0.0254
                          : 1;
                  const targetSize = Math.min(1.6, Math.max(booth.width, booth.length) * 0.45);
                  const s = Number((targetSize / (maxRaw * unitMult)).toFixed(4));
                  updateItem(item.id, {
                    scale: { x: s, y: s, z: s },
                    position: { x: 0, y: 0, z: 0 },
                  });
                }}
              >
                <Scaling size={12} />
                <span>Fit to Booth</span>
              </button>
            </div>

            <div className="stat-grid">
              <div className="stat-box">
                <div className="stat-label">Triangles</div>
                <div className="stat-val">{item.cad.triangleCount.toLocaleString()}</div>
              </div>
              <div className="stat-box">
                <div className="stat-label">Parts</div>
                <div className="stat-val">{item.cad.meshCount}</div>
              </div>
            </div>
          </div>
        )}

        {/* Footprint readout */}
        {item.footprint && (
          <div className="section">
            <span className="section-title">Bounding Dimensions</span>
            <div className="stat-box">
              <div className="stat-val" style={{ fontSize: 11.5 }}>
                {formatLength(item.footprint.x, units)} × {formatLength(item.footprint.z, units)} ×{' '}
                {formatLength(item.footprint.y, units)} (H)
              </div>
            </div>
          </div>
        )}

        {/* Plinth / Partition custom size */}
        {(item.kind === 'plinth' || item.kind === 'partition_wall') && (
          <div className="section">
            <span className="section-title">Panel / Plinth Size</span>
            <div className="field-row-3">
              <div className="field">
                <label className="field-label">W (m)</label>
                <input
                  type="number"
                  step={0.1}
                  min={0.3}
                  max={8}
                  className="input input-mono"
                  value={item.customWidth ?? 1}
                  onChange={(e) =>
                    updateItem(item.id, { customWidth: Math.max(0.3, parseFloat(e.target.value) || 1) })
                  }
                />
              </div>
              <div className="field">
                <label className="field-label">H (m)</label>
                <input
                  type="number"
                  step={0.1}
                  min={0.3}
                  max={4.5}
                  className="input input-mono"
                  value={item.customHeight ?? 0.85}
                  onChange={(e) =>
                    updateItem(item.id, { customHeight: Math.max(0.3, parseFloat(e.target.value) || 0.85) })
                  }
                />
              </div>
              <div className="field">
                <label className="field-label">D (m)</label>
                <input
                  type="number"
                  step={0.05}
                  min={0.05}
                  max={4}
                  className="input input-mono"
                  value={item.customDepth ?? 0.9}
                  onChange={(e) =>
                    updateItem(item.id, { customDepth: Math.max(0.05, parseFloat(e.target.value) || 0.9) })
                  }
                />
              </div>
            </div>
          </div>
        )}

        {/* People Style */}
        {item.kind.startsWith('person_') && (
          <div className="section">
            <span className="section-title">Figure Style</span>
            <div className="chip-grid">
              {(['architectural', 'frosted', 'accent'] as PersonStyle[]).map((st) => (
                <button
                  key={st}
                  className={`chip ${item.personStyle === st ? 'active' : ''}`}
                  onClick={() => updateItem(item.id, { personStyle: st })}
                >
                  {st === 'architectural' ? 'Arch White' : st === 'frosted' ? 'Frosted Glass' : 'Colored'}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Colors */}
        {!item.cad && (
          <div className="section">
            <span className="section-title">Colors</span>
            <div className="field-row">
              <div className="field">
                <label className="field-label">Primary</label>
                <div className="color-field">
                  <input
                    type="color"
                    value={item.color}
                    onChange={(e) => updateItem(item.id, { color: e.target.value })}
                  />
                  <span>{item.color}</span>
                </div>
              </div>
              {item.accentColor && (
                <div className="field">
                  <label className="field-label">Accent</label>
                  <div className="color-field">
                    <input
                      type="color"
                      value={item.accentColor}
                      onChange={(e) => updateItem(item.id, { accentColor: e.target.value })}
                    />
                    <span>{item.accentColor}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Graphic surface editor for banners, counters, TV, hanging sign */}
        {item.graphic && (
          <GraphicEditor
            spec={item.graphic}
            onChange={(partial) => updateItemGraphic(item.id, partial)}
            title="Panel / Banner Artwork"
          />
        )}

        <div className="section">
          <div className="field-row">
            <button className="btn btn-sm" onClick={() => duplicateItem(item.id)}>
              <Copy size={13} />
              <span>Duplicate</span>
            </button>
            <button className="btn btn-sm btn-danger" onClick={() => removeItem(item.id)}>
              <Trash2 size={13} />
              <span>Delete</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
