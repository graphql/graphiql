import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { StorageAPI } from '@graphiql/toolkit';
import { HistoryStore } from '../context';

const mockState = vi.hoisted(() => ({
  isFetching: true,
  activeTabIndex: 0,
  shouldPersistHeaders: false,
  tabs: [] as Array<{
    query: string | null;
    variables: string | null;
    headers: string | null;
    operationName: string | null;
  }>,
  storage: null as unknown,
}));

vi.mock('@graphiql/react', async () => {
  const originalModule = await vi.importActual('@graphiql/react');
  return {
    ...originalModule,
    useGraphiQL(selector: (state: typeof mockState) => unknown) {
      return selector(mockState);
    },
  };
});

const mockQuery = 'query Test { test }';

const mockHeaders = JSON.stringify({ Authorization: 'Bearer secret' });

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

function runOperation(shouldPersistHeaders: boolean) {
  const storage = createStorage();
  mockState.shouldPersistHeaders = shouldPersistHeaders;
  mockState.storage = storage;
  mockState.tabs = [
    {
      query: mockQuery,
      variables: null,
      headers: mockHeaders,
      operationName: 'Test',
    },
  ];
  render(
    <HistoryStore>
      <div />
    </HistoryStore>,
  );
  return JSON.parse(storage.get('queries')!).queries;
}

describe('HistoryStore', () => {
  it('does not save headers in history when shouldPersistHeaders is off', () => {
    const [item] = runOperation(false);
    expect(item.query).toBe(mockQuery);
    expect(item).not.toHaveProperty('headers');
  });

  it('saves headers in history when shouldPersistHeaders is on', () => {
    const [item] = runOperation(true);
    expect(item.query).toBe(mockQuery);
    expect(item.headers).toBe(mockHeaders);
  });
});
