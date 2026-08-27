import React from 'react';
import type { TabType } from '../../types';

interface TabNavigationProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export const TabNavigation: React.FC<TabNavigationProps> = React.memo(({ activeTab, onTabChange }) => {
  return (
    <nav className="tabs-nav">
      <button
        className={`tab-btn ${activeTab === 'simulator' ? 'active' : ''}`}
        onClick={() => onTabChange('simulator')}
      >
        <span>⚡</span> Live Webhook Simulator
      </button>
      <button
        className={`tab-btn ${activeTab === 'routes' ? 'active' : ''}`}
        onClick={() => onTabChange('routes')}
      >
        <span>🔀</span> Workflow Routes
      </button>
      <button
        className={`tab-btn ${activeTab === 'dlq' ? 'active' : ''}`}
        onClick={() => onTabChange('dlq')}
      >
        <span>🛡️</span> Dead-Letter Queue (DLQ)
      </button>
      <button
        className={`tab-btn ${activeTab === 'architecture' ? 'active' : ''}`}
        onClick={() => onTabChange('architecture')}
      >
        <span>📐</span> Architecture & Blueprints
      </button>
    </nav>
  );
});

TabNavigation.displayName = 'TabNavigation';
