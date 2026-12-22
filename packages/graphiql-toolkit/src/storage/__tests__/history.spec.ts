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

    describe('for rows that differed only in their headers', () => {
      const setUp = () => {
        const storage = createStorage();
        storage.set(
          'queries',
          JSON.stringify({
            queries: [
              { query, label: 'A', headers: '{"X-Env":"a"}' },
              { query, label: 'B', headers: '{"X-Env":"b"}' },
            ],
          }),
        );
        new HistoryStore(storage, 20).clearHeaders();
        const store = new HistoryStore(storage, 20);
        expect(store.history.items.map(item => item.headers)).toEqual([
          undefined,
          undefined,
        ]);
        return store;
      };

      it('favorites the selected row after clearing headers and reloading', () => {
        const store = setUp();

        store.toggleFavorite(store.history.items[1]!);

        expect(store.history.items.map(item => item.label)).toEqual(['A']);
        expect(store.favorite.items.map(item => item.label)).toEqual(['B']);
      });

      it('deletes the selected row after clearing headers and reloading', () => {
        const store = setUp();

        store.deleteHistory(store.history.items[1]!);

        expect(store.history.items.map(item => item.label)).toEqual(['A']);
      });

      it('edits the label of the selected row after clearing headers and reloading', () => {
        const store = setUp();

        store.editLabel({ ...store.history.items[1]!, label: 'C' });

        expect(store.history.items.map(item => item.label)).toEqual(['A', 'C']);
      });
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
