import type { StateCreator } from 'zustand';
import type {
  FragmentDefinitionNode,
  OperationDefinitionNode,
  DocumentNode,
} from 'graphql';
import type { OperationFacts } from 'graphql-language-service';
import {
  type TransportResponse,
  getSelectedOperationName,
  MaybePromise,
  mergeAst,
} from '@graphiql/toolkit';
import { print } from 'graphql';
import { getOperationFacts } from 'graphql-language-service';
import {
  createTab,
  setPropertiesInActiveTab,
  TabDefinition,
  TabsState,
  TabState,
  clearHeadersFromTabs,
  serializeTabState,
} from '../utility/tabs';
import type { SlicesWithActions, MonacoEditor } from '../types';
import { debounce, formatJSONC } from '../utility';
import { STORAGE_KEY } from '../constants';
import { monacoStore } from './monaco';

export interface EditorSlice extends TabsState {
  /**
   * Unique ID of the GraphiQL instance, which will be suffixed to the URIs for operations,
   * variables, headers, and response editors.
   *
   * @see https://github.com/microsoft/monaco-editor#uris
   */
  uriInstanceId: string;
  /**
   * The Monaco Editor instance used in the request headers editor, used to edit HTTP headers.
   */
  headerEditor?: MonacoEditor;

  /**
   * The Monaco Editor instance used in the operation editor.
   */
  queryEditor?: MonacoEditor;

  /**
   * The Monaco Editor instance used in the response editor.
   */
  responseEditor?: MonacoEditor;

  /**
   * The Monaco Editor instance used in the variables editor.
   */
  variableEditor?: MonacoEditor;

  /**
   * The contents of the request headers editor when initially rendering the provider
   * component.
   */
  initialHeaders: string;

  /**
   * The contents of the operation editor when initially rendering the provider
   * component.
   */
  initialQuery: string;

  /**
   * The contents of the variables editor when initially rendering the provider
   * component.
   */
  initialVariables: string;

  /**
   * A map of fragment definitions using the fragment name as a key which are
   * made available to include in the query.
   */
  externalFragments: Map<string, FragmentDefinitionNode>;

  /**
   * If the contents of the request headers editor are persisted in storage.
   */
  shouldPersistHeaders: boolean;

  /**
   * The initial content of the operation editor when loading GraphiQL and there is
   * no saved query in storage and no `initialQuery` prop.
   *
   * This value is used only for the first tab. Additional tabs will open with
   * an empty operation editor.
   *
   * @default "# Welcome to GraphiQL..."
   */
  defaultQuery?: string;

  /**
   * Invoked when the operation name changes. Possible triggers are:
   * - Editing the contents of the operation editor
   * - Selecting an operation for execution in a document that contains multiple
   *   operation definitions
   * @param operationName - The operation name after it has been changed.
   */
  onEditOperationName?(operationName: string): void;

  /**
   * Invoked when the state of the tabs changes. Possible triggers are:
   * - Updating any editor contents inside the currently active tab
   * - Adding a tab
   * - Switching to a different tab
   * - Closing a tab
   * @param tabState - The tab state after it has been updated.
   */
  onTabChange?(tabState: TabsState): void;

  /**
   * Headers to be set when opening a new tab.
   */
  defaultHeaders?: string;

  /**
   * Invoked when the current contents of the operation editor are copied to the
   * clipboard.
   * @param query - The content that has been copied.
   */
  onCopyQuery?: (query: string) => void;

  /**
   * Registered save handler. The dirty-state dot and Save button appear only
   * when a plugin registers one.
   */
  saveHandlers: Set<SaveHandler>;

  /** IDs of tabs whose save handler has not finished. */
  savingTabIds: Set<string>;
  /** The most recent save failure, shown beside the Save action. */
  saveError: string | null;

  /**
   * Invoked when the prettify callback is invoked.
   * @param query - The current value of the operation editor.
   * @default
   * import prettier from 'prettier/standalone'
   *
   * prettier.format(query, { parser: 'graphql' })
   * @returns The formatted query.
   */
  onPrettifyQuery: (query: string) => MaybePromise<string>;

  // Operation facts that are derived from the operation editor.

  /**
   * @remarks from graphiql 5
   */
  documentAST?: OperationFacts['documentAST'];

  /**
   * @remarks from graphiql 5
   */
  operationName?: string;

  /**
   * @remarks from graphiql 5
   */
  operations?: OperationFacts['operations'];
}

export interface EditorActions {
  /**
   * Add a new tab.
   */
  addTab(): void;

  /**
   * Switch to a different tab.
   * @param index - The index of the tab that should be switched to.
   */
  changeTab(index: number): void;

  /**
   * Move a tab to a new spot.
   * @param newOrder - The new order for the tabs.
   */
  moveTab(newOrder: TabState[]): void;

  /**
   * Close a tab. If the currently active tab is closed, the tab before it will
   * become active. If there is no tab before the closed one, the tab after it
   * will become active.
   * @param index - The index of the tab that should be closed.
   */
  closeTab(index: number): void;

  /**
   * Update the state for the tab that is currently active. This will be
   * reflected in the `tabs` object and the state will be persisted in storage
   * (if available).
   * @param partialTab - A partial tab state object that will override the
   * current values. The properties `id`, `hash` and `title` cannot be changed.
   */
  updateActiveTabValues(
    partialTab: Partial<Omit<TabState, 'id' | 'hash' | 'title'>>,
  ): void;

  /**
   * Set the Monaco Editor instance used in the specified editor.
   */
  setEditor(
    state: Pick<
      EditorSlice,
      'headerEditor' | 'queryEditor' | 'responseEditor' | 'variableEditor'
    >,
  ): void;

  /**
   * Changes the operation name and invokes the `onEditOperationName` callback.
   */
  setOperationName(operationName: string): void;

  /**
   * Changes if headers should be persisted.
   */
  setShouldPersistHeaders(persist: boolean): void;

  storeTabs(tabsState: TabsState): void;

  setOperationFacts(facts: {
    documentAST?: DocumentNode;
    operationName?: string;
    operations?: OperationDefinitionNode[];
  }): void;

  /**
   * Save the current query. Triggered by the Save toolbar button or ⌘S.
   * Delegates to the registered plugin handler. Repeated saves of one tab run
   * in order.
   */
  saveQuery(): void;

  /**
   * Mark a tab as saved outside the registered save handler. The handler should
   * instead resolve to `true` so GraphiQL records the submitted snapshot.
   * @param tabId - The id of the tab that was saved.
   * @param savedQuery - The query that was committed. Without this argument,
   * the current editor contents are used for the active tab.
   */
  markTabSaved(tabId: string, savedQuery?: string | null): void;

  /**
   * Registers the save handler. A second registration throws.
   * @returns An unregister function to call on unmount.
   */
  registerSaveHandler(handler: SaveHandler): () => void;

  /**
   * Copy a query to clipboard.
   */
  copyQuery: () => Promise<void>;

  /**
   * Merge fragments definitions into operation definition.
   */
  mergeQuery: () => void;

  /**
   * Prettify query, variables and request headers editors.
   */
  prettifyEditors: () => Promise<void>;
}

export interface EditorProps extends Pick<
  EditorSlice,
  | 'onTabChange'
  | 'onEditOperationName'
  | 'defaultHeaders'
  | 'defaultQuery'
  | 'onCopyQuery'
> {
  /**
   * With this prop you can pass so-called "external" fragments that will be
   * included in the query document (depending on usage). You can either pass
   * the fragments using SDL (passing a string) or you can pass a list of
   * `FragmentDefinitionNode` objects.
   */
  externalFragments?: string | FragmentDefinitionNode[];

  /**
   * This prop can be used to define the default set of tabs, with their
   * queries, variables, and headers. It will be used as default only if
   * there is no tab state persisted in storage.
   *
   * @example
   * ```tsx
   * <GraphiQL
   *   defaultTabs={[
   *     { query: 'query myExampleQuery {}' },
   *     { query: '{ id }' }
   *   ]}
   * />
   *```
   */
  defaultTabs?: TabDefinition[];

  /**
   * This prop toggles if the contents of the request headers editor are persisted in
   * storage.
   * @default false
   */
  shouldPersistHeaders?: boolean;

  onPrettifyQuery?: EditorSlice['onPrettifyQuery'];
  initialQuery?: EditorSlice['initialQuery'];
  initialVariables?: EditorSlice['initialVariables'];
  initialHeaders?: EditorSlice['initialHeaders'];
}

/** Resolve to true after the write commits, false on cancellation, or reject on failure. */
export type SaveHandler = (tab: TabState) => Promise<boolean>;

type CreateEditorSlice = (
  initial: Pick<
    EditorSlice,
    | 'shouldPersistHeaders'
    | 'tabs'
    | 'activeTabIndex'
    | 'initialQuery'
    | 'initialVariables'
    | 'initialHeaders'
    | 'onEditOperationName'
    | 'externalFragments'
    | 'onTabChange'
    | 'defaultQuery'
    | 'defaultHeaders'
    | 'onPrettifyQuery'
    | 'onCopyQuery'
    | 'uriInstanceId'
  >,
) => StateCreator<
  SlicesWithActions,
  [],
  [],
  EditorSlice & { actions: EditorActions }
>;

export const createEditorSlice: CreateEditorSlice = initial => (set, get) => {
  const responsesByTab = new Map<string, TransportResponse | null>();
  const pendingSaves = new Set<string>();
  const queuedSaves = new Map<
    string,
    { tab: TabState; handler: SaveHandler }
  >();

  async function runSave(tab: TabState, handler: SaveHandler) {
    pendingSaves.add(tab.id);
    set({ savingTabIds: new Set(pendingSaves), saveError: null });

    try {
      if (await handler(tab)) {
        get().actions.markTabSaved(tab.id, tab.query);
      }
    } catch (error) {
      set({
        saveError: error instanceof Error ? error.message : String(error),
      });
    } finally {
      const next = queuedSaves.get(tab.id);
      queuedSaves.delete(tab.id);
      if (next) {
        void runSave(next.tab, next.handler);
      } else {
        pendingSaves.delete(tab.id);
        set({ savingTabIds: new Set(pendingSaves) });
      }
    }
  }

  function setEditorValues({
    id,
    query,
    variables,
    headers,
    response,
    operationName,
  }: TabState) {
    const {
      tabs,
      activeTabIndex,
      lastResponse,
      queryEditor,
      variableEditor,
      headerEditor,
      responseEditor,
      defaultHeaders,
      schema,
      operations,
    } = get();
    responsesByTab.set(tabs[activeTabIndex]!.id, lastResponse);
    queryEditor?.setValue(query ?? '');
    variableEditor?.setValue(variables ?? '');
    headerEditor?.setValue(headers ?? defaultHeaders ?? '');
    responseEditor?.setValue(response ?? '');
    const facts = getOperationFacts(schema, query, {
      experimentalFragmentArguments:
        monacoStore.getState().monacoGraphQL?.experimentalFragmentArguments,
    });
    return {
      lastResponse: responsesByTab.get(id) ?? null,
      documentAST: facts?.documentAST,
      operations: facts?.operations,
      operationName: getSelectedOperationName(
        operations,
        operationName ?? undefined,
        facts?.operations,
      ),
    };
  }

  function synchronizeActiveTabValues(tabsState: TabsState): TabsState {
    const {
      queryEditor,
      variableEditor,
      headerEditor,
      responseEditor,
      operationName,
    } = get();
    const activeTab = tabsState.tabs[tabsState.activeTabIndex]!;
    return setPropertiesInActiveTab(tabsState, {
      query: queryEditor?.getValue() ?? activeTab.query,
      variables: variableEditor?.getValue() ?? activeTab.variables,
      headers: headerEditor?.getValue() ?? activeTab.headers,
      response: responseEditor?.getValue() ?? activeTab.response,
      operationName: operationName ?? null,
    });
  }

  function persistTabs(tabsState: TabsState) {
    const { shouldPersistHeaders, storage } = get();
    storage.set(
      STORAGE_KEY.tabs,
      serializeTabState(tabsState, shouldPersistHeaders),
    );
  }

  const scheduleTabPersistence = debounce(500, persistTabs);

  const $actions: EditorActions = {
    addTab() {
      set(({ defaultHeaders, onTabChange, tabs, activeTabIndex, actions }) => {
        actions.stop();
        // Make sure the current tab stores the latest values
        const updatedValues = synchronizeActiveTabValues({
          tabs,
          activeTabIndex,
        });
        const updated = {
          tabs: [...updatedValues.tabs, createTab({ headers: defaultHeaders })],
          activeTabIndex: updatedValues.tabs.length,
        };
        actions.storeTabs(updated);
        const operationFacts = setEditorValues(
          updated.tabs[updated.activeTabIndex]!,
        );
        onTabChange?.(updated);
        return { ...updated, ...operationFacts };
      });
    },
    changeTab(index) {
      set(({ actions, onTabChange, tabs, activeTabIndex }) => {
        if (index === activeTabIndex) {
          return {};
        }
        actions.stop();
        const updated = {
          ...synchronizeActiveTabValues({ tabs, activeTabIndex }),
          activeTabIndex: index,
        };
        actions.storeTabs(updated);
        const operationFacts = setEditorValues(
          updated.tabs[updated.activeTabIndex]!,
        );
        onTabChange?.(updated);
        return { ...updated, ...operationFacts };
      });
    },
    moveTab(newOrder) {
      set(({ onTabChange, actions, tabs, activeTabIndex }) => {
        const activeTab = tabs[activeTabIndex]!;
        const updated = {
          tabs: newOrder,
          activeTabIndex: newOrder.indexOf(activeTab),
        };
        actions.storeTabs(updated);
        const operationFacts = setEditorValues(
          updated.tabs[updated.activeTabIndex]!,
        );
        onTabChange?.(updated);
        return { ...updated, ...operationFacts };
      });
    },
    closeTab(index) {
      set(({ activeTabIndex, onTabChange, actions, tabs }) => {
        if (activeTabIndex === index) {
          actions.stop();
        }
        const updated = {
          tabs: tabs.filter((_tab, i) => index !== i),
          activeTabIndex:
            index > activeTabIndex
              ? activeTabIndex
              : Math.max(activeTabIndex - 1, 0),
        };
        actions.storeTabs(updated);
        const operationFacts = setEditorValues(
          updated.tabs[updated.activeTabIndex]!,
        );
        responsesByTab.delete(tabs[index]!.id);
        onTabChange?.(updated);
        return { ...updated, ...operationFacts };
      });
    },
    updateActiveTabValues(partialTab) {
      set(({ activeTabIndex, tabs, onTabChange, actions }) => {
        const updated = setPropertiesInActiveTab(
          { tabs, activeTabIndex },
          partialTab,
        );
        // Clearing an editor removes its storage key, which on reload reads
        // the same as a key that was never written. Store the cleared tab
        // right away, so a reload before the debounced write doesn't restore
        // the old value from the stored tab.
        if (
          partialTab.query === '' ||
          partialTab.variables === '' ||
          partialTab.headers === ''
        ) {
          scheduleTabPersistence.cancel();
          persistTabs(updated);
        } else {
          actions.storeTabs(updated);
        }
        onTabChange?.(updated);
        return updated;
      });
    },
    setEditor({ headerEditor, queryEditor, responseEditor, variableEditor }) {
      const entries = Object.entries({
        headerEditor,
        queryEditor,
        responseEditor,
        variableEditor,
      }).filter(([_key, value]) => value);
      const newState = Object.fromEntries(entries);
      set(newState);
    },
    setOperationName(operationName) {
      set(({ onEditOperationName, actions }) => {
        actions.updateActiveTabValues({ operationName });
        onEditOperationName?.(operationName);
        return { operationName };
      });
    },
    setShouldPersistHeaders(persist) {
      const { headerEditor, tabs, activeTabIndex, storage } = get();
      if (persist) {
        storage.set(STORAGE_KEY.headers, headerEditor?.getValue() ?? '');
        const serializedTabs = serializeTabState(
          { tabs, activeTabIndex },
          true,
        );
        storage.set(STORAGE_KEY.tabs, serializedTabs);
      } else {
        storage.set(STORAGE_KEY.headers, '');
        clearHeadersFromTabs(storage);
      }
      storage.set(STORAGE_KEY.persistHeaders, persist.toString());
      set({ shouldPersistHeaders: persist });
    },
    storeTabs(tabsState) {
      scheduleTabPersistence(tabsState);
    },
    setOperationFacts({ documentAST, operationName, operations }) {
      set({
        documentAST,
        operationName,
        operations,
      });
    },
    saveQuery() {
      const {
        queryEditor,
        variableEditor,
        headerEditor,
        saveHandlers,
        tabs,
        activeTabIndex,
      } = get();
      const activeTab = tabs[activeTabIndex];
      if (!activeTab) {
        return;
      }
      const handler = saveHandlers.values().next().value;
      if (!handler) {
        return;
      }
      const tabArg = {
        ...activeTab,
        query: queryEditor?.getValue() ?? activeTab.query,
        variables: variableEditor?.getValue() ?? activeTab.variables,
        headers: headerEditor?.getValue() ?? activeTab.headers,
      };
      if (pendingSaves.has(tabArg.id)) {
        queuedSaves.set(tabArg.id, { tab: tabArg, handler });
      } else {
        void runSave(tabArg, handler);
      }
    },
    markTabSaved(tabId, savedQuery) {
      set(state => {
        const {
          activeTabIndex,
          tabs,
          onTabChange,
          queryEditor,
          variableEditor,
          headerEditor,
          storage,
          shouldPersistHeaders,
        } = state;
        if (!tabs.some(tab => tab.id === tabId)) {
          return state;
        }
        const activeTab = tabs[activeTabIndex];
        const updated =
          activeTab?.id === tabId
            ? setPropertiesInActiveTab(
                { tabs, activeTabIndex },
                {
                  query: queryEditor?.getValue() ?? activeTab.query,
                  variables: variableEditor?.getValue() ?? activeTab.variables,
                  headers: headerEditor?.getValue() ?? activeTab.headers,
                  lastSavedQuery:
                    savedQuery === undefined
                      ? (queryEditor?.getValue() ?? activeTab.query)
                      : savedQuery,
                },
              )
            : {
                tabs: tabs.map(tab =>
                  tab.id === tabId
                    ? {
                        ...tab,
                        lastSavedQuery:
                          savedQuery === undefined ? tab.query : savedQuery,
                      }
                    : tab,
                ),
                activeTabIndex,
              };
        scheduleTabPersistence.cancel();
        persistTabs(updated);
        if (activeTab?.id === tabId) {
          const saved = updated.tabs[activeTabIndex]!;
          storage.set(STORAGE_KEY.query, saved.query ?? '');
          storage.set(STORAGE_KEY.variables, saved.variables ?? '');
          if (shouldPersistHeaders) {
            storage.set(STORAGE_KEY.headers, saved.headers ?? '');
          }
        }
        onTabChange?.(updated);
        return updated;
      });
    },
    async copyQuery() {
      const { queryEditor, onCopyQuery } = get();
      if (!queryEditor) {
        return;
      }

      const query = queryEditor.getValue();
      onCopyQuery?.(query);
      try {
        await navigator.clipboard.writeText(query);
      } catch (error) {
        // eslint-disable-next-line no-console
        console.warn('Failed to copy query!', error);
      }
    },
    async prettifyEditors() {
      const { queryEditor, headerEditor, variableEditor, onPrettifyQuery } =
        get();

      const errors: any[] = [];

      if (variableEditor) {
        try {
          const content = variableEditor.getValue();
          const formatted = await formatJSONC(content);
          if (formatted !== content) {
            variableEditor.setValue(formatted);
          }
        } catch (error) {
          // eslint-disable-next-line no-console
          console.warn(
            'Parsing variables JSON failed, skip prettification.',
            error,
          );
          errors.push(error);
        }
      }

      if (headerEditor) {
        try {
          const content = headerEditor.getValue();
          const formatted = await formatJSONC(content);
          if (formatted !== content) {
            headerEditor.setValue(formatted);
          }
        } catch (error) {
          // eslint-disable-next-line no-console
          console.warn(
            'Parsing headers JSON failed, skip prettification.',
            error,
          );
          errors.push(error);
        }
      }

      if (queryEditor) {
        try {
          const content = queryEditor.getValue();
          const formatted = await onPrettifyQuery(content);
          if (formatted !== content) {
            queryEditor.setValue(formatted);
          }
        } catch (error) {
          // eslint-disable-next-line no-console
          console.warn('Parsing query failed, skip prettification.', error);
          errors.push(error);
        }
      }

      if (errors.length) {
        if (errors.length > 1) {
          const msg = errors
            .map(err => err?.message || 'Error prettifying')
            .join(', ');
          throw new Error(msg);
        }
        throw errors[0];
      }
    },
    mergeQuery() {
      const { queryEditor, documentAST, schema } = get();
      const query = queryEditor?.getValue();
      if (!documentAST || !query) {
        return;
      }
      queryEditor!.setValue(print(mergeAst(documentAST, schema)));
    },
    registerSaveHandler(handler) {
      set(s => {
        if (s.saveHandlers.size > 0) {
          throw new Error('Only one plugin save handler can be registered');
        }
        const next = new Set(s.saveHandlers);
        next.add(handler);
        return { saveHandlers: next };
      });
      return () => {
        set(s => {
          const next = new Set(s.saveHandlers);
          next.delete(handler);
          return { saveHandlers: next };
        });
      };
    },
  };
  return {
    ...initial,
    saveHandlers: new Set(),
    savingTabIds: new Set(),
    saveError: null,
    actions: $actions,
  };
};
