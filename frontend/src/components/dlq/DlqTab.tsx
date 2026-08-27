import React from 'react';
import type { DlqStats } from '../../types';

interface DlqTabProps {
  dlqStats: DlqStats;
  isLoading?: boolean;
  onRefresh: () => void;
  onPurge: () => void;
}

export const DlqTab: React.FC<DlqTabProps> = React.memo(
  ({ dlqStats, isLoading, onRefresh, onPurge }) => {
    return (
      <div className="panel">
        <div className="panel-header-flex">
          <div>
            <h2>🛡️ Dead-Letter Queue (DLQ) & Resilience Inspector</h2>
            <p className="panel-desc">
              Events that exceeded maximum retry attempts with exponential backoff.
            </p>
          </div>
          <div className="header-actions">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={isLoading}
              onClick={onRefresh}
            >
              {isLoading ? 'Refreshing...' : '🔄 Refresh'}
            </button>
            <button
              type="button"
              className="btn btn-danger"
              disabled={isLoading || dlqStats.count === 0}
              onClick={onPurge}
            >
              🗑️ Purge DLQ
            </button>
          </div>
        </div>

        <div className="dlq-stats-bar">
          <div className="dlq-stat-item">
            <span className="dlq-stat-label">Total Failed Events:</span>
            <span className="dlq-stat-value">{dlqStats.count}</span>
          </div>
          <div className="dlq-stat-item">
            <span className="dlq-stat-label">Max Retries Before DLQ:</span>
            <span className="dlq-stat-value">5 Attempts</span>
          </div>
          <div className="dlq-stat-item">
            <span className="dlq-stat-label">Backoff Policy:</span>
            <span className="dlq-stat-value">Exponential + Jitter</span>
          </div>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Event ID</th>
                <th>Event Type</th>
                <th>Location</th>
                <th>Retries</th>
                <th>Last Error</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {dlqStats.entries && dlqStats.entries.length > 0 ? (
                dlqStats.entries.map((e) => (
                  <tr key={e.id}>
                    <td>
                      <code>{e.id.substring(0, 8)}...</code>
                    </td>
                    <td>
                      <code>{e.eventType}</code>
                    </td>
                    <td>{e.locationId}</td>
                    <td>
                      <strong style={{ color: '#f59e0b' }}>
                        {e.retryCount} / {e.maxRetries || 5}
                      </strong>
                    </td>
                    <td style={{ color: '#f43f5e' }}>{e.error || 'Connection timeout'}</td>
                    <td>
                      <span className="badge-tag">QUARANTINED</span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="text-center empty-state">
                    No failed events in Dead-Letter Queue. System is healthy and resilient.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  },
);

DlqTab.displayName = 'DlqTab';
