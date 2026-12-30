import React from 'react';
import {
  Armchair,
  BookOpen,
  Cpu,
  Flag,
  Frame,
  Lamp,
  Layers,
  Minus,
  Monitor,
  RectangleHorizontal,
  Shield,
  Sofa,
  Square,
  Trees,
  User,
  Users,
} from 'lucide-react';
import { PROP_CATALOG, useBoothStore } from '../store/useBoothStore';
import { PropKind } from '../types/scene';

const CATEGORY_LABELS: { id: 'tables' | 'banners' | 'people' | 'extras'; title: string }[] = [
  { id: 'tables', title: 'Tables & Counters' },
  { id: 'banners', title: 'Banners & Signage' },
  { id: 'people', title: 'Dummy People (Scale)' },
  { id: 'extras', title: 'Extras & Lighting' },
];

function getPropIcon(kind: PropKind): React.ReactNode {
  switch (kind) {
    case 'reception_counter':
      return <RectangleHorizontal size={15} />;
    case 'meeting_table':
      return <Armchair size={15} />;
    case 'cocktail_table':
      return <Square size={15} />;
    case 'plinth':
      return <Layers size={15} />;
    case 'rollup_banner':
      return <Frame size={15} />;
    case 'lightbox_banner':
      return <Frame size={15} />;
    case 'hanging_banner':
      return <Minus size={15} />;
    case 'tv_stand':
      return <Monitor size={15} />;
    case 'flag_banner':
      return <Flag size={15} />;
    case 'partition_wall':
      return <RectangleHorizontal size={15} />;
    case 'person_standing':
    case 'person_presenting':
    case 'person_inspecting':
    case 'person_delta':
      return <User size={15} />;
    case 'person_seated':
      return <Users size={15} />;
    case 'sample_machine':
      return <Cpu size={15} />;
    case 'plant':
      return <Trees size={15} />;
    case 'brochure_rack':
      return <BookOpen size={15} />;
    case 'stanchion':
      return <Shield size={15} />;
    case 'sofa':
      return <Sofa size={15} />;
    case 'spotlight':
      return <Lamp size={15} />;
    default:
      return <Square size={15} />;
  }
}

export const PropsTab: React.FC = () => {
  const { addProp } = useBoothStore();

  return (
    <>
      {CATEGORY_LABELS.map((cat) => {
        const entries = PROP_CATALOG.filter((p) => p.category === cat.id);
        return (
          <div className="section" key={cat.id}>
            <span className="section-title">{cat.title}</span>
            <div className="prop-grid">
              {entries.map((p) => (
                <button
                  key={p.kind}
                  id={`btn-add-prop-${p.kind}`}
                  className="prop-card"
                  onClick={() => addProp(p.kind)}
                >
                  <div className="prop-card-icon">{getPropIcon(p.kind)}</div>
                  <div className="prop-card-name">{p.name}</div>
                  <div className="prop-card-meta">{p.dims}</div>
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
};
