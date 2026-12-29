import React from 'react';
import {
  Box,
  Download,
  Eye,
  Grid2x2,
  Lamp,
  PanelLeft,
  Redo2,
  RotateCcw,
  Sun,
  Undo2,
} from 'lucide-react';
import { useBoothStore } from '../store/useBoothStore';
import { LightingPreset, ViewMode, formatLength, getBoothTypeLabel } from '../types/scene';

export const TopBar: React.FC = () => {
  const {
    booth,
    units,
    lighting,
    viewMode,
    drawerOpen,
    historyPast,
    historyFuture,
    setUnits,
    setLighting,
    setViewMode,
    setDrawerOpen,
    setExportModalOpen,
    undo,
    redo,
    resetBooth,
  } = useBoothStore();

  const boothType = getBoothTypeLabel(booth.walls);
  const sizeLabel = `${formatLength(booth.width, units, units === 'ft' ? 0 : 1)} × ${formatLength(
    booth.length,
    units,
    units === 'ft' ? 0 : 1
  )}`;

  const viewModes: { id: ViewMode; label: string; icon: React.ReactNode }[] = [
    { id: 'edit', label: '3D Edit', icon: <Box size={14} /> },
    { id: 'plan', label: 'Floor Plan', icon: <Grid2x2 size={14} /> },
    { id: 'gallery', label: 'Gallery', icon: <Eye size={14} /> },
  ];

  const lightingOptions: { id: LightingPreset; label: string; icon: React.ReactNode }[] = [
    { id: 'tradeshow', label: 'Show Hall', icon: <Sun size={13} /> },
    { id: 'gallery', label: 'Warm Spot', icon: <Lamp size={13} /> },
    { id: 'daylight', label: 'Daylight', icon: <Sun size={13} /> },
  ];

  return (
    <header className="topbar glass-panel" role="banner">
      <div className="topbar-group">
        {viewMode !== 'gallery' && (
          <button
            id="btn-toggle-drawer"
            className="btn btn-icon btn-ghost"
            title={drawerOpen ? 'Hide Builder Drawer' : 'Open Builder Drawer'}
            onClick={() => setDrawerOpen(!drawerOpen)}
          >
            <PanelLeft size={16} />
          </button>
        )}

        <div className="brand-mark">
          <div className="brand-icon" aria-hidden="true">
            <Box size={16} strokeWidth={2.3} />
          </div>
          <div className="brand-text">
            <h1 className="brand-name">BoothStudio 3D</h1>
            <span className="brand-sub">Exhibition Gallery</span>
          </div>
        </div>

        <div className="booth-meta-pill" title="Current booth footprint and wall layout">
          <span className="mono">{sizeLabel}</span>
          <span className="booth-meta-sep">·</span>
          <span>{boothType}</span>
        </div>
      </div>

      <div className="topbar-group">
        <div className="segmented" role="tablist" aria-label="View mode">
          {viewModes.map((m) => (
            <button
              key={m.id}
              id={`btn-view-${m.id}`}
              role="tab"
              aria-selected={viewMode === m.id}
              className={`seg-btn ${viewMode === m.id ? 'active' : ''}`}
              onClick={() => setViewMode(m.id)}
            >
              {m.icon}
              <span>{m.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="topbar-group">
        <div className="segmented" aria-label="Unit system">
          <button
            id="btn-unit-m"
            className={`seg-btn ${units === 'm' ? 'active' : ''}`}
            onClick={() => setUnits('m')}
            style={{ padding: '0 8px' }}
          >
            m
          </button>
          <button
            id="btn-unit-ft"
            className={`seg-btn ${units === 'ft' ? 'active' : ''}`}
            onClick={() => setUnits('ft')}
            style={{ padding: '0 8px' }}
          >
            ft
          </button>
        </div>

        <select
          id="select-lighting"
          className="input"
          aria-label="Lighting preset"
          value={lighting}
          onChange={(e) => setLighting(e.target.value as LightingPreset)}
          style={{ width: 108, height: 32, fontWeight: 600 }}
        >
          {lightingOptions.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>

        <div className="divider-v" />

        <button
          id="btn-undo"
          className="btn btn-icon btn-ghost"
          title="Undo (Ctrl+Z)"
          disabled={historyPast.length === 0}
          onClick={undo}
        >
          <Undo2 size={15} />
        </button>
        <button
          id="btn-redo"
          className="btn btn-icon btn-ghost"
          title="Redo (Ctrl+Y)"
          disabled={historyFuture.length === 0}
          onClick={redo}
        >
          <Redo2 size={15} />
        </button>
        <button
          id="btn-reset"
          className="btn btn-icon btn-ghost"
          title="Reset to Starter Booth"
          onClick={resetBooth}
        >
          <RotateCcw size={14} />
        </button>

        <button
          id="btn-open-export"
          className="btn btn-primary"
          onClick={() => setExportModalOpen(true)}
        >
          <Download size={14} />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
};
