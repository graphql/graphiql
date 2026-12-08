import { describe, it, expect } from 'vitest';
import { StorageAPI } from '../base';
import { HistoryStore } from '../history';

function createStorage() {
  const map = new Map<string, string>();
  return new StorageAPI({
    getItem(key) {
      return map.get(key) ?? null;
    },
    setItem(key, value) {
      map.set(key, value);
    },
    removeItem(key) {
      map.delete(key);
    },
    clear() {
      map.clear();
    },
    get length() {
      return map.size;
    },
  });
}

describe('HistoryStore', () => {
  describe('updateHistory', () => {
    const query = 'query GetUser { user { id } } mutation UpdateUser { id }';

    it('records the type of the executed operation', () => {
      const store = new HistoryStore(createStorage(), 20);
      store.updateHistory({ query, operationName: 'UpdateUser' });
      expect(store.history.items[0]?.operation).toBe('mutation');
    });

    it('falls back to the first operation when no name matches', () => {
      const store = new HistoryStore(createStorage(), 20);
      store.updateHistory({ query });
      expect(store.history.items[0]?.operation).toBe('query');
    });
  });

  describe('clearHeaders', () => {
    const query = '{ user { id } }';
    const headers = '{"Authorization":"Bearer secret"}';

    it('removes the headers from saved history and favorites', () => {
      const storage = createStorage();
      const store = new HistoryStore(storage, 20);
      store.updateHistory({ query, headers });
      store.toggleFavorite({ query: '{ me { id } }', headers });

      expect(store.clearHeaders()).toBe(true);

      expect(store.queries.map(item => item.headers)).toEqual([
        undefined,
        undefined,
      ]);
      expect(storage.get('queries')).not.toContain('secret');
      expect(storage.get('favorites')).not.toContain('secret');
      const reloaded = new HistoryStore(storage, 20);
      expect(reloaded.queries.map(item => item.query)).toEqual([
        query,
        '{ me { id } }',
      ]);
    });

    it('leaves the storage alone when no item has headers', () => {
      const storage = createStorage();
      const store = new HistoryStore(storage, 20);
      store.updateHistory({ query });
      const saved = storage.get('queries');

      expect(store.clearHeaders()).toBe(false);
      expect(storage.get('queries')).toBe(saved);
    });
  });
});
