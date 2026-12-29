import React from 'react';
import { Box, Cpu, Image, Layers } from 'lucide-react';
import { useBoothStore } from '../store/useBoothStore';
import { DrawerTab, formatArea } from '../types/scene';
import { BoothTab } from './BoothTab';
import { GraphicsTab } from './GraphicsTab';
import { CadImportTab } from './CadImportTab';
import { PropsTab } from './PropsTab';

interface LeftDrawerProps {
  onImportCadFiles: (files: FileList | File[]) => void;
}

const TABS: { id: DrawerTab; label: string; icon: React.ReactNode }[] = [
  { id: 'booth', label: 'Booth', icon: <Box size={15} /> },
  { id: 'graphics', label: 'Graphics', icon: <Image size={15} /> },
  { id: 'cad', label: 'CAD', icon: <Cpu size={15} /> },
  { id: 'props', label: 'Props', icon: <Layers size={15} /> },
];

export const LeftDrawer: React.FC<LeftDrawerProps> = ({ onImportCadFiles }) => {
  const { activeTab, drawerOpen, booth, items, units, outOfBoundsIds, setActiveTab, setDrawerOpen } =
    useBoothStore();

  return (
    <>
      {!drawerOpen && (
        <button
          className="btn glass-panel drawer-reopen-btn"
          onClick={() => setDrawerOpen(true)}
        >
          <Box size={14} />
          <span>Builder</span>
        </button>
      )}

      <aside
        className={`left-drawer glass-panel ${drawerOpen ? '' : 'collapsed'}`}
        aria-label="Booth Builder Drawer"
      >
        <nav className="drawer-tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              role="tab"
              aria-selected={activeTab === t.id}
              className={`drawer-tab ${activeTab === t.id ? 'active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </nav>

        <div className="drawer-body">
          {activeTab === 'booth' && <BoothTab />}
          {activeTab === 'graphics' && <GraphicsTab />}
          {activeTab === 'cad' && <CadImportTab onImportFiles={onImportCadFiles} />}
          {activeTab === 'props' && <PropsTab />}
        </div>

        <div className="drawer-footer">
          <span>
            <strong>{items.length}</strong> items · {formatArea(booth.width * booth.length, units)}
          </span>
          {outOfBoundsIds.length > 0 ? (
            <span className="obj-badge warn">{outOfBoundsIds.length} outside booth</span>
          ) : (
            <span style={{ color: 'var(--success)', fontWeight: 600 }}>All inside</span>
          )}
        </div>
      </aside>
    </>
  );
};
