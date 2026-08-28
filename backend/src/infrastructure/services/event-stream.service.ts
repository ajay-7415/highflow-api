import { singleton } from 'tsyringe';
import { Response } from 'express';
import crypto from 'crypto';
import { AppLogger } from '../../shared/logger/logger';

export interface StreamClient {
  id: string;
  res: Response;
  connectedAt: Date;
}

@singleton()
export class EventStreamService {
  private clients: Map<string, StreamClient> = new Map();
  private heartbeatInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.startHeartbeat();
  }

  private startHeartbeat(): void {
    if (this.heartbeatInterval) return;
    this.heartbeatInterval = setInterval(() => {
      this.sendHeartbeat();
    }, 15000);
    if (this.heartbeatInterval.unref) {
      this.heartbeatInterval.unref();
    }
  }

  public addClient(res: Response, clientId = crypto.randomUUID()): string {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const client: StreamClient = {
      id: clientId,
      res,
      connectedAt: new Date(),
    };

    this.clients.set(clientId, client);
    AppLogger.info(`SSE Client connected: ${clientId}. Total active stream clients: ${this.clients.size}`);

    this.sendToClient(client, 'connected', {
      clientId,
      timestamp: new Date().toISOString(),
      activeClients: this.clients.size,
    });

    res.on('close', () => {
      this.removeClient(clientId);
    });

    return clientId;
  }

  public removeClient(clientId: string): void {
    if (this.clients.has(clientId)) {
      this.clients.delete(clientId);
      AppLogger.info(`SSE Client disconnected: ${clientId}. Remaining: ${this.clients.size}`);
    }
  }

  public broadcast(eventName: string, data: any): void {
    if (this.clients.size === 0) return;

    for (const client of this.clients.values()) {
      this.sendToClient(client, eventName, data);
    }
  }

  private sendToClient(client: StreamClient, eventName: string, data: any): void {
    try {
      const payload = typeof data === 'string' ? data : JSON.stringify(data);
      client.res.write(`event: ${eventName}\ndata: ${payload}\n\n`);
    } catch (err: any) {
      AppLogger.warn(`Failed to write to SSE client ${client.id}: ${err.message}`);
      this.removeClient(client.id);
    }
  }

  private sendHeartbeat(): void {
    if (this.clients.size === 0) return;
    for (const client of this.clients.values()) {
      try {
        client.res.write(`:keep-alive ${Date.now()}\n\n`);
      } catch {
        this.removeClient(client.id);
      }
    }
  }

  public getActiveClientCount(): number {
    return this.clients.size;
  }

  public shutdown(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
    for (const [id, client] of this.clients.entries()) {
      try {
        client.res.end();
      } catch {
        // Safe swallow on shutdown
      }
      this.clients.delete(id);
    }
  }
}
