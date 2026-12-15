import type { WorkflowRoute, DlqStats } from '../types';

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

  async getDlqStats(): Promise<DlqStats> {
    const res = await fetch(getUrl('/api/v1/dlq/stats'));
    if (!res.ok) throw new Error(`Failed to fetch DLQ stats: ${res.statusText}`);
    const json: ApiResponse<DlqStats> = await res.json();
    return json.data || { count: 0, entries: [] };
  },

  async purgeDlq(): Promise<void> {
    const res = await fetch(getUrl('/api/v1/dlq/purge'), { method: 'DELETE' });
    if (!res.ok) throw new Error(`Failed to purge DLQ: ${res.statusText}`);
  },

  async sendGhlWebhook(
    locationId: string,
    payload: Record<string, any>,
    signature = 'mock_valid_signature_hash',
  ): Promise<{ res: Response; data: any }> {
    const url = getUrl(`/api/v1/webhooks/ghl/${encodeURIComponent(locationId)}`);
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-GHL-Signature': signature,
      },
      body: JSON.stringify(payload),
    });
    let data: any;
    try {
      data = await res.json();
    } catch {
      const text = await res.text().catch(() => '');
      data = { success: res.ok, message: text || res.statusText };
    }
    return { res, data };
  },
};
