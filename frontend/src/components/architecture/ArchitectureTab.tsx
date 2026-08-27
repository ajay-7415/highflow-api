import React from 'react';
import { BLUEPRINTS } from '../../constants/presets';

export const ArchitectureTab: React.FC = React.memo(() => {
  return (
    <div className="panel">
      <div className="panel-header">
        <h2>📐 Clean Architecture & Production Blueprints</h2>
        <p className="panel-desc">
          End-to-end integration topology and pre-built workflow blueprints included in this project.
        </p>
      </div>

      <div className="blueprints-grid">
        {BLUEPRINTS.map((bp) => (
          <div key={bp.id} className="blueprint-card">
            <div className="blueprint-badge">{bp.badge}</div>
            <h3>{bp.title}</h3>
            <p>{bp.description}</p>
            <div className="blueprint-tags">
              {bp.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
});

ArchitectureTab.displayName = 'ArchitectureTab';
