import type { WorkflowRoute } from '../types';

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  (typeof window !== 'undefined' && window.location.hostname !== 'localhost'
    ? 'https://highflow-api.onrender.com'
    : '')
).replace(/\/$/, '');

const getUrl = (endpoint: string): string => `${API_BASE}${endpoint}`;

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  statusCode?: number;
}

interface WebhookIngestResult {
  eventId: string;
  status: 'QUEUED' | 'IGNORED';
  isDuplicate: boolean;
  signatureVerified?: boolean;
}

async function signWebhook(body: string, secret: string): Promise<string> {
  if (!crypto.subtle) throw new Error('Webhook signing requires HTTPS or localhost.');
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(body));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export const apiClient = {
  async getHealth(signal?: AbortSignal): Promise<number | null> {
    try {
      const res = await fetch(getUrl('/health'), { signal });
      if (!res.ok) return null;
      const { success, data }: ApiResponse<{ status: string; uptime: number }> = await res.json();
      return success && data?.status === 'UP' && Number.isFinite(data.uptime) && data.uptime >= 0
        ? data.uptime
        : null;
    } catch {
      return null;
    }
  },

  async getReadiness(signal?: AbortSignal): Promise<boolean | null> {
    try {
      const res = await fetch(getUrl('/ready'), { signal });
      if (res.status === 503) return false;
      if (!res.ok) return null;
      const { success, data }: ApiResponse<{ status: string }> = await res.json();
      return success && data?.status === 'READY' ? true : null;
    } catch {
      return null;
    }
  },

  async getRoutes(): Promise<WorkflowRoute[]> {
    const res = await fetch(getUrl('/api/v1/n8n/routes'));
    if (!res.ok) throw new Error(`Failed to fetch routes: ${res.statusText}`);
    const json: ApiResponse<WorkflowRoute[]> = await res.json();
    if (!json.success || !Array.isArray(json.data)) throw new Error('Invalid routes response');
    return json.data;
  },

  async getDlqStats(): Promise<number> {
    const res = await fetch(getUrl('/api/v1/dlq/stats'));
    if (!res.ok) throw new Error('Failed to fetch DLQ stats (' + res.status + ')');
    const { success, data }: ApiResponse<{ totalDlqEvents: number }> = await res.json();
    if (!success || !data || !Number.isSafeInteger(data.totalDlqEvents) || data.totalDlqEvents < 0) {
      throw new Error('Invalid DLQ statistics response');
    }
    return data.totalDlqEvents;
  },

  async sendGhlWebhook(locationId: string, payload: Record<string, unknown>, signingSecret?: string) {
    const url = getUrl('/api/v1/webhooks/ghl/' + encodeURIComponent(locationId));
    const body = JSON.stringify(payload);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (signingSecret) headers['X-GHL-Signature'] = await signWebhook(body, signingSecret);

    const start = performance.now();
    const res = await fetch(url, { method: 'POST', headers, body });
    const raw = await res.text();
    const elapsedMs = Math.round(performance.now() - start);
    let data: ApiResponse<WebhookIngestResult>;
    try {
      data = JSON.parse(raw) ?? { success: false, message: 'Empty webhook response' };
    } catch {
      data = { success: false, message: raw || res.statusText };
    }
    return { res, data, elapsedMs };
  },
};
