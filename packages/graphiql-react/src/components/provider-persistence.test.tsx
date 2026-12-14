import { Suspense, type ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { StorageAPI } from '@graphiql/toolkit';
import { GraphiQLProvider, useGraphiQL } from './provider';
import { STORAGE_KEY } from '../constants';
import type { SlicesWithActions } from '../types';
import { createTab, serializeTabState } from '../utility/tabs';

vi.mock('../stores/monaco', () => {
  const state = { actions: { async initialize() {} } };
  return {
    monacoStore: { getState: () => state, subscribe: () => () => {} },
    useMonaco: (selector?: (value: typeof state) => unknown) =>
      selector ? selector(state) : state,
  };
});

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
});

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it.each([
  ['tree', 'json'],
  ['json', 'json'],
  ['table', 'table'],
])('restores a saved %s response view as %s', (saved, expected) => {
  const storage = new StorageAPI(localStorage);
  storage.set(STORAGE_KEY.responseView, saved);

  const { result } = renderHook(
    () => useGraphiQL(state => state.responseView),
    {
      wrapper: ({ children }) => (
        <GraphiQLProvider
          fetcher={async () => ({ data: {} })}
          schema={null}
          storage={localStorage}
        >
          {children}
        </GraphiQLProvider>
      ),
    },
  );

  expect(result.current).toBe(expected);
  expect(storage.get(STORAGE_KEY.responseView)).toBe(expected);
});

it('does not overwrite a completed save from an abandoned render', () => {
  const storage = new StorageAPI(localStorage);
  let suspend = true;
  const pending = new Promise(() => {});
  function PendingChild() {
    if (suspend) {
      throw pending;
    }
    return null;
  }
  const { result, rerender } = renderHook(() => useGraphiQL(state => state), {
    wrapper: ({ children }) => (
      <Suspense fallback={null}>
        <GraphiQLProvider
          fetcher={async () => ({ data: {} })}
          schema={null}
          initialQuery="query Older { hello }"
          storage={localStorage}
        >
          <PendingChild />
          {children}
        </GraphiQLProvider>
      </Suspense>
    ),
  });
  suspend = false;
  rerender();
  const query = 'query Saved { hello counter }';
  const tabId = result.current.tabs[0]!.id;
  act(() => {
    result.current.actions.setEditor({
      queryEditor: {
        getValue: () => query,
      } as SlicesWithActions['queryEditor'],
    });
    result.current.actions.markTabSaved(tabId);
    vi.advanceTimersByTime(500);
  });

  const saved = JSON.parse(storage.get(STORAGE_KEY.tabs)!);
  expect(saved.tabs[saved.activeTabIndex]).toMatchObject({
    id: tabId,
    query,
    lastSavedQuery: query,
  });
});

it('restores a cleared query as empty after a reload before the tab is stored again', () => {
  const storage = new StorageAPI(localStorage);
  const variables = '{"id":1}';
  storage.set(STORAGE_KEY.query, '{ old }');
  storage.set(STORAGE_KEY.variables, variables);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <GraphiQLProvider
      fetcher={async () => ({ data: {} })}
      schema={null}
      storage={localStorage}
    >
      {children}
    </GraphiQLProvider>
  );
  const first = renderHook(() => useGraphiQL(state => state), { wrapper });
  act(() => {
    vi.advanceTimersByTime(500);
  });
  expect(first.result.current.tabs).toHaveLength(1);

  // What the operation editor does 100 ms after the query is cleared: the
  // empty value removes the query key, and the active tab gets the empty query.
  act(() => {
    storage.set(STORAGE_KEY.query, '');
    first.result.current.actions.updateActiveTabValues({ query: '' });
  });
  expect(storage.get(STORAGE_KEY.query)).toBeNull();
  first.unmount();

  // Reload before the debounced tab write would have run.
  const second = renderHook(() => useGraphiQL(state => state), { wrapper });
  const { tabs, activeTabIndex, initialQuery } = second.result.current;
  expect(tabs).toHaveLength(1);
  expect(tabs[activeTabIndex]!.query).toBe('');
  expect(initialQuery).toBe('');
});

it.each([
  ['keeps the stored active tab on a plain reload', undefined, 0],
  ['selects the tab that matches explicit initial variables', '{"id":1}', 1],
])('%s', (_name, initialVariables, expectedIndex) => {
  const storage = new StorageAPI(localStorage);
  const variables = '{"id":1}';
  const tabs = [
    createTab({ query: '{ field }', variables }),
    createTab({ variables }),
  ];
  storage.set(STORAGE_KEY.tabs, serializeTabState({ tabs, activeTabIndex: 0 }));
  storage.set(STORAGE_KEY.variables, variables);

  const { result } = renderHook(() => useGraphiQL(state => state), {
    wrapper: ({ children }) => (
      <GraphiQLProvider
        fetcher={async () => ({ data: {} })}
        schema={null}
        initialVariables={initialVariables}
        storage={localStorage}
      >
        {children}
      </GraphiQLProvider>
    ),
  });

  const { tabs: restored, activeTabIndex } = result.current;
  expect(restored).toHaveLength(2);
  expect(restored[activeTabIndex]!.id).toBe(tabs[expectedIndex]!.id);
});
