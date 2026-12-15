import React from 'react';
import type { WorkflowRoute } from '../../types';

interface RoutesTabProps {
  routes: WorkflowRoute[] | null;
  isLoading?: boolean;
  onRefresh: () => void;
  error: string | null;
}

export const RoutesTab: React.FC<RoutesTabProps> = React.memo(
  ({ routes, isLoading, onRefresh, error }) => {
    return (
      <div className="panel">
        <div className="panel-header-flex">
          <div>
            <h2>🔀 Registered n8n Workflow Routes</h2>
            <p className="panel-desc">
              Dynamic event-to-webhook routing rules mapped by event type and tag filters.
            </p>
          </div>
          <div className="header-actions">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={isLoading}
              onClick={onRefresh}
            >
              {isLoading ? 'Refreshing...' : '🔄 Refresh Routes'}
            </button>
          </div>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Route Name</th>
                <th>Trigger Event</th>
                <th>Target n8n Webhook</th>
                <th>Filter Tag</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {routes?.length ? (
                routes.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.name}</strong>
                    </td>
                    <td>
                      <code>{r.eventType}</code>
                    </td>
                    <td>
                      <span style={{ color: '#38bdf8' }}>{r.n8nWebhookUrl}</span>
                    </td>
                    <td>
                      <span className="badge-tag">{r.filterTag || 'None'}</span>
                    </td>
                    <td>
                      <span style={{ color: r.isActive ? '#10b981' : '#f59e0b', fontWeight: 600 }}>
                        {r.isActive ? 'ACTIVE' : 'DISABLED'}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="text-center empty-state">
                    {isLoading ? 'Loading routes?' : error ?? 'No workflow routes registered.'}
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

RoutesTab.displayName = 'RoutesTab';
