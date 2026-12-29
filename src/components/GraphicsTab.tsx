import React, { useRef } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { useBoothStore } from '../store/useBoothStore';
import { WALL_LABELS, WallId } from '../types/scene';

export const GraphicsTab: React.FC = () => {
  const { booth, items, updateWallGraphic, updateFasciaGraphic, updateItemGraphic, setSelection, showToast } =
    useBoothStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const targetRef = useRef<
    | { kind: 'wall'; wallId: WallId; side: 'inner' | 'outer' }
    | { kind: 'fascia' }
    | { kind: 'item'; itemId: string }
    | null
  >(null);

  const openPicker = (
    target:
      | { kind: 'wall'; wallId: WallId; side: 'inner' | 'outer' }
      | { kind: 'fascia' }
      | { kind: 'item'; itemId: string }
  ) => {
    targetRef.current = target;
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !targetRef.current) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a PNG, JPG, WebP, or SVG image');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const t = targetRef.current!;
      if (t.kind === 'wall') {
        updateWallGraphic(t.wallId, t.side, { dataUrl, fileName: file.name });
        setSelection({ type: 'wall', wallId: t.wallId, side: t.side });
      } else if (t.kind === 'fascia') {
        updateFasciaGraphic({ dataUrl, fileName: file.name });
      } else {
        updateItemGraphic(t.itemId, { dataUrl, fileName: file.name });
        setSelection({ type: 'item', itemId: t.itemId });
      }
      showToast(`Applied ${file.name}`);
    };
    reader.readAsDataURL(file);
  };

  const enabledWalls = (['north', 'south', 'west', 'east'] as WallId[]).filter(
    (id) => booth.walls[id].enabled
  );

  const graphicItems = items.filter((it) => it.graphic !== undefined);

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      {booth.showFascia && (
        <div className="section">
          <div className="section-header">
            <span className="section-title">Overhead Fascia Banner</span>
            {booth.fasciaGraphic?.dataUrl && (
              <button
                className="btn btn-sm btn-ghost"
                style={{ height: 22, padding: '0 6px', color: 'var(--danger)' }}
                onClick={() => updateFasciaGraphic({ dataUrl: null, fileName: undefined })}
              >
                <Trash2 size={11} />
              </button>
            )}
          </div>
          <div
            className="graphic-thumb"
            style={{ height: 42 }}
            onClick={() => openPicker({ kind: 'fascia' })}
            title="Upload image for overhead fascia header beam"
          >
            {booth.fasciaGraphic?.dataUrl ? (
              <img src={booth.fasciaGraphic.dataUrl} alt="Fascia banner" />
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <ImagePlus size={12} />
                <span>Upload Fascia Logo Strip</span>
              </div>
            )}
          </div>

          <div className="field-row">
            <div className="field">
              <label className="field-label" htmlFor="fascia-fit-mode">
                Fit Mode
              </label>
              <select
                id="fascia-fit-mode"
                className="input"
                value={booth.fasciaGraphic?.fit ?? 'cover'}
                onChange={(e) =>
                  updateFasciaGraphic({
                    fit: e.target.value as 'cover' | 'contain' | 'stretch',
                  })
                }
              >
                <option value="cover">Cover (Fill)</option>
                <option value="contain">Contain (Fit)</option>
                <option value="stretch">Stretch</option>
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="fascia-bg-color">
                Base Color
              </label>
              <div className="color-field">
                <input
                  id="fascia-bg-color"
                  type="color"
                  value={booth.fasciaGraphic?.bgColor || '#0f5c75'}
                  onChange={(e) => updateFasciaGraphic({ bgColor: e.target.value })}
                />
                <span>{booth.fasciaGraphic?.bgColor || '#0F5C75'}</span>
              </div>
            </div>
          </div>

          {booth.fasciaGraphic?.dataUrl && (
            <>
              <div className="field">
                <label className="field-label" htmlFor="fascia-zoom">
                  <span>Zoom</span>
                  <span className="mono">{Math.round((booth.fasciaGraphic.scale || 1) * 100)}%</span>
                </label>
                <input
                  id="fascia-zoom"
                  className="slider"
                  type="range"
                  min={0.3}
                  max={2.5}
                  step={0.05}
                  value={booth.fasciaGraphic.scale || 1}
                  onChange={(e) => updateFasciaGraphic({ scale: parseFloat(e.target.value) })}
                />
              </div>

              <div className="field-row">
                <div className="field">
                  <label className="field-label" htmlFor="fascia-offset-x">
                    <span>Offset X</span>
                    <span className="mono">{(booth.fasciaGraphic.offsetX || 0).toFixed(2)}</span>
                  </label>
                  <input
                    id="fascia-offset-x"
                    className="slider"
                    type="range"
                    min={-1}
                    max={1}
                    step={0.02}
                    value={booth.fasciaGraphic.offsetX || 0}
                    onChange={(e) => updateFasciaGraphic({ offsetX: parseFloat(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="fascia-offset-y">
                    <span>Offset Y</span>
                    <span className="mono">{(booth.fasciaGraphic.offsetY || 0).toFixed(2)}</span>
                  </label>
                  <input
                    id="fascia-offset-y"
                    className="slider"
                    type="range"
                    min={-1}
                    max={1}
                    step={0.02}
                    value={booth.fasciaGraphic.offsetY || 0}
                    onChange={(e) => updateFasciaGraphic({ offsetY: parseFloat(e.target.value) })}
                  />
                </div>
              </div>

              <div
                className="toggle-row"
                onClick={() => updateFasciaGraphic({ flipX: !booth.fasciaGraphic.flipX })}
              >
                <span>Mirror Horizontally</span>
                <button
                  type="button"
                  className={`toggle ${booth.fasciaGraphic.flipX ? 'on' : ''}`}
                />
              </div>
            </>
          )}
        </div>
      )}

      <div className="section">
        <div className="section-header">
          <span className="section-title">Wall Surfaces</span>
          <span className="obj-badge">{enabledWalls.length} active</span>
        </div>

        {enabledWalls.length === 0 ? (
          <div className="info-banner">
            Island booth has no perimeter walls. Add walls in the <strong>Booth</strong> tab or upload graphics to banners below.
          </div>
        ) : (
          enabledWalls.map((wallId) => {
            const wall = booth.walls[wallId];
            return (
              <div className="graphic-card" key={wallId}>
                <div className="graphic-card-head">
                  <span>{WALL_LABELS[wallId]} Wall</span>
                  <button
                    className="btn btn-sm btn-ghost"
                    style={{ height: 22, padding: '0 6px', fontSize: 10.5 }}
                    onClick={() => setSelection({ type: 'wall', wallId, side: 'inner' })}
                  >
                    Adjust
                  </button>
                </div>

                <div className="field-row">
                  {(['inner', 'outer'] as const).map((side) => {
                    const spec = side === 'inner' ? wall.innerGraphic : wall.outerGraphic;
                    return (
                      <div key={side} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <div className="field-label">
                          <span>{side === 'inner' ? 'Inside' : 'Outside'}</span>
                          {spec.dataUrl && (
                            <button
                              title="Clear image"
                              onClick={() => updateWallGraphic(wallId, side, { dataUrl: null, fileName: undefined })}
                              style={{
                                border: 'none',
                                background: 'none',
                                color: 'var(--danger)',
                                cursor: 'pointer',
                                padding: 0,
                                display: 'flex',
                              }}
                            >
                              <Trash2 size={11} />
                            </button>
                          )}
                        </div>
                        <div
                          className="graphic-thumb"
                          onClick={() => openPicker({ kind: 'wall', wallId, side })}
                          title={`Upload image for ${WALL_LABELS[wallId]} ${side}`}
                        >
                          {spec.dataUrl ? (
                            <img src={spec.dataUrl} alt={`${WALL_LABELS[wallId]} ${side}`} />
                          ) : (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                              <ImagePlus size={12} />
                              <span>Upload</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="section">
        <div className="section-header">
          <span className="section-title">Banners &amp; Displays</span>
          <span className="obj-badge">{graphicItems.length}</span>
        </div>

        {graphicItems.length === 0 ? (
          <div className="info-banner">
            Add a Roll-Up Banner, Reception Counter, Lightbox, or TV from the <strong>Props</strong> tab.
          </div>
        ) : (
          graphicItems.map((it) => (
            <div className="graphic-card" key={it.id}>
              <div className="graphic-card-head">
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {it.name}
                </span>
                <div style={{ display: 'flex', gap: 4 }}>
                  {it.graphic?.dataUrl && (
                    <button
                      className="btn btn-sm btn-ghost"
                      style={{ height: 22, padding: '0 4px', color: 'var(--danger)' }}
                      title="Remove graphic"
                      onClick={() => updateItemGraphic(it.id, { dataUrl: null, fileName: undefined })}
                    >
                      <Trash2 size={11} />
                    </button>
                  )}
                  <button
                    className="btn btn-sm btn-soft"
                    style={{ height: 22, padding: '0 7px', fontSize: 10.5 }}
                    onClick={() => openPicker({ kind: 'item', itemId: it.id })}
                  >
                    Upload
                  </button>
                </div>
              </div>
              <div
                className="graphic-thumb"
                style={{ height: 48 }}
                onClick={() => openPicker({ kind: 'item', itemId: it.id })}
              >
                {it.graphic?.dataUrl ? (
                  <img src={it.graphic.dataUrl} alt={it.name} />
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <ImagePlus size={12} />
                    <span>Click to upload artwork</span>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
};
