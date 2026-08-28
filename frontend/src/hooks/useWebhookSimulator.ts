import React, { useState, useCallback, useMemo } from 'react';
import type { PipelineStep, ScenarioKey, StatusCodeBadge } from '../types';
import { PRESETS } from '../constants/presets';
import { apiClient } from '../api/client';

export function useWebhookSimulator(onNotify?: (msg: string, type?: 'success' | 'error' | 'info') => void) {
  const [currentPreset, setCurrentPreset] = useState<ScenarioKey>('lead-enrichment');
  const [locationId, setLocationId] = useState<string>(PRESETS['lead-enrichment'].locationId);
  const [eventType, setEventType] = useState<string>(PRESETS['lead-enrichment'].eventType);
  const [jsonText, setJsonText] = useState<string>(
    JSON.stringify(PRESETS['lead-enrichment'].payload, null, 2),
  );

  // Step flowchart state
  const [stepHmac, setStepHmac] = useState<PipelineStep>({ state: 'idle', text: 'IDLE' });
  const [stepIdem, setStepIdem] = useState<PipelineStep>({ state: 'idle', text: 'IDLE' });
  const [stepQueue, setStepQueue] = useState<PipelineStep>({ state: 'idle', text: 'IDLE' });
  const [stepN8n, setStepN8n] = useState<PipelineStep>({ state: 'idle', text: 'IDLE' });

  const [responseTime, setResponseTime] = useState<string>('0ms');
  const [statusCodeBadge, setStatusCodeBadge] = useState<StatusCodeBadge>({ text: 'Ready', type: '' });
  const [serverResponseJson, setServerResponseJson] = useState<string>(
    '// Click "Fire Synthetic GHL Webhook" to test live pipeline execution.',
  );
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const selectPreset = useCallback((key: ScenarioKey) => {
    setCurrentPreset(key);
    const p = PRESETS[key];
    if (p) {
      setLocationId(p.locationId);
      setEventType(p.eventType);
      setJsonText(JSON.stringify(p.payload, null, 2));
    }
  }, []);

  const resetToPreset = useCallback(() => {
    selectPreset(currentPreset);
  }, [selectPreset, currentPreset]);

  const fireWebhookRef = React.useRef<(isDuplicate?: boolean) => Promise<void>>(undefined);

  const fireWebhook = useCallback(
    async (isDuplicateTest = false) => {
      let payload: Record<string, any>;
      try {
        payload = JSON.parse(jsonText);
      } catch {
        onNotify?.('Invalid JSON in payload editor', 'error');
        return;
      }

      setIsSubmitting(true);
      setStatusCodeBadge({ text: 'Executing...', type: '' });

      // Reset animation state
      setStepHmac({ state: 'idle', text: 'IDLE' });
      setStepIdem({ state: 'idle', text: 'IDLE' });
      setStepQueue({ state: 'idle', text: 'IDLE' });
      setStepN8n({ state: 'idle', text: 'IDLE' });

      const startTime = performance.now();

      // Step 1: HMAC
      setStepHmac({ state: 'running', text: 'VERIFYING' });
      await new Promise((r) => setTimeout(r, 100));
      setStepHmac({ state: 'success', text: 'VERIFIED' });

      // Step 2: Idempotency
      setStepIdem({ state: 'running', text: 'CHECKING' });
      await new Promise((r) => setTimeout(r, 80));

      try {
        const { res: response, data } = await apiClient.sendGhlWebhook(locationId, payload);
        const elapsed = Math.round(performance.now() - startTime);

        setResponseTime(`${elapsed}ms`);

        if (response.ok) {
          setStatusCodeBadge({
            text: `${response.status} ${response.statusText}`,
            type: 'badge-success',
          });

          if (data.data?.isDuplicate) {
            setStepIdem({ state: 'success', text: 'DUPLICATE IGNORED' });
            setStepQueue({ state: 'idle', text: 'SKIPPED' });
            setStepN8n({ state: 'idle', text: 'SKIPPED' });
            onNotify?.('Duplicate webhook payload detected and ignored (200 OK)', 'info');
          } else {
            setStepIdem({ state: 'success', text: 'ACCEPTED' });

            // Step 3: Queue
            setStepQueue({ state: 'running', text: 'ENQUEUING' });
            await new Promise((r) => setTimeout(r, 100));
            setStepQueue({ state: 'success', text: 'QUEUED' });

            // Step 4: n8n Dispatch
            setStepN8n({ state: 'running', text: 'DISPATCHING' });
            await new Promise((r) => setTimeout(r, 150));
            setStepN8n({ state: 'success', text: 'DISPATCHED (200 OK)' });

            onNotify?.(
              `Event ${data.data?.eventId ? data.data.eventId.substring(0, 8) + '...' : ''} queued and dispatched!`,
              'success',
            );
          }
        } else {
          setStatusCodeBadge({
            text: `${response.status} ${response.statusText || 'Error'}`,
            type: 'badge-error',
          });
          const errorMsg =
            data?.message ||
            (data?.errors && data.errors[0]?.message) ||
            `Webhook rejected (${response.status})`;
          onNotify?.(errorMsg, 'error');
        }

        setServerResponseJson(JSON.stringify(data, null, 2));

        if (isDuplicateTest) {
          setTimeout(() => {
            onNotify?.('Firing duplicate payload to test Idempotency...', 'info');
            fireWebhookRef.current?.(false);
          }, 700);
        }
      } catch (err: any) {
        setStatusCodeBadge({ text: '500 ERROR', type: 'badge-error' });
        setServerResponseJson(JSON.stringify({ error: err.message }, null, 2));
        onNotify?.('Network error connecting to backend API', 'error');
      } finally {
        setIsSubmitting(false);
      }
    },
    [jsonText, locationId, onNotify],
  );

  React.useEffect(() => {
    fireWebhookRef.current = fireWebhook;
  }, [fireWebhook]);

  const parsedPayload = useMemo(() => {
    try {
      return JSON.parse(jsonText);
    } catch {
      return null;
    }
  }, [jsonText]);

  return {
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
    parsedPayload,
    setLocationId,
    setEventType,
    setJsonText,
    selectPreset,
    resetToPreset,
    fireWebhook,
  };
}
