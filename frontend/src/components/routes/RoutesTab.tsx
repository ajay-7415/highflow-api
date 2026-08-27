import React from 'react';
import type { WorkflowRoute } from '../../types';

interface RoutesTabProps {
  routes: WorkflowRoute[];
  isLoading?: boolean;
  onRefresh: () => void;
  onTestRoute?: (route: WorkflowRoute) => void;
}

export const RoutesTab: React.FC<RoutesTabProps> = React.memo(
  ({ routes, isLoading, onRefresh, onTestRoute }) => {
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
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {routes.length > 0 ? (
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
                      <span style={{ color: '#10b981', fontWeight: 600 }}>
                        {r.isActive ? 'ACTIVE' : 'DISABLED'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onTestRoute?.(r)}
                      >
                        ⚡ Test
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
              ) : (
                <>
                  {(() => {
                    const n8nBase =
                      typeof window !== 'undefined' && window.location.hostname !== 'localhost'
                        ? 'https://n8n.highflow.io/webhook'
                        : 'http://localhost:5678/webhook';

                    return (
                      <>
                        <tr>
                          <td>
                            <strong>AI Lead Scoring Route</strong>
                          </td>
                          <td>
                            <code>ContactCreated</code>
                          </td>
                          <td>
                            <span style={{ color: '#38bdf8' }}>
                              {`${n8nBase}/lead-enrichment`}
                            </span>
                          </td>
                          <td>
                            <span className="badge-tag">VIP</span>
                          </td>
                          <td>
                            <span style={{ color: '#10b981', fontWeight: 600 }}>ACTIVE</span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() =>
                                onTestRoute?.({
                                  id: 'default-1',
                                  name: 'AI Lead Scoring Route',
                                  eventType: 'ContactCreated',
                                  n8nWebhookUrl: `${n8nBase}/lead-enrichment`,
                                  isActive: true,
                                })
                              }
                            >
                              ⚡ Test
                            </button>
                          </td>
                        </tr>
                        <tr>
                          <td>
                            <strong>Missed Call AI Auto-Responder</strong>
                          </td>
                          <td>
                            <code>InboundMessage</code>
                          </td>
                          <td>
                            <span style={{ color: '#38bdf8' }}>
                              {`${n8nBase}/missed-call`}
                            </span>
                          </td>
                          <td>
                            <span className="badge-tag">MISSED_CALL</span>
                          </td>
                          <td>
                            <span style={{ color: '#10b981', fontWeight: 600 }}>ACTIVE</span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() =>
                                onTestRoute?.({
                                  id: 'default-2',
                                  name: 'Missed Call AI Auto-Responder',
                                  eventType: 'InboundMessage',
                                  n8nWebhookUrl: `${n8nBase}/missed-call`,
                                  isActive: true,
                                })
                              }
                            >
                              ⚡ Test
                            </button>
                          </td>
                        </tr>
                        <tr>
                          <td>
                            <strong>Stripe Checkout WON Sync</strong>
                          </td>
                          <td>
                            <code>OpportunityStageChanged</code>
                          </td>
                          <td>
                            <span style={{ color: '#38bdf8' }}>
                              {`${n8nBase}/stripe-sync`}
                            </span>
                          </td>
                          <td>
                            <span className="badge-tag">STRIPE</span>
                          </td>
                          <td>
                            <span style={{ color: '#10b981', fontWeight: 600 }}>ACTIVE</span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() =>
                                onTestRoute?.({
                                  id: 'default-3',
                                  name: 'Stripe Checkout WON Sync',
                                  eventType: 'OpportunityStageChanged',
                                  n8nWebhookUrl: `${n8nBase}/stripe-sync`,
                                  isActive: true,
                                })
                              }
                            >
                              ⚡ Test
                            </button>
                          </td>
                        </tr>
                      </>
                    );
                  })()}
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  },
);

RoutesTab.displayName = 'RoutesTab';
