import React from 'react';
import type { PipelineStep } from '../../types';

interface PipelineTrackerProps {
  stepHmac: PipelineStep;
  stepIdem: PipelineStep;
  stepQueue: PipelineStep;
  stepN8n: PipelineStep;
}

export const PipelineTracker: React.FC<PipelineTrackerProps> = React.memo(
  ({ stepHmac, stepIdem, stepQueue, stepN8n }) => {
    return (
      <div className="pipeline-tracker">
        <div className={`pipeline-step step-${stepHmac.state}`}>
          <div className="step-badge">1</div>
          <div className="step-content">
            <h4>HMAC Signature & Payload Validation</h4>
            <p>Verifies SHA256 signature and validates schema with Zod</p>
          </div>
          <div className="step-status">{stepHmac.text}</div>
        </div>

        <div className={`pipeline-step step-${stepIdem.state}`}>
          <div className="step-badge">2</div>
          <div className="step-content">
            <h4>Idempotency Deduplication Check</h4>
            <p>Calculates SHA fingerprint to prevent double processing</p>
          </div>
          <div className="step-status">{stepIdem.text}</div>
        </div>

        <div className={`pipeline-step step-${stepQueue.state}`}>
          <div className="step-badge">3</div>
          <div className="step-content">
            <h4>Async Event Queue Buffering</h4>
            <p>Publishes event to in-memory bus; returns instant 200 OK</p>
          </div>
          <div className="step-status">{stepQueue.text}</div>
        </div>

        <div className={`pipeline-step step-${stepN8n.state}`}>
          <div className="step-badge">4</div>
          <div className="step-content">
            <h4>n8n Route Match & Workflow Dispatch</h4>
            <p>Matches tags and dispatches HTTP POST to n8n webhook</p>
          </div>
          <div className="step-status">{stepN8n.text}</div>
        </div>
      </div>
    );
  },
);

PipelineTracker.displayName = 'PipelineTracker';
