import React, { useCallback, useEffect, useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { BoothEngine } from './three/BoothEngine';
import { detectFormat, importCadFile } from './three/cadAssetManager';
import { createId, useBoothStore } from './store/useBoothStore';
import { loadAutosave, saveAutosave } from './storage/projectDb';
import { TopBar } from './components/TopBar';
import { LeftDrawer } from './components/LeftDrawer';
import { InspectorPanel } from './components/InspectorPanel';
import { BottomHud } from './components/BottomHud';
import { ExportModal } from './components/ExportModal';
import { CAD_UNIT_SCALE } from './types/scene';

export const App: React.FC = () => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<BoothEngine | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const booth = useBoothStore((s) => s.booth);
  const items = useBoothStore((s) => s.items);
  const units = useBoothStore((s) => s.units);
  const lighting = useBoothStore((s) => s.lighting);
  const viewMode = useBoothStore((s) => s.viewMode);
  const selection = useBoothStore((s) => s.selection);
  const transformMode = useBoothStore((s) => s.transformMode);
  const snapGrid = useBoothStore((s) => s.snapGrid);
  const snapAngle = useBoothStore((s) => s.snapAngle);
  const keepGrounded = useBoothStore((s) => s.keepGrounded);
  const cameraRequest = useBoothStore((s) => s.cameraRequest);
  const toastMessage = useBoothStore((s) => s.toastMessage);

  // Restore last auto-saved session silently if present
  useEffect(() => {
    let alive = true;
    loadAutosave().then((saved) => {
      if (alive && saved && saved.booth && Array.isArray(saved.items) && saved.items.length > 0) {
        useBoothStore.getState().loadProject(saved);
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  // Debounced auto-save to IndexedDB
  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveAutosave(useBoothStore.getState().getProjectData());
    }, 900);
    return () => window.clearTimeout(timer);
  }, [booth, items, units, lighting]);

  // Initialize Three.js engine once
  useEffect(() => {
    if (!viewportRef.current) return;
    const engine = new BoothEngine(viewportRef.current, {
      onSelect: (sel) => useBoothStore.getState().setSelection(sel),
      onItemTransformStart: () => useBoothStore.getState().pushHistory(),
      onItemTransformChange: (id, pos, rot, scale) => {
        useBoothStore.getState().updateItem(
          id,
          {
            position: { x: pos.x, y: pos.y, z: pos.z },
            rotation: { x: rot.x, y: rot.y, z: rot.z },
            scale: { x: scale.x, y: scale.y, z: scale.z },
          },
          false
        );
      },
      onOutOfBoundsChange: (ids) => {
        const prev = useBoothStore.getState().outOfBoundsIds;
        if (prev.length !== ids.length || prev.some((v, i) => v !== ids[i])) {
          useBoothStore.getState().setOutOfBoundsIds(ids);
        }
      },
      onFootprintMeasured: (id, size) => {
        const cur = useBoothStore.getState().items.find((it) => it.id === id);
        if (!cur) return;
        if (
          cur.footprint &&
          cur.footprint.x === size.x &&
          cur.footprint.y === size.y &&
          cur.footprint.z === size.z
        ) {
          return;
        }
        useBoothStore.getState().updateItem(id, { footprint: size }, false);
      },
    });
    engineRef.current = engine;

    // Initial sync
    const st = useBoothStore.getState();
    engine.applyLighting(st.lighting);
    engine.syncBooth(st.booth, st.units);
    engine.syncItems(st.items);
    engine.setTransformOptions(st.transformMode, st.snapGrid, st.snapAngle, st.keepGrounded);

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync booth changes
  useEffect(() => {
    engineRef.current?.syncBooth(booth, units);
  }, [booth, units]);

  // Sync items changes
  useEffect(() => {
    engineRef.current?.syncItems(items);
  }, [items]);

  // Sync lighting preset
  useEffect(() => {
    engineRef.current?.applyLighting(lighting);
  }, [lighting]);

  // Sync view mode
  useEffect(() => {
    engineRef.current?.setViewMode(viewMode);
  }, [viewMode]);

  // Sync selection
  useEffect(() => {
    engineRef.current?.applySelection(selection);
  }, [selection]);

  // Sync transform options
  useEffect(() => {
    engineRef.current?.setTransformOptions(transformMode, snapGrid, snapAngle, keepGrounded);
  }, [transformMode, snapGrid, snapAngle, keepGrounded]);

  // Camera preset jumps
  useEffect(() => {
    if (cameraRequest) {
      engineRef.current?.goToCameraPreset(cameraRequest.preset);
    }
  }, [cameraRequest]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const st = useBoothStore.getState();

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) st.redo();
        else st.undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        st.redo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        if (st.selection.type === 'item') {
          e.preventDefault();
          st.duplicateItem(st.selection.itemId);
        }
        return;
      }

      if (st.viewMode === 'gallery') return;

      const k = e.key.toLowerCase();
      if (k === 'w') st.setTransformMode('translate');
      else if (k === 'e') st.setTransformMode('rotate');
      else if (k === 'r') st.setTransformMode('scale');
      else if (k === 'escape') st.setSelection({ type: 'none' });
      else if (k === 'delete' || k === 'backspace') {
        if (st.selection.type === 'item') {
          e.preventDefault();
          st.removeItem(st.selection.itemId);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Import CAD (.step/.stp/.stl/.glb/.obj) files
  const handleImportCadFiles = useCallback(async (files: FileList | File[]) => {
    const st = useBoothStore.getState();
    for (const file of Array.from(files)) {
      const fmt = detectFormat(file.name);
      if (!fmt) {
        st.setImportStatus({
          active: false,
          error: `Unsupported file: ${file.name}. Use .step, .stp, .stl, .glb, or .obj.`,
          warning: null,
        });
        continue;
      }

      st.setImportStatus({
        active: true,
        label: `Loading ${file.name}…`,
        progress: 10,
        error: null,
        warning: null,
      });

      try {
        const res = await importCadFile(file, (label, progress) => {
          useBoothStore.getState().setImportStatus({ active: true, label, progress });
        });

        const unitScale = CAD_UNIT_SCALE[res.recommendedUnit];
        const maxDim = Math.max(res.rawSize.x, res.rawSize.y, res.rawSize.z) * unitScale;
        // Auto-fit both oversized and microscopic CAD imports so they are always visible
        const boothLimit = Math.max(st.booth.width, st.booth.length) * 0.65;
        let autoScale = 1;
        if (maxDim > boothLimit && maxDim > 0) {
          autoScale = Number((boothLimit / maxDim).toFixed(4));
        } else if (maxDim > 0 && maxDim < 0.25) {
          autoScale = Number((1.4 / maxDim).toFixed(4));
        }

        st.addCadItem({
          id: createId('cad'),
          name: file.name.replace(/\.[^/.]+$/, ''),
          kind: 'cad_machine',
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0 },
          scale: { x: autoScale, y: autoScale, z: autoScale },
          color: '#c7cfd8',
          cad: {
            assetId: res.assetId,
            fileName: res.fileName,
            format: res.format,
            unit: res.recommendedUnit,
            finish: res.format === 'step' ? 'original' : 'aluminum',
            customColor: '#0f5c75',
            triangleCount: res.triangleCount,
            meshCount: res.meshCount,
            rawSize: res.rawSize,
            turntable: false,
          },
        });

        st.setImportStatus({
          active: false,
          label: '',
          progress: 100,
          error: null,
          warning: res.warning ?? null,
        });
        st.showToast(`Imported ${file.name} (${res.triangleCount.toLocaleString()} tris)`);
      } catch (err) {
        st.setImportStatus({
          active: false,
          label: '',
          progress: 0,
          error: err instanceof Error ? err.message : 'Failed to import CAD file.',
        });
      }
    }
  }, []);

  // Drag-and-drop handler for both images and CAD files
  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDraggingFile(false);
      const files = Array.from(e.dataTransfer.files || []);
      if (files.length === 0) return;

      const cadFiles = files.filter((f) => detectFormat(f.name) !== null);
      const imgFiles = files.filter((f) => f.type.startsWith('image/'));

      if (cadFiles.length > 0) {
        useBoothStore.getState().setActiveTab('cad');
        handleImportCadFiles(cadFiles);
      }

      if (imgFiles.length > 0) {
        const imgFile = imgFiles[0];
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = reader.result as string;
          const st = useBoothStore.getState();
          if (st.selection.type === 'wall') {
            st.updateWallGraphic(st.selection.wallId, st.selection.side, {
              dataUrl,
              fileName: imgFile.name,
            });
            st.showToast(`Applied ${imgFile.name} to wall`);
          } else if (st.selection.type === 'item') {
            const it = st.items.find((x) => x.id === (st.selection as { itemId: string }).itemId);
            if (it?.graphic) {
              st.updateItemGraphic(it.id, { dataUrl, fileName: imgFile.name });
              st.showToast(`Applied ${imgFile.name} to ${it.name}`);
            } else {
              st.setActiveTab('graphics');
              st.showToast('Select a wall or banner first to apply dropped image');
            }
          } else {
            // Apply to back wall by default if enabled
            st.updateWallGraphic('north', 'inner', { dataUrl, fileName: imgFile.name });
            st.setSelection({ type: 'wall', wallId: 'north', side: 'inner' });
            st.showToast(`Applied ${imgFile.name} to Back Wall`);
          }
        };
        reader.readAsDataURL(imgFile);
      }
    },
    [handleImportCadFiles]
  );

  return (
    <div
      className="studio-shell"
      onDragOver={(e) => {
        e.preventDefault();
        if (!isDraggingFile) setIsDraggingFile(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDraggingFile(false);
      }}
      onDrop={handleDrop}
    >
      <div ref={viewportRef} className="viewport-host" id="booth-viewport" />

      <TopBar />

      {viewMode !== 'gallery' && <LeftDrawer onImportCadFiles={handleImportCadFiles} />}
      {viewMode !== 'gallery' && <InspectorPanel />}

      <BottomHud />

      {isDraggingFile && (
        <div className="drop-overlay">
          <UploadCloud size={38} strokeWidth={1.8} />
          <div className="drop-overlay-title">Drop CAD Machine or Graphic Image</div>
          <div className="drop-overlay-sub">
            .STEP / .STP / .STL / .GLB / .OBJ to add a machine · PNG / JPG / SVG to apply artwork
          </div>
        </div>
      )}

      {toastMessage && (
        <div className="toast-stack" aria-live="polite">
          <div className="toast">{toastMessage}</div>
        </div>
      )}

      <ExportModal
        onCapturePng={() => engineRef.current?.capturePng(true)}
        onExportGlb={() => engineRef.current?.exportGlb() ?? Promise.resolve()}
      />
    </div>
  );
};

export default App;
