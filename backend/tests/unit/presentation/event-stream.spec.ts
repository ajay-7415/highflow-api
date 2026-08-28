import 'reflect-metadata';
import { EventStreamService } from '../../../src/infrastructure/services/event-stream.service';

describe('EventStreamService (Unit)', () => {
  let streamService: EventStreamService;

  beforeEach(() => {
    streamService = new EventStreamService();
  });

  afterEach(() => {
    streamService.shutdown();
  });

  it('should register client and send initial handshake event', () => {
    const writes: string[] = [];
    const headers: Record<string, string> = {};

    const mockRes = {
      setHeader: (key: string, val: string) => {
        headers[key] = val;
      },
      flushHeaders: jest.fn(),
      write: (data: string) => {
        writes.push(data);
        return true;
      },
      on: jest.fn(),
      end: jest.fn(),
    } as any;

    const clientId = streamService.addClient(mockRes);

    expect(clientId).toBeDefined();
    expect(headers['Content-Type']).toBe('text/event-stream');
    expect(headers['Cache-Control']).toContain('no-cache');
    expect(headers['Connection']).toBe('keep-alive');
    expect(streamService.getActiveClientCount()).toBe(1);

    expect(writes.length).toBeGreaterThan(0);
    expect(writes[0]).toContain('event: connected');
    expect(writes[0]).toContain(clientId);
  });

  it('should broadcast events to all active clients', () => {
    const writes1: string[] = [];
    const writes2: string[] = [];

    const mockRes1 = {
      setHeader: jest.fn(),
      flushHeaders: jest.fn(),
      write: (data: string) => {
        writes1.push(data);
        return true;
      },
      on: jest.fn(),
      end: jest.fn(),
    } as any;

    const mockRes2 = {
      setHeader: jest.fn(),
      flushHeaders: jest.fn(),
      write: (data: string) => {
        writes2.push(data);
        return true;
      },
      on: jest.fn(),
      end: jest.fn(),
    } as any;

    streamService.addClient(mockRes1);
    streamService.addClient(mockRes2);

    expect(streamService.getActiveClientCount()).toBe(2);

    streamService.broadcast('event:published', { id: 'evt-123', eventType: 'contact.created' });

    expect(writes1.some((w) => w.includes('event: published') || w.includes('evt-123'))).toBe(true);
    expect(writes2.some((w) => w.includes('event: published') || w.includes('evt-123'))).toBe(true);
  });

  it('should remove client when removeClient is called or connection closes', () => {
    let closeCallback: (() => void) | undefined;
    const mockRes = {
      setHeader: jest.fn(),
      flushHeaders: jest.fn(),
      write: jest.fn(),
      on: (event: string, cb: () => void) => {
        if (event === 'close') closeCallback = cb;
      },
      end: jest.fn(),
    } as any;

    const clientId = streamService.addClient(mockRes);
    expect(streamService.getActiveClientCount()).toBe(1);

    if (closeCallback) {
      closeCallback();
    } else {
      streamService.removeClient(clientId);
    }

    expect(streamService.getActiveClientCount()).toBe(0);
  });
});
