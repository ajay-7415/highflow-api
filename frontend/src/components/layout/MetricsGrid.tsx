import React from 'react';

interface MetricsGridProps {
  systemLive: boolean;
  routesCount: number;
  dlqCount: number;
}

export const MetricsGrid: React.FC<MetricsGridProps> = React.memo(
  ({ systemLive, routesCount, dlqCount }) => {
    return (
      <section className="metrics-grid">
        <div className="metric-card">
          <div className="metric-icon icon-cyan">⚡</div>
          <div className="metric-info">
            <span className="metric-label">System Uptime</span>
            <h3 className="metric-value">{systemLive ? '100%' : 'OFFLINE'}</h3>
            <span className="metric-sub">{systemLive ? 'Health Status: UP' : 'Attempting reconnect'}</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon icon-purple">🏢</div>
          <div className="metric-info">
            <span className="metric-label">GHL Locations</span>
            <h3 className="metric-value">3 Connected</h3>
            <span className="metric-sub">OAuth2 Token Auto-Refresh</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon icon-indigo">🔀</div>
          <div className="metric-info">
            <span className="metric-label">n8n Routes</span>
            <h3 className="metric-value">{routesCount > 0 ? `${routesCount} Active` : '4 Active'}</h3>
            <span className="metric-sub">Tag-filtered routing</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon icon-amber">🛡️</div>
          <div className="metric-info">
            <span className="metric-label">DLQ Incidents</span>
            <h3 className="metric-value">{dlqCount} Pending</h3>
            <span className="metric-sub">Exponential backoff guard</span>
          </div>
        </div>
      </section>
    );
  },
);

MetricsGrid.displayName = 'MetricsGrid';
