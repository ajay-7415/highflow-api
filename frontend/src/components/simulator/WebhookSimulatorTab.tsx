import React, { type ChangeEvent } from 'react';
import type { ScenarioKey, PipelineStep, StatusCodeBadge } from '../../types';
import { PresetSelector } from './PresetSelector';
import { PipelineTracker } from './PipelineTracker';
import { ResponseViewer } from './ResponseViewer';

interface WebhookSimulatorTabProps {
  currentPreset: ScenarioKey;
  locationId: string;
  eventType: string;
  jsonText: string;
  isSubmitting: boolean;
  stepHmac: PipelineStep;
  stepIdem: PipelineStep;
  stepQueue: PipelineStep;
  stepN8n: PipelineStep;
  responseTime: string;
  statusCodeBadge: StatusCodeBadge;
  serverResponseJson: string;
  onSelectPreset: (key: ScenarioKey) => void;
  onResetPreset: () => void;
  onLocationIdChange: (val: string) => void;
  onEventTypeChange: (val: string) => void;
  onJsonTextChange: (val: string) => void;
  onFireWebhook: (isDuplicateTest?: boolean) => void;
}

export const WebhookSimulatorTab: React.FC<WebhookSimulatorTabProps> = React.memo(
  ({
    currentPreset,
    locationId,
    eventType,
    jsonText,
    isSubmitting,
    stepHmac,
    stepIdem,
    stepQueue,
    stepN8n,
    responseTime,
    statusCodeBadge,
    serverResponseJson,
    onSelectPreset,
    onResetPreset,
    onLocationIdChange,
    onEventTypeChange,
    onJsonTextChange,
    onFireWebhook,
  }) => {
    return (
      <div className="simulator-layout">
        {/* Left Panel: Request Configuration */}
        <div className="panel">
          <div className="panel-header">
            <h2>⚡ GHL Webhook Dispatcher</h2>
            <p className="panel-desc">
              Test live webhook ingestion, HMAC check, and n8n dispatch in real time.
            </p>
          </div>

          <PresetSelector currentPreset={currentPreset} onSelectPreset={onSelectPreset} />

          <div className="form-row">
            <div className="form-group">
              <label>GHL Location ID:</label>
              <input
                type="text"
                className="input-text"
                value={locationId}
                onChange={(e: ChangeEvent<HTMLInputElement>) => onLocationIdChange(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Event Type:</label>
              <input
                type="text"
                className="input-text"
                value={eventType}
                onChange={(e: ChangeEvent<HTMLInputElement>) => onEventTypeChange(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <div className="label-with-action">
              <label>Webhook JSON Payload:</label>
              <button type="button" className="btn-text" onClick={onResetPreset}>
                Reset to Preset
              </button>
            </div>
            <textarea
              className="input-textarea"
              rows={10}
              value={jsonText}
              onChange={(e: ChangeEvent<HTMLTextAreaElement>) => onJsonTextChange(e.target.value)}
              spellCheck={false}
            />
          </div>

          <div className="action-bar">
            <button
              type="button"
              className="btn btn-primary btn-lg"
              disabled={isSubmitting}
              onClick={() => onFireWebhook(false)}
            >
              {isSubmitting ? '⏳ Ingesting...' : '🚀 Fire Synthetic GHL Webhook'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={isSubmitting}
              onClick={() => onFireWebhook(true)}
            >
              🔁 Test Idempotency (Fire 2x)
            </button>
          </div>
        </div>

        {/* Right Panel: Execution Telemetry */}
        <div className="panel">
          <div className="panel-header">
            <h2>📊 Real-Time Execution Pipeline</h2>
            <p className="panel-desc">Visual execution steps and server telemetry.</p>
          </div>

          <PipelineTracker
            stepHmac={stepHmac}
            stepIdem={stepIdem}
            stepQueue={stepQueue}
            stepN8n={stepN8n}
          />

          <ResponseViewer
            responseTime={responseTime}
            statusCodeBadge={statusCodeBadge}
            serverResponseJson={serverResponseJson}
          />
        </div>
      </div>
    );
  },
);

WebhookSimulatorTab.displayName = 'WebhookSimulatorTab';
