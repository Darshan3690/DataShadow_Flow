import type { WireXrayEvent } from '../types/datashadow';

type Listener = (events: WireXrayEvent[]) => void;

const MAX_EVENTS = 25;
let installed = false;
let events: WireXrayEvent[] = [];
const listeners = new Set<Listener>();

function emit() {
  for (const listener of listeners) {
    listener(events);
  }
}

export function subscribeWireXray(listener: Listener): () => void {
  listeners.add(listener);
  listener(events);
  return () => {
    listeners.delete(listener);
  };
}

export function clearWireXray(): void {
  events = [];
  emit();
}

/**
 * Installs a lightweight fetch interceptor for /api/* calls so the UI
 * can stream live outgoing wire payloads and server responses in-app.
 */
export function installWireXrayInterceptor(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  const originalFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (!url.startsWith('/api')) {
      return originalFetch(input, init);
    }

    const method = (init?.method ?? 'GET').toUpperCase();
    const requestPreview = typeof init?.body === 'string' ? init.body : '';
    const requestBytes = new TextEncoder().encode(requestPreview).length;
    const start = performance.now();

    try {
      const response = await originalFetch(input, init);
      const durationMs = Math.round(performance.now() - start);
      let responsePreview = '';
      try {
        responsePreview = await response.clone().text();
      } catch {
        responsePreview = '[unreadable]';
      }

      events = [
        {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          timestamp: new Date().toLocaleTimeString(),
          method,
          url,
          status: response.status,
          durationMs,
          requestBytes,
          requestPreview,
          responsePreview,
        },
        ...events,
      ].slice(0, MAX_EVENTS);
      emit();
      return response;
    } catch (err) {
      const durationMs = Math.round(performance.now() - start);
      events = [
        {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          timestamp: new Date().toLocaleTimeString(),
          method,
          url,
          status: 'BLOCKED_OR_OFFLINE' as const,
          durationMs,
          requestBytes,
          requestPreview,
          responsePreview: err instanceof Error ? err.message : 'Network error',
        },
        ...events,
      ].slice(0, MAX_EVENTS);
      emit();
      throw err;
    }
  };
}
