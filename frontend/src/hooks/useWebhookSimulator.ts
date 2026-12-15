import { useState, useCallback } from 'react';
import type { PipelineStep, ScenarioKey, StatusCodeBadge } from '../types';
import { PRESETS } from '../constants/presets';
import { apiClient } from '../api/client';

const IDLE: PipelineStep = { state: 'idle', text: 'IDLE' };

export function useWebhookSimulator(onNotify?: (msg: string, type?: 'success' | 'error' | 'info') => void) {
  const [currentPreset, setCurrentPreset] = useState<ScenarioKey>('lead-enrichment');
  const [locationId, setLocationId] = useState(PRESETS['lead-enrichment'].locationId);
  const [eventType, setEventType] = useState(PRESETS['lead-enrichment'].eventType);
  const [jsonText, setJsonText] = useState(JSON.stringify(PRESETS['lead-enrichment'].payload, null, 2));
  const [signingSecret, setSigningSecret] = useState('');
  const [stepHmac, setStepHmac] = useState<PipelineStep>(IDLE);
  const [stepIdem, setStepIdem] = useState<PipelineStep>(IDLE);
  const [stepQueue, setStepQueue] = useState<PipelineStep>(IDLE);
  const [stepN8n, setStepN8n] = useState<PipelineStep>(IDLE);
  const [responseTime, setResponseTime] = useState('?');
  const [statusCodeBadge, setStatusCodeBadge] = useState<StatusCodeBadge>({ text: 'Ready', type: '' });
  const [serverResponseJson, setServerResponseJson] = useState('// Submit a webhook to see the API response.');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectPreset = useCallback((key: ScenarioKey) => {
    const preset = PRESETS[key];
    setCurrentPreset(key);
    setLocationId(preset.locationId);
    setEventType(preset.eventType);
    setJsonText(JSON.stringify(preset.payload, null, 2));
  }, []);

  const resetToPreset = useCallback(() => {
    selectPreset(currentPreset);
  }, [selectPreset, currentPreset]);

  const fireWebhook = useCallback(async (isDuplicateTest = false) => {
    let payload: Record<string, unknown>;
    try {
      const value: unknown = JSON.parse(jsonText);
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error();
      payload = { ...value, type: eventType.trim() };
    } catch {
      onNotify?.('Enter a valid JSON object for the webhook payload.', 'error');
      return;
    }
    if (!locationId.trim() || !eventType.trim()) {
      onNotify?.('Enter a location ID and an event type.', 'error');
      return;
    }

    setIsSubmitting(true);
    setStatusCodeBadge({ text: 'Submitting?', type: '' });
    setResponseTime('?');
    setServerResponseJson('// Waiting for the API response.');
    setStepHmac({ state: 'running', text: 'AWAITING API' });
    setStepIdem(IDLE);
    setStepQueue(IDLE);
    setStepN8n(IDLE);

    const submit = () => apiClient.sendGhlWebhook(locationId.trim(), payload, signingSecret);
    let first: Awaited<ReturnType<typeof submit>> | undefined;
    try {
      first = await submit();
      const replay = isDuplicateTest && first.res.ok && first.data.success ? await submit() : null;
      const { res, data, elapsedMs } = replay ?? first;
      const result = data.data;
      const accepted = res.ok && data.success && (result?.status === 'QUEUED' || result?.status === 'IGNORED');
      setResponseTime(elapsedMs + 'ms');
      setStatusCodeBadge({
        text: (res.status + ' ' + res.statusText).trim(),
        type: accepted ? 'badge-success' : 'badge-error',
      });
      setServerResponseJson(JSON.stringify(replay ? { first: first.data, replay: replay.data } : data, null, 2));

      if (!accepted || !result) {
        setStepHmac({ state: res.status === 401 ? 'error' : 'idle', text: res.status === 401 ? 'REJECTED' : 'NOT REPORTED' });
        onNotify?.(data.message || 'API did not acknowledge the webhook.', 'error');
        return;
      }

      setStepHmac(result.signatureVerified
        ? { state: 'success', text: 'VERIFIED' }
        : { state: 'idle', text: result.signatureVerified === false ? 'NOT VERIFIED' : 'NOT REPORTED' });
      const duplicate = result.status === 'IGNORED' && result.isDuplicate;
      setStepIdem({ state: 'success', text: duplicate ? 'DUPLICATE IGNORED' : 'ACCEPTED' });
      setStepQueue(duplicate ? { state: 'idle', text: 'SKIPPED' } : { state: 'success', text: 'QUEUED' });
      setStepN8n({ state: 'idle', text: duplicate ? 'SKIPPED' : 'NOT CONFIRMED' });
      onNotify?.(data.message || (duplicate ? 'Duplicate ignored.' : 'Event queued.'), duplicate ? 'info' : 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to submit the webhook';
      setStatusCodeBadge({ text: first ? 'Replay failed' : 'Request failed', type: 'badge-error' });
      setServerResponseJson(JSON.stringify(first ? { first: first.data, replayError: message } : { error: message }, null, 2));
      setStepHmac({ state: 'idle', text: 'NOT REPORTED' });
      onNotify?.(message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  }, [jsonText, locationId, eventType, signingSecret, onNotify]);

  return {
    currentPreset, locationId, eventType, jsonText, signingSecret, isSubmitting,
    stepHmac, stepIdem, stepQueue, stepN8n, responseTime, statusCodeBadge, serverResponseJson,
    setLocationId, setEventType, setJsonText, setSigningSecret, selectPreset, resetToPreset, fireWebhook,
  };
}
