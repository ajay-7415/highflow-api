import { EventsResource } from '../src/resources/events.resource';
import { HttpClient } from '../src/http';

describe('EventsResource (Unit)', () => {
  let mockFetch: jest.Mock;
  let client: HttpClient;
  let events: EventsResource;

  beforeEach(() => {
    mockFetch = jest.fn();
    client = new HttpClient({ token: 'test-jwt', fetch: mockFetch as any });
    events = new EventsResource(client);
  });

  it('should list events with filters', async () => {
    let capturedUrl = '';
    mockFetch.mockImplementationOnce(async (url) => {
      capturedUrl = url;
      return {
        ok: true,
        status: 200,
        headers: new Map(),
        json: async () => ({
          success: true,
          data: {
            items: [{ id: 'evt_1', eventType: 'ContactCreated', status: 'COMPLETED' }],
            total: 1,
            limit: 50,
            offset: 0,
          },
        }),
      };
    });

    const res = await events.list({ eventType: 'ContactCreated', status: 'COMPLETED' });
    expect(res.items.length).toBe(1);
    expect(capturedUrl).toContain('eventType=ContactCreated');
    expect(capturedUrl).toContain('status=COMPLETED');
  });

  it('should get event by id', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Map(),
      json: async () => ({
        success: true,
        data: { id: 'evt_1', eventType: 'ContactCreated', status: 'COMPLETED' },
      }),
    });

    const evt = await events.getById('evt_1');
    expect(evt.id).toBe('evt_1');
    expect(evt.eventType).toBe('ContactCreated');
  });

  it('should return cleanup function for subscribe and handle streamed chunks', async () => {
    const encoder = new TextEncoder();
    const sseChunk = encoder.encode('event: message\ndata: {"status":"SUCCESS","id":"evt_99"}\n\n');

    let isDone = false;
    const mockReader = {
      read: jest.fn().mockImplementation(async () => {
        if (!isDone) {
          isDone = true;
          return { value: sseChunk, done: false };
        }
        return { value: undefined, done: true };
      }),
    };

    const originalFetch = globalThis.fetch;
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      body: {
        getReader: () => mockReader,
      },
    }) as any;

    const onEvent = jest.fn();
    const onOpen = jest.fn();

    const unsubscribe = events.subscribe({
      onEvent,
      onOpen,
    });

    expect(typeof unsubscribe).toBe('function');

    // Wait microtask tick for async stream consumption
    await new Promise((r) => setTimeout(r, 50));

    expect(onOpen).toHaveBeenCalled();
    expect(onEvent).toHaveBeenCalledWith({ status: 'SUCCESS', id: 'evt_99' });

    unsubscribe();
    globalThis.fetch = originalFetch;
  });
});
