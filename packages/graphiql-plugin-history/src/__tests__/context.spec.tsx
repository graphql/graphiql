import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, renderHook } from '@testing-library/react';
import { StorageAPI } from '@graphiql/toolkit';
import { HistoryStore, useHistoryActions } from '../context';

const headers = '{"Authorization":"Bearer secret"}';

const state = vi.hoisted(() => ({
  isFetching: false,
  shouldPersistHeaders: false,
  storage: null as unknown,
}));

vi.mock('@graphiql/react', async () => {
  const originalModule = await vi.importActual('@graphiql/react');
  return {
    ...originalModule,
    useGraphiQL() {
      return {
        isFetching: state.isFetching,
        shouldPersistHeaders: state.shouldPersistHeaders,
        storage: state.storage,
        activeTabIndex: 0,
        tabs: [
          {
            query: '{ user { id } }',
            variables: null,
            headers,
            operationName: null,
          },
        ],
      };
    },
  };
});

function createStorage() {
  const map = new Map<string, string>();
  return new StorageAPI({
    getItem: key => map.get(key) ?? null,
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

function savedHeaders(storage: StorageAPI, key: 'queries' | 'favorites') {
  const raw = storage.get(key);
  const items: { headers?: string }[] = raw ? JSON.parse(raw)[key] : [];
  return items.map(item => item.headers);
}

describe('HistoryStore', () => {
  let storage: StorageAPI;

  beforeEach(() => {
    storage = createStorage();
    state.storage = storage;
    state.isFetching = true;
  });

  it('records a run without its headers when shouldPersistHeaders is off', () => {
    state.shouldPersistHeaders = false;
    render(<HistoryStore>{null}</HistoryStore>);
    expect(savedHeaders(storage, 'queries')).toEqual([undefined]);
  });

  it('records a run with its headers when shouldPersistHeaders is on', () => {
    state.shouldPersistHeaders = true;
    render(<HistoryStore>{null}</HistoryStore>);
    expect(savedHeaders(storage, 'queries')).toEqual([headers]);
  });

  it('removes headers saved earlier when shouldPersistHeaders is off', () => {
    const item = { query: '{ me { id } }', headers };
    storage.set('queries', JSON.stringify({ queries: [item] }));
    storage.set('favorites', JSON.stringify({ favorites: [item] }));
    state.isFetching = false;
    state.shouldPersistHeaders = false;
    render(<HistoryStore>{null}</HistoryStore>);
    expect(savedHeaders(storage, 'queries')).toEqual([undefined]);
    expect(savedHeaders(storage, 'favorites')).toEqual([undefined]);
  });

  it.each([
    [false, [undefined]],
    [true, [headers]],
  ])(
    'applies shouldPersistHeaders=%s to rows that the exported actions write',
    (shouldPersistHeaders, expected) => {
      state.isFetching = false;
      state.shouldPersistHeaders = shouldPersistHeaders;
      const { result } = renderHook(() => useHistoryActions(), {
        wrapper: ({ children }) => <HistoryStore>{children}</HistoryStore>,
      });

      act(() => {
        result.current.addToHistory({ query: '{ user { id } }', headers });
        result.current.toggleFavorite({ query: '{ me { id } }', headers });
      });

      expect(savedHeaders(storage, 'queries')).toEqual(expected);
      expect(savedHeaders(storage, 'favorites')).toEqual(expected);
    },
  );
});
