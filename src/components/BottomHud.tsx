import React from 'react';
import { Magnet, Ruler } from 'lucide-react';
import { useBoothStore } from '../store/useBoothStore';
import { CameraPresetId } from '../types/scene';

const PRESETS: { id: CameraPresetId; label: string }[] = [
  { id: 'hero', label: 'Hero 3/4' },
  { id: 'front', label: 'Front' },
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' },
  { id: 'top', label: 'Top' },
  { id: 'eye', label: 'Eye Level' },
];

export const BottomHud: React.FC = () => {
  const {
    viewMode,
    snapGrid,
    booth,
    requestCamera,
    toggleSnapGrid,
    updateBooth,
  } = useBoothStore();

  if (viewMode === 'gallery') {
    return (
      <div className="bottom-hud glass-panel">
        <span className="hud-label">Gallery Walkthrough</span>
        <div className="divider-v" />
        <div className="shortcut-hint" style={{ paddingLeft: 0 }}>
          <span>
            <kbd className="kbd">W</kbd> <kbd className="kbd">A</kbd> <kbd className="kbd">S</kbd>{' '}
            <kbd className="kbd">D</kbd> Move
          </span>
          <span>Drag mouse to look around</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bottom-hud glass-panel" role="toolbar" aria-label="Camera presets">
      <span className="hud-label">Camera</span>
      {PRESETS.map((p) => (
        <button
          key={p.id}
          id={`btn-cam-${p.id}`}
          className="btn btn-sm btn-ghost"
          style={{ height: 28, padding: '0 8px' }}
          onClick={() => requestCamera(p.id)}
        >
          {p.label}
        </button>
      ))}

      <div className="divider-v" />

      <button
        id="btn-toggle-snap"
        className={`btn btn-sm ${snapGrid ? 'btn-soft' : 'btn-ghost'}`}
        title="Toggle 10 cm grid snapping"
        onClick={toggleSnapGrid}
      >
        <Magnet size={12} />
        <span>Snap</span>
      </button>

      <button
        id="btn-toggle-hud-rulers"
        className={`btn btn-sm ${booth.showRulers ? 'btn-soft' : 'btn-ghost'}`}
        title="Toggle booth dimension rulers"
        onClick={() => updateBooth({ showRulers: !booth.showRulers }, false)}
      >
        <Ruler size={12} />
        <span>Rulers</span>
      </button>

      <div className="divider-v" />

      <div className="shortcut-hint">
        <span>
          <kbd className="kbd">W</kbd> Move
        </span>
        <span>
          <kbd className="kbd">E</kbd> Rotate
        </span>
        <span>
          <kbd className="kbd">R</kbd> Scale
        </span>
        <span>
          <kbd className="kbd">Del</kbd> Remove
        </span>
      </div>
    </div>
  );
};
