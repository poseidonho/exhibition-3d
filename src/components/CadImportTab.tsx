import React, { useRef } from 'react';
import { AlertTriangle, Cpu, Trash2, UploadCloud, X } from 'lucide-react';
import { useBoothStore } from '../store/useBoothStore';
import { cancelCadImport } from '../three/cadAssetManager';
import { formatLength } from '../types/scene';

interface CadImportTabProps {
  onImportFiles: (files: FileList | File[]) => void;
}

export const CadImportTab: React.FC<CadImportTabProps> = ({ onImportFiles }) => {
  const {
    items,
    units,
    selection,
    importStatus,
    addProp,
    setSelection,
    removeItem,
    setImportStatus,
  } = useBoothStore();
  const inputRef = useRef<HTMLInputElement>(null);

  const machines = items.filter((it) => it.kind === 'cad_machine' || it.kind === 'sample_machine');

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".step,.stp,.stl,.glb,.gltf,.obj,.iges,.igs,.brep"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onImportFiles(e.target.files);
          }
          e.target.value = '';
        }}
      />

      <div className="section">
        <span className="section-title">Import 3D Machine / CAD</span>

        <div
          id="cad-upload-zone"
          className="upload-zone"
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
        >
          <UploadCloud size={26} strokeWidth={1.8} />
          <div className="upload-zone-title">Drop or Click to Upload CAD</div>
          <div className="upload-zone-sub">
            Supports <strong>.STEP / .STP</strong>, <strong>.STL</strong>, .GLB, .OBJ
            <br />
            100% browser-side — files never leave your device.
          </div>
        </div>

        {importStatus.active && (
          <div className="info-banner" style={{ alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <div className="spinner dark" />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {importStatus.label}
              </span>
            </div>
            <button
              className="btn btn-sm btn-ghost"
              style={{ height: 22, padding: '0 4px' }}
              title="Cancel import"
              onClick={() => {
                cancelCadImport();
                setImportStatus({ active: false, label: '', progress: 0 });
              }}
            >
              <X size={13} />
            </button>
          </div>
        )}

        {importStatus.error && (
          <div className="info-banner error">
            <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{importStatus.error}</span>
          </div>
        )}

        {importStatus.warning && (
          <div className="info-banner warning">
            <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{importStatus.warning}</span>
          </div>
        )}

        <button
          id="btn-add-sample-machine"
          className="btn btn-soft btn-full"
          onClick={() => addProp('sample_machine')}
        >
          <Cpu size={14} />
          <span>Add Procedural Demo Machine</span>
        </button>
      </div>

      <div className="section">
        <div className="section-header">
          <span className="section-title">Machines in Booth</span>
          <span className="obj-badge">{machines.length}</span>
        </div>

        {machines.length === 0 ? (
          <div className="info-banner">No machines placed yet. Upload a STEP/STL file or add the demo CNC cell.</div>
        ) : (
          <div className="obj-list">
            {machines.map((m) => {
              const isSelected = selection.type === 'item' && selection.itemId === m.id;
              return (
                <div
                  key={m.id}
                  className={`obj-item ${isSelected ? 'active' : ''}`}
                  onClick={() => setSelection({ type: 'item', itemId: m.id })}
                >
                  <Cpu size={13} style={{ flexShrink: 0, opacity: 0.7 }} />
                  <span className="obj-item-name">{m.name}</span>
                  {m.cad && <span className="obj-badge">{m.cad.format.toUpperCase()}</span>}
                  <button
                    className="btn btn-sm btn-ghost"
                    style={{ height: 20, width: 20, padding: 0, color: 'var(--text-muted)' }}
                    title="Remove machine"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeItem(m.id);
                    }}
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="section">
        <span className="section-title">Scale &amp; Tips</span>
        <div className="info-banner">
          <span>
            Select any imported machine to switch CAD units (<code>mm</code> / <code>cm</code> / <code>m</code> / <code>in</code>), apply steel/aluminum finishes, enable <strong>Turntable Spin</strong>, or place it on a matching plinth.
            {units === 'ft' && ` Footprint displays in ${formatLength(1, units).split(' ')[1]}.`}
          </span>
        </div>
      </div>
    </>
  );
};
