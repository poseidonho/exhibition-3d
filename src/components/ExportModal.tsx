import React, { useRef, useState } from 'react';
import { Camera, FileBox, FileJson, Upload, X } from 'lucide-react';
import { useBoothStore } from '../store/useBoothStore';
import { exportProjectJson, readProjectJsonFile } from '../three/exporters';

interface ExportModalProps {
  onCapturePng: () => void;
  onExportGlb: () => Promise<void>;
}

export const ExportModal: React.FC<ExportModalProps> = ({ onCapturePng, onExportGlb }) => {
  const { exportModalOpen, setExportModalOpen, getProjectData, loadProject, showToast } =
    useBoothStore();
  const [busyGlb, setBusyGlb] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!exportModalOpen) return null;

  const handleGlb = async () => {
    setBusyGlb(true);
    try {
      await onExportGlb();
      showToast('Exported 3D scene (.glb)');
    } catch {
      showToast('Failed to export GLB');
    } finally {
      setBusyGlb(false);
    }
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = await readProjectJsonFile(file);
      loadProject(data);
      setExportModalOpen(false);
      showToast('Loaded booth project');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invalid project file');
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Export and Project"
      onClick={() => setExportModalOpen(false)}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Export &amp; Save Project</h2>
          <button
            className="btn btn-icon btn-sm btn-ghost"
            onClick={() => setExportModalOpen(false)}
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div className="export-option">
            <div className="export-option-info">
              <div className="export-option-title">Screenshot (PNG)</div>
              <div className="export-option-sub">Clean current view with gizmos hidden</div>
            </div>
            <button
              id="btn-export-png"
              className="btn btn-primary btn-sm"
              onClick={() => {
                onCapturePng();
                showToast('Downloaded PNG screenshot');
              }}
            >
              <Camera size={14} />
              <span>Save PNG</span>
            </button>
          </div>

          <div className="export-option">
            <div className="export-option-info">
              <div className="export-option-title">3D Scene (.GLB)</div>
              <div className="export-option-sub">Open in Blender, Three.js, PowerPoint, or AR</div>
            </div>
            <button
              id="btn-export-glb"
              className="btn btn-sm"
              disabled={busyGlb}
              onClick={handleGlb}
            >
              <FileBox size={14} />
              <span>{busyGlb ? 'Exporting…' : 'Export GLB'}</span>
            </button>
          </div>

          <div className="export-option">
            <div className="export-option-info">
              <div className="export-option-title">Project File (.JSON)</div>
              <div className="export-option-sub">Save booth dimensions, walls, graphics &amp; layout</div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                style={{ display: 'none' }}
                onChange={handleImportJson}
              />
              <button className="btn btn-sm btn-ghost" onClick={() => fileRef.current?.click()}>
                <Upload size={13} />
                <span>Load</span>
              </button>
              <button
                id="btn-export-json"
                className="btn btn-sm"
                onClick={() => {
                  const data = getProjectData();
                  exportProjectJson(
                    data,
                    `${data.booth.name.replace(/\s+/g, '-').toLowerCase() || 'booth'}.json`
                  );
                  showToast('Saved project JSON');
                }}
              >
                <FileJson size={14} />
                <span>Save</span>
              </button>
            </div>
          </div>

          <div className="info-banner">
            Your booth layout is also auto-saved locally in your browser (IndexedDB).
          </div>
        </div>
      </div>
    </div>
  );
};
