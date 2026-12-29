import React from 'react';
import { useBoothStore } from '../store/useBoothStore';
import {
  WallId,
  formatArea,
  fromDisplayUnit,
  getBoothTypeLabel,
  toDisplayUnit,
} from '../types/scene';
import { FLOOR_COLOR_SWATCHES, FLOOR_FINISH_OPTIONS } from '../three/materialPresets';

const SIZE_PRESETS: { w: number; l: number; label: string }[] = [
  { w: 3, l: 3, label: '3×3m' },
  { w: 6, l: 3, label: '6×3m' },
  { w: 6, l: 6, label: '6×6m' },
  { w: 9, l: 6, label: '9×6m' },
  { w: 12, l: 6, label: '12×6m' },
];

export const BoothTab: React.FC = () => {
  const { booth, units, updateBooth, toggleWall, applyWallPreset } = useBoothStore();

  const unitLabel = units === 'ft' ? 'ft' : 'm';
  const minDim = units === 'ft' ? 6 : 2;
  const maxDim = units === 'ft' ? 66 : 20;
  const wallCount = Object.values(booth.walls).filter((w) => w.enabled).length;

  const setDim = (field: 'width' | 'length' | 'height', displayVal: number) => {
    if (Number.isNaN(displayVal)) return;
    const meters = fromDisplayUnit(displayVal, units);
    const clamped =
      field === 'height'
        ? Math.max(1.8, Math.min(6, meters))
        : Math.max(2, Math.min(20, meters));
    updateBooth({ [field]: Number(clamped.toFixed(2)) }, false);
  };

  return (
    <>
      <div className="section">
        <div className="section-header">
          <span className="section-title">Booth Dimensions</span>
          <span className="obj-badge">{formatArea(booth.width * booth.length, units)}</span>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="input-booth-name">
            Booth Name
          </label>
          <input
            id="input-booth-name"
            className="input"
            value={booth.name}
            onChange={(e) => updateBooth({ name: e.target.value }, false)}
          />
        </div>

        <div className="field-row-3">
          <div className="field">
            <label className="field-label" htmlFor="input-booth-width">
              Width (X)
            </label>
            <div className="input-box">
              <input
                id="input-booth-width"
                type="number"
                step={units === 'ft' ? 1 : 0.5}
                min={minDim}
                max={maxDim}
                className="input input-mono input-with-unit"
                value={toDisplayUnit(booth.width, units)}
                onChange={(e) => setDim('width', parseFloat(e.target.value))}
              />
              <span className="input-unit">{unitLabel}</span>
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="input-booth-length">
              Length (Z)
            </label>
            <div className="input-box">
              <input
                id="input-booth-length"
                type="number"
                step={units === 'ft' ? 1 : 0.5}
                min={minDim}
                max={maxDim}
                className="input input-mono input-with-unit"
                value={toDisplayUnit(booth.length, units)}
                onChange={(e) => setDim('length', parseFloat(e.target.value))}
              />
              <span className="input-unit">{unitLabel}</span>
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="input-booth-height">
              Height
            </label>
            <div className="input-box">
              <input
                id="input-booth-height"
                type="number"
                step={0.1}
                min={units === 'ft' ? 6 : 1.8}
                max={units === 'ft' ? 20 : 6}
                className="input input-mono input-with-unit"
                value={toDisplayUnit(booth.height, units)}
                onChange={(e) => setDim('height', parseFloat(e.target.value))}
              />
              <span className="input-unit">{unitLabel}</span>
            </div>
          </div>
        </div>

        <div className="chip-grid" aria-label="Quick booth sizes">
          {SIZE_PRESETS.map((p) => (
            <button
              key={p.label}
              className={`chip ${Math.abs(booth.width - p.w) < 0.05 && Math.abs(booth.length - p.l) < 0.05 ? 'active' : ''}`}
              onClick={() => updateBooth({ width: p.w, length: p.l })}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="section">
        <div className="section-header">
          <span className="section-title">Perimeter Walls</span>
          <span className="obj-badge">{getBoothTypeLabel(booth.walls)}</span>
        </div>

        <div className="chip-grid" aria-label="Wall count presets">
          {([0, 1, 2, 3, 4] as const).map((cnt) => (
            <button
              key={cnt}
              id={`btn-wall-preset-${cnt}`}
              className={`chip ${wallCount === cnt ? 'active' : ''}`}
              onClick={() => applyWallPreset(cnt)}
            >
              {cnt === 0 ? '0 · Island' : `${cnt} ${cnt === 1 ? 'Wall' : 'Walls'}`}
            </button>
          ))}
        </div>

        <div className="wall-diagram" aria-label="Toggle individual walls">
          <div className="wall-floor-box">
            <span>Booth Floor</span>
            {(['north', 'south', 'west', 'east'] as WallId[]).map((id) => {
              const label =
                id === 'north' ? 'Back' : id === 'south' ? 'Front' : id === 'west' ? 'Left' : 'Right';
              const active = booth.walls[id].enabled;
              return (
                <button
                  key={id}
                  id={`btn-toggle-wall-${id}`}
                  className={`wall-edge-btn ${id} ${active ? 'on' : ''}`}
                  title={`Toggle ${label} wall`}
                  onClick={() => toggleWall(id)}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          {wallCount === 0
            ? 'Island layout: open on all 4 sides. Overhead truss auto-enabled for signage.'
            : 'Click any wall edge above to toggle, or click a wall in 3D to upload graphics.'}
        </div>
      </div>

      <div className="section">
        <div className="section-header">
          <span className="section-title">Floor &amp; Platform</span>
        </div>

        <div className="swatch-grid">
          {FLOOR_FINISH_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              id={`btn-floor-${opt.id}`}
              className={`swatch-card ${booth.floorFinish === opt.id ? 'active' : ''}`}
              onClick={() => updateBooth({ floorFinish: opt.id, floorColor: opt.defaultColor })}
            >
              <div className="swatch-preview" style={{ background: opt.defaultColor }} />
              <span>{opt.label}</span>
            </button>
          ))}
        </div>

        <div className="field">
          <span className="field-label">Floor Color</span>
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', alignItems: 'center' }}>
            {FLOOR_COLOR_SWATCHES.map((hex) => (
              <button
                key={hex}
                title={hex}
                onClick={() => updateBooth({ floorColor: hex })}
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 6,
                  border:
                    booth.floorColor.toLowerCase() === hex.toLowerCase()
                      ? '2px solid var(--accent)'
                      : '1px solid rgba(15,23,42,0.16)',
                  background: hex,
                  cursor: 'pointer',
                  padding: 0,
                }}
              />
            ))}
            <input
              type="color"
              aria-label="Custom floor color"
              value={booth.floorColor}
              onChange={(e) => updateBooth({ floorColor: e.target.value }, false)}
              style={{ width: 24, height: 24, border: 'none', padding: 0, background: 'none', cursor: 'pointer' }}
            />
          </div>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="slider-platform-h">
            <span>Raised Platform</span>
            <span className="mono">{Math.round(booth.platformHeight * 100)} cm</span>
          </label>
          <input
            id="slider-platform-h"
            className="slider"
            type="range"
            min={0}
            max={0.16}
            step={0.01}
            value={booth.platformHeight}
            onChange={(e) => updateBooth({ platformHeight: parseFloat(e.target.value) }, false)}
          />
        </div>
      </div>

      <div className="section">
        <span className="section-title">Shell Scheme &amp; Scene Options</span>
        <div className="toggle-row" onClick={() => updateBooth({ showFascia: !booth.showFascia })}>
          <span>Fascia Header &amp; Corner Posts</span>
          <button
            id="toggle-fascia"
            type="button"
            className={`toggle ${booth.showFascia ? 'on' : ''}`}
            aria-pressed={booth.showFascia}
          />
        </div>
        {booth.showFascia && (
          <div className="field">
            <label className="field-label" htmlFor="input-booth-number">
              Booth Number Plaque
            </label>
            <input
              id="input-booth-number"
              className="input input-mono"
              value={booth.boothNumber ?? ''}
              placeholder="e.g. J204"
              onChange={(e) => updateBooth({ boothNumber: e.target.value }, false)}
            />
          </div>
        )}
        <div className="toggle-row" onClick={() => updateBooth({ showOverheadTruss: !booth.showOverheadTruss })}>
          <span>Overhead Truss Frame</span>
          <button
            id="toggle-truss"
            type="button"
            className={`toggle ${booth.showOverheadTruss ? 'on' : ''}`}
            aria-pressed={booth.showOverheadTruss}
          />
        </div>
        <div className="toggle-row" onClick={() => updateBooth({ showRulers: !booth.showRulers })}>
          <span>Dimension Rulers</span>
          <button
            id="toggle-rulers"
            type="button"
            className={`toggle ${booth.showRulers ? 'on' : ''}`}
            aria-pressed={booth.showRulers}
          />
        </div>
        <div className="toggle-row" onClick={() => updateBooth({ showHallContext: !booth.showHallContext })}>
          <span>Exhibition Hall Floor</span>
          <button
            id="toggle-hall"
            type="button"
            className={`toggle ${booth.showHallContext ? 'on' : ''}`}
            aria-pressed={booth.showHallContext}
          />
        </div>
      </div>
    </>
  );
};
