import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest';
import { server } from './mocks/server';
import { sessionStore } from '@/features/auth';
import { configureApiClient } from '@/shared/api/apiClient';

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
  configureApiClient({
    baseURL: 'http://localhost/api',
    getAccessToken: () => sessionStore.getSnapshot().token,
    getRefreshToken: () => sessionStore.getSnapshot().refreshToken,
    getSessionVersion: () => sessionStore.getSnapshot().version,
    onUnauthorized: sessionStore.expire,
    onTokenRefreshed: (token, refreshToken) => sessionStore.setTokens(token, refreshToken),
    syncSession: sessionStore.syncFromStorage,
  });
});
afterEach(() => { cleanup(); server.resetHandlers(); localStorage.clear(); });
afterAll(() => server.close());
