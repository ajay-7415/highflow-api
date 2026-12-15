import React from 'react';

interface DlqTabProps {
  count: number | null;
  isLoading: boolean;
  error: string | null;
  onRefresh: () => void;
}

export const DlqTab: React.FC<DlqTabProps> = React.memo(({ count, isLoading, error, onRefresh }) => (
  <div className="panel">
    <div className="panel-header-flex">
      <div>
        <h2>Dead-Letter Queue</h2>
        <p className="panel-desc">
          Administrator access is required to inspect, retry, or purge individual events in Swagger.
        </p>
      </div>
      <button type="button" className="btn btn-secondary" disabled={isLoading} onClick={onRefresh}>
        {isLoading ? 'Refreshing?' : 'Refresh'}
      </button>
    </div>
    <div className="dlq-stats-bar" aria-live="polite">
      <div className="dlq-stat-item">
        <span className="dlq-stat-label">Events in the queue</span>
        <span className="dlq-stat-value">{count ?? (isLoading ? 'Loading?' : 'Unavailable')}</span>
      </div>
    </div>
    {error && <p role="alert">{error}</p>}
  </div>
));

DlqTab.displayName = 'DlqTab';
