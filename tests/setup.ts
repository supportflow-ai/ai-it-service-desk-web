import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest';
import { server } from './mocks/server';
import { sessionStore } from '@/features/auth/lib/sessionStore';
import { configureSessionClient } from '@/app/configureSessionClient';
import { cleanupTestQueryClients } from './queryClientRegistry';

// Under parallel load a render can take longer than the 1s Testing Library default.
// Wait up to 5s for DOM-ready signals instead of failing with a query error.
configure({ asyncUtilTimeout: 5000 });

// jsdom 28's Blob has no stream(), which Node 22's Response (used by MSW for XHR responseType "blob") calls.
if (typeof Blob !== 'undefined' && typeof Blob.prototype.stream !== 'function') {
  Object.defineProperty(Blob.prototype, 'stream', {
    configurable: true,
    writable: true,
    value: function stream(this: Blob) {
      return new ReadableStream<Uint8Array>({
        start: async (controller) => {
          controller.enqueue(new Uint8Array(await this.arrayBuffer()));
          controller.close();
        },
      });
    },
  });
}

// jsdom has no Web Locks. Cross-tab exclusion is tested in Chromium with and without Web Locks.
if (typeof navigator !== 'undefined' && !navigator.locks) {
  Object.defineProperty(navigator, 'locks', {
    configurable: true,
    value: { request: (_name: string, _options: LockOptions, task: () => Promise<unknown>) => task() },
  });
}

// Node 22+ introduces an experimental global `localStorage` getter that returns undefined without --localstorage-file.
// Ensure a standard Storage implementation is available globally and on window.
class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  getItem(key: string): string | null { return this.data.get(key) ?? null; }
  setItem(key: string, value: string): void { this.data.set(key, String(value)); }
  removeItem(key: string): void { this.data.delete(key); }
  clear(): void { this.data.clear(); }
  key(index: number): string | null { return Array.from(this.data.keys())[index] ?? null; }
  get length(): number { return this.data.size; }
}

const mockStorage = new MemoryStorage();
Object.defineProperty(globalThis, 'localStorage', {
  value: mockStorage,
  writable: true,
  configurable: true,
});
if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'localStorage', {
    value: mockStorage,
    writable: true,
    configurable: true,
  });
}

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
  Object.defineProperty(window, 'matchMedia', { writable: true, value: (query: string) => ({
    matches: false, media: query, onchange: null, addListener() {}, removeListener() {},
    addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false,
  }) });
  // jsdom does not implement pseudo-element computed styles used by Ant Design.
  const getComputedStyle = window.getComputedStyle;
  window.getComputedStyle = (element) => getComputedStyle(element);
});
beforeEach(() => {
  sessionStore.clear();
  configureSessionClient('http://localhost/api');
});
afterEach(async () => {
  cleanup();
  await cleanupTestQueryClients();
  server.resetHandlers();
  localStorage.clear();
});
afterAll(() => server.close());
