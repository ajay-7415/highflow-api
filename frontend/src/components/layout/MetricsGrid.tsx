import React from 'react';

interface MetricsGridProps {
  uptimeSeconds: number | null;
  ready: boolean | null;
  isChecking: boolean;
  routesCount: number | null;
  dlqCount: number | null;
}

function formatUptime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  if (hours > 0) return hours + 'h ' + minutes + 'm';
  if (minutes > 0) return minutes + 'm';
  return Math.floor(seconds) + 's';
}

export const MetricsGrid: React.FC<MetricsGridProps> = React.memo(
  ({ uptimeSeconds, ready, isChecking, routesCount, dlqCount }) => {
    return (
      <section className="metrics-grid">
        <div className="metric-card">
          <div className="metric-icon icon-cyan">⚡</div>
          <div className="metric-info">
            <span className="metric-label">Process Uptime</span>
            <h3 className="metric-value">{uptimeSeconds === null ? (isChecking ? 'Checking?' : 'Unavailable') : formatUptime(uptimeSeconds)}</h3>
            <span className="metric-sub">Time since the API started</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon icon-purple">🏢</div>
          <div className="metric-info">
            <span className="metric-label">API Readiness</span>
            <h3 className="metric-value">{ready === true ? 'Ready' : ready === false ? 'Not ready' : isChecking ? 'Checking?' : 'Unavailable'}</h3>
            <span className="metric-sub">Service readiness probe</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon icon-indigo">🔀</div>
          <div className="metric-info">
            <span className="metric-label">n8n Routes</span>
            <h3 className="metric-value">{routesCount === null ? 'Unavailable' : routesCount + ' Active'}</h3>
            <span className="metric-sub">Tag-filtered routing</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon icon-amber">🛡️</div>
          <div className="metric-info">
            <span className="metric-label">DLQ Incidents</span>
            <h3 className="metric-value">{dlqCount === null ? 'Unavailable' : dlqCount + ' Pending'}</h3>
            <span className="metric-sub">Events in the dead-letter queue</span>
          </div>
        </div>
      </section>
    );
  },
);

MetricsGrid.displayName = 'MetricsGrid';
