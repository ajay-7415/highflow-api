import { useState, useCallback } from 'react';
import type { TabType, WorkflowRoute } from './types';
import { useToast } from './hooks/useToast';
import { useSystemHealth } from './hooks/useSystemHealth';
import { useWorkflowRoutes } from './hooks/useWorkflowRoutes';
import { useDlq } from './hooks/useDlq';
import { useWebhookSimulator } from './hooks/useWebhookSimulator';
import { useEventStream } from './hooks/useEventStream';
import { Navbar } from './components/layout/Navbar';
import { MetricsGrid } from './components/layout/MetricsGrid';
import { TabNavigation } from './components/layout/TabNavigation';
import { ToastContainer } from './components/common/ToastContainer';
import { WebhookSimulatorTab } from './components/simulator/WebhookSimulatorTab';
import { RoutesTab } from './components/routes/RoutesTab';
import { DlqTab } from './components/dlq/DlqTab';
import { ArchitectureTab } from './components/architecture/ArchitectureTab';

export function App() {
  const [activeTab, setActiveTab] = useState<TabType>('simulator');

  // Custom Domain Hooks
  const { toasts, showToast } = useToast();
  const { isLive: systemLive, isChecking: isHealthChecking } = useSystemHealth(15000);
  const stream = useEventStream();
  const { routes, isLoading: isRoutesLoading, refreshRoutes } = useWorkflowRoutes();
  const { dlqStats, isLoading: isDlqLoading, refreshDlq, purgeDlq } = useDlq();

  const simulator = useWebhookSimulator(showToast);

  const handleTabChange = useCallback(
    (tab: TabType) => {
      setActiveTab(tab);
      if (tab === 'routes') refreshRoutes();
      if (tab === 'dlq') refreshDlq();
    },
    [refreshRoutes, refreshDlq],
  );

  const handlePurgeDlq = useCallback(async () => {
    const success = await purgeDlq();
    if (success) {
      showToast('Dead-Letter Queue purged successfully', 'success');
    }
  }, [purgeDlq, showToast]);

  const handleTestRoute = useCallback(
    (route: WorkflowRoute) => {
      showToast(`Triggered test dispatch for route: ${route.name}`, 'info');
    },
    [showToast],
  );

  return (
    <div className="app-container">
      <div className="bg-glow bg-glow-1"></div>
      <div className="bg-glow bg-glow-2"></div>

      {/* Top Navbar */}
      <Navbar systemLive={systemLive} isChecking={isHealthChecking} streamLive={stream.isConnected} />

      {/* High-Level Overview Metrics */}
      <MetricsGrid
        systemLive={systemLive}
        routesCount={routes.length}
        dlqCount={dlqStats.count}
      />

      {/* Navigation Switcher */}
      <TabNavigation activeTab={activeTab} onTabChange={handleTabChange} />

      {/* Main Tab Views */}
      <main className="tab-content">
        {activeTab === 'simulator' && (
          <WebhookSimulatorTab
            currentPreset={simulator.currentPreset}
            locationId={simulator.locationId}
            eventType={simulator.eventType}
            jsonText={simulator.jsonText}
            isSubmitting={simulator.isSubmitting}
            stepHmac={simulator.stepHmac}
            stepIdem={simulator.stepIdem}
            stepQueue={simulator.stepQueue}
            stepN8n={simulator.stepN8n}
            responseTime={simulator.responseTime}
            statusCodeBadge={simulator.statusCodeBadge}
            serverResponseJson={simulator.serverResponseJson}
            onSelectPreset={simulator.selectPreset}
            onResetPreset={simulator.resetToPreset}
            onLocationIdChange={simulator.setLocationId}
            onEventTypeChange={simulator.setEventType}
            onJsonTextChange={simulator.setJsonText}
            onFireWebhook={simulator.fireWebhook}
          />
        )}

        {activeTab === 'routes' && (
          <RoutesTab
            routes={routes}
            isLoading={isRoutesLoading}
            onRefresh={refreshRoutes}
            onTestRoute={handleTestRoute}
          />
        )}

        {activeTab === 'dlq' && (
          <DlqTab
            dlqStats={dlqStats}
            isLoading={isDlqLoading}
            onRefresh={refreshDlq}
            onPurge={handlePurgeDlq}
          />
        )}

        {activeTab === 'architecture' && <ArchitectureTab />}
      </main>

      {/* Global Notifications */}
      <ToastContainer toasts={toasts} />
    </div>
  );
}

export default App;
