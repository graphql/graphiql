/**
 *  Copyright (c) 2020 GraphQL Contributors.
 *
 *  This source code is licensed under the MIT license found in the
 *  LICENSE file in the root directory of this source tree.
 */
import type {
  MouseEventHandler,
  RefObject,
  ReactNode,
  FC,
  ComponentPropsWithoutRef,
} from 'react';
import { Children, useEffect, useRef, useState, Fragment } from 'react';
import { createPortal } from 'react-dom';
import { clsx } from 'clsx';
import {
  ChevronDownIcon,
  ChevronUpIcon,
  CopyIcon,
  GraphiQLProvider,
  KeycapHint,
  MergeIcon,
  MODIFIER,
  type KeycapHintProps,
  PlusIcon,
  PortalProvider,
  PrettifyIcon,
  QueryEditor,
  ResponseEditor,
  SaveIcon,
  SidePanel,
  Spinner,
  Tab,
  Tabs,
  Tooltip,
  TopBar,
  StatusBar,
  UnStyledButton,
  VarHeadersStrip,
  useDragResize,
  useGraphiQL,
  useGraphiQLSettings,
  pick,
  EditorProps,
  useGraphiQLActions,
  useMonaco,
  isMacOs,
  VariableEditor,
  HeaderEditor,
  type GraphiQLPlugin,
} from '@graphiql/react';
import type { Fetcher, Transport } from '@graphiql/toolkit';
import { HistoryStore, HISTORY_PLUGIN } from '@graphiql/plugin-history';
import {
  DocExplorerStore,
  DOC_EXPLORER_PLUGIN,
} from '@graphiql/plugin-doc-explorer';
import { QUERY_BUILDER_PLUGIN } from '@graphiql/plugin-query-builder';
import { COLLECTIONS_PLUGIN } from '@graphiql/plugin-collections';
import { ActivityBar, GraphiQLFooter } from './ui';

export const DEFAULT_PLUGINS: readonly GraphiQLPlugin[] = Object.freeze([
  HISTORY_PLUGIN,
  QUERY_BUILDER_PLUGIN,
  COLLECTIONS_PLUGIN,
]);

/**
 * API docs for this live here:
 *
 * https://graphiql-test.netlify.app/typedoc/modules/graphiql.html#graphiqlprops
 *
 * Note: the XOR between `fetcher` and `transport` is preserved here explicitly.
 * `Omit` flattens discriminated unions, so it has to be re-applied at this
 * level so passing both props is a compile error at the `<GraphiQL>` call site.
 */
export type GraphiQLProps = GraphiQLInterfaceProps &
  Omit<ComponentPropsWithoutRef<typeof HistoryStore>, 'children'> &
  Omit<
    ComponentPropsWithoutRef<typeof GraphiQLProvider>,
    'children' | 'fetcher' | 'plugins' | 'transport'
  > & {
    plugins?: readonly GraphiQLPlugin[];
  } & (
    | { fetcher: Fetcher; transport?: never }
    | { transport: Transport; fetcher?: never }
  );

/**
 * The top-level React component for GraphiQL, intended to encompass the entire
 * browser viewport.
 *
 * @see https://github.com/graphql/graphiql#usage
 */
const GraphiQL_: FC<GraphiQLProps> = ({
  maxHistoryLength,
  containerRef: providedContainerRef,
  plugins = DEFAULT_PLUGINS,
  referencePlugin = DOC_EXPLORER_PLUGIN,
  onEditQuery,
  onEditVariables,
  onEditHeaders,
  responseTooltip,
  defaultEditorToolsVisibility,
  isHeadersEditorEnabled,
  showPersistHeadersSettings,
  forcedTheme,
  confirmCloseTab,
  className,
  portalContainer,
  brand,

  children,
  ...props
}) => {
  // @ts-expect-error -- Prop is removed
  if (props.keyMap) {
    throw new TypeError(
      '`keyMap` was removed. To use Vim or Emacs keybindings in Monaco, you can use community plugins. Monaco Vim: https://github.com/brijeshb42/monaco-vim. Monaco Emacs: https://github.com/aioutecism/monaco-emacs',
    );
  }
  // @ts-expect-error -- Prop is removed
  if (props.readOnly) {
    throw new TypeError('The `readOnly` prop has been removed.');
  }
  const defaultContainerRef = useRef<HTMLDivElement>(null);
  const containerRef = providedContainerRef ?? defaultContainerRef;
  const interfaceProps: GraphiQLInterfaceProps = {
    containerRef,
    // TODO check if `showPersistHeadersSettings` prop is needed, or we can just use `shouldPersistHeaders` instead
    showPersistHeadersSettings:
      showPersistHeadersSettings ?? props.shouldPersistHeaders !== false,
    onEditQuery,
    onEditVariables,
    onEditHeaders,
    responseTooltip,
    defaultEditorToolsVisibility,
    isHeadersEditorEnabled,
    forcedTheme,
    confirmCloseTab,
    className,
    portalContainer,
    brand,
  };
  const hasHistoryPlugin = plugins.includes(HISTORY_PLUGIN);
  const HistoryToUse = hasHistoryPlugin ? HistoryStore : Fragment;
  const hasDocExplorer = referencePlugin === DOC_EXPLORER_PLUGIN;
  const DocExplorerToUse = hasDocExplorer ? DocExplorerStore : Fragment;

  return (
    <GraphiQLProvider
      plugins={[...(referencePlugin ? [referencePlugin] : []), ...plugins]}
      referencePlugin={referencePlugin}
      {...props}
    >
      <HistoryToUse {...(hasHistoryPlugin && { maxHistoryLength })}>
        <DocExplorerToUse
          {...(hasDocExplorer && { shortcutTarget: containerRef })}
        >
          <GraphiQLInterface {...interfaceProps}>{children}</GraphiQLInterface>
        </DocExplorerToUse>
      </HistoryToUse>
    </GraphiQLProvider>
  );
};

type AddSuffix<Obj extends Record<string, any>, Suffix extends string> = {
  [Key in keyof Obj as `${string & Key}${Suffix}`]: Obj[Key];
};

type QueryEditorProps = ComponentPropsWithoutRef<typeof QueryEditor>;
type VariableEditorProps = ComponentPropsWithoutRef<typeof VariableEditor>;
type HeaderEditorProps = ComponentPropsWithoutRef<typeof HeaderEditor>;
type ResponseEditorProps = ComponentPropsWithoutRef<typeof ResponseEditor>;

export interface GraphiQLInterfaceProps
  extends
    EditorProps,
    AddSuffix<Pick<QueryEditorProps, 'onEdit'>, 'Query'>,
    AddSuffix<Pick<VariableEditorProps, 'onEdit'>, 'Variables'>,
    AddSuffix<Pick<HeaderEditorProps, 'onEdit'>, 'Headers'>,
    Pick<ResponseEditorProps, 'responseTooltip'>,
    Pick<
      ComponentPropsWithoutRef<typeof ActivityBar>,
      'forcedTheme' | 'showPersistHeadersSettings'
    >,
    Pick<ComponentPropsWithoutRef<typeof TopBar>, 'brand'> {
  children?: ReactNode;
  /** Ref to the GraphiQL interface container. */
  containerRef?: RefObject<HTMLDivElement | null>;
  /**
   * Set the default state for the editor tools.
   * - `false` hides the editor tools
   * - `true` shows the editor tools
   * - `'variables'` specifically shows the variables editor
   * - `'headers'` specifically shows the request headers editor
   * By default, the editor tools are initially shown when at least one of the
   * editors has contents.
   */
  defaultEditorToolsVisibility?: boolean | 'variables' | 'headers';
  /**
   * Toggle if the headers' editor should be shown inside the editor tools.
   * @default true
   */
  isHeadersEditorEnabled?: boolean;
  /**
   * Additional class names which will be appended to the container element.
   */
  className?: string;

  /**
   * The element that hosts dialogs, menus, and tooltips. When omitted or `null`,
   * overlays render inside GraphiQL's container. External overlays follow
   * GraphiQL's appearance settings unless the host is already inside a
   * `.graphiql-theme` or `.graphiql-container` scope.
   */
  portalContainer?: HTMLElement | null;

  /**
   * When the user clicks a close tab button, this function is invoked with
   * the index of the tab that is about to be closed. It can return a promise
   * that should resolve to `true` (meaning the tab may be closed) or `false`
   * (meaning the tab may not be closed).
   * @param index - The index of the tab that should be closed.
   */
  confirmCloseTab?(index: number): Promise<boolean> | boolean;
}

const TAB_CLASS_PREFIX = 'graphiql-session-tab-';

type ButtonHandler = MouseEventHandler<HTMLButtonElement>;

const LABEL = {
  newTab: 'New tab',
  prettify: 'Prettify editors',
  merge: 'Merge fragments',
  copy: 'Copy operation',
  save: 'Save operation',
};

// Keep in sync with `KEY_MAP` in `@graphiql/react`. Prettify, merge, and copy
// are bound to Ctrl on every platform; save uses Cmd on macOS.
const SHORTCUT: Record<
  'prettify' | 'merge' | 'copy' | 'save',
  KeycapHintProps['keys']
> = {
  prettify: [MODIFIER.Shift, MODIFIER.Ctrl, 'P'],
  merge: [MODIFIER.Shift, MODIFIER.Ctrl, 'M'],
  copy: [MODIFIER.Shift, MODIFIER.Ctrl, 'C'],
  save: [MODIFIER.Meta, 'S'],
};

function withShortcut(label: string, keys: KeycapHintProps['keys']): ReactNode {
  return (
    <span className="graphiql-tooltip-shortcut">
      <span>{label}</span>
      <KeycapHint keys={keys} ariaLabel={`${label} shortcut`} />
    </span>
  );
}

export const GraphiQLInterface: FC<GraphiQLInterfaceProps> = ({
  forcedTheme,
  defaultEditorToolsVisibility,
  isHeadersEditorEnabled = true,
  children: $children,
  containerRef: providedContainerRef,
  confirmCloseTab,
  className,
  portalContainer,
  onEditQuery,
  onEditVariables,
  onEditHeaders,
  responseTooltip,
  showPersistHeadersSettings,
  brand,
}) => {
  const {
    addTab,
    moveTab,
    closeTab,
    changeTab,
    setVisiblePlugin,
    saveQuery,
    copyQuery,
    prettifyEditors,
    mergeQuery,
  } = useGraphiQLActions();
  const {
    initialVariables,
    initialHeaders,
    tabs,
    activeTabIndex,
    visiblePlugin,
    operations,
    plugins,
    saveHandlers,
    savingTabIds,
    saveError,
  } = useGraphiQL(
    pick(
      'initialVariables',
      'initialHeaders',
      'tabs',
      'activeTabIndex',
      'visiblePlugin',
      'operations',
      'plugins',
      'saveHandlers',
      'savingTabIds',
      'saveError',
    ),
  );
  const canSave = saveHandlers.size > 0;
  const isSaving = Boolean(
    tabs[activeTabIndex] && savingTabIds.has(tabs[activeTabIndex]!.id),
  );
  const hasMonaco = useMonaco(state => Boolean(state.monaco));

  const defaultContainerRef = useRef<HTMLDivElement>(null);
  const containerRef = providedContainerRef ?? defaultContainerRef;
  const [defaultPortalContainer, setDefaultPortalContainer] =
    useState<HTMLDivElement | null>(null);
  const setContainerRef = (node: HTMLDivElement | null) => {
    containerRef.current = node;
    setDefaultPortalContainer(node);
  };
  const { resolvedTheme, density, fontSize } =
    useGraphiQLSettings(containerRef);
  const [portalScope, setPortalScope] = useState<HTMLDivElement | null>(null);
  const needsPortalScope =
    portalContainer &&
    !portalContainer.closest('.graphiql-theme, .graphiql-container');

  const {
    hiddenElement: pluginHiddenElement,
    setHiddenElement: setPluginHiddenElement,
    firstRef: pluginFirstRef,
    dragBarRef: pluginDragBarRef,
    secondRef: pluginSecondRef,
  } = useDragResize({
    defaultSizeRelation: 1 / 3,
    direction: 'horizontal',
    initiallyHidden: visiblePlugin ? undefined : 'first',
    onHiddenElementChange(resizableElement) {
      if (resizableElement === 'first') {
        setVisiblePlugin(null);
      }
    },
    sizeThresholdSecond: 200,
    storageKey: 'docExplorerFlex',
  });
  const {
    firstRef: editorFirstRef,
    dragBarRef: editorDragBarRef,
    secondRef: editorSecondRef,
  } = useDragResize({
    direction: 'horizontal',
    storageKey: 'editorFlex',
  });
  const {
    hiddenElement: editorToolsHiddenElement,
    setHiddenElement: setEditorToolsHiddenElement,
    firstRef: editorToolsFirstRef,
    dragBarRef: editorToolsDragBarRef,
    secondRef: editorToolsSecondRef,
  } = useDragResize({
    defaultSizeRelation: 3,
    direction: 'vertical',
    initiallyHidden: ((d: typeof defaultEditorToolsVisibility) => {
      if (d === 'variables' || d === 'headers') {
        return;
      }
      if (typeof d === 'boolean') {
        return d ? undefined : 'second';
      }
      return initialVariables || initialHeaders ? undefined : 'second';
    })(defaultEditorToolsVisibility),
    sizeThresholdSecond: 60,
    storageKey: 'secondaryEditorFlex',
  });

  const { footer, children } = Children.toArray($children).reduce<{
    footer?: ReactNode;
    children: ReactNode[];
  }>(
    (acc, curr) => {
      switch (getChildComponentType(curr)) {
        case GraphiQL.Footer:
          acc.footer = curr;
          break;
        default:
          acc.children.push(curr);
      }
      return acc;
    },
    {
      children: [],
    },
  );

  // `visiblePlugin` and the pane's collapsed state are separate: the store
  // tracks which plugin is active, while `useDragResize` owns the pane width.
  // Reveal the pane whenever a plugin becomes visible through any path that
  // doesn't manage the drag-resize state itself (the ⌘K shortcut, the
  // `visiblePlugin` prop, or a plugin calling `setVisiblePlugin` directly).
  useEffect(() => {
    if (visiblePlugin && pluginHiddenElement === 'first') {
      setPluginHiddenElement(null);
    }
  }, [visiblePlugin, pluginHiddenElement, setPluginHiddenElement]);

  // The operation editor binds Cmd/Ctrl+S in Monaco. Handle it for the rest of
  // this GraphiQL instance too, so it doesn't open the browser's "Save page"
  // dialog when focus is in another editor, the response or a panel.
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !canSave) {
      return;
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        !event[isMacOs ? 'metaKey' : 'ctrlKey'] ||
        event.shiftKey ||
        event.altKey ||
        // `event.code`, because `event.key` depends on the keyboard layout
        event.code !== 'KeyS'
      ) {
        return;
      }
      event.preventDefault();
      saveQuery();
    }
    container.addEventListener('keydown', handleKeyDown);
    return () => {
      container.removeEventListener('keydown', handleKeyDown);
    };
  }, [containerRef, canSave, saveQuery]);

  const toggleEditorTools: ButtonHandler = () => {
    setEditorToolsHiddenElement(
      editorToolsHiddenElement === 'second' ? null : 'second',
    );
  };

  const handleTabClose: ButtonHandler = async event => {
    const tabButton = event.currentTarget.previousSibling as HTMLButtonElement;
    const index = Number(tabButton.id.replace(TAB_CLASS_PREFIX, ''));
    const shouldCloseTab = confirmCloseTab
      ? await confirmCloseTab(index)
      : true;

    if (!shouldCloseTab) {
      return;
    }
    closeTab(index);
  };

  const handleTabClick: ButtonHandler = event => {
    const index = Number(event.currentTarget.id.replace(TAB_CLASS_PREFIX, ''));
    changeTab(index);
  };

  const editorToolsText = `${editorToolsHiddenElement === 'second' ? 'Show' : 'Hide'} editor tools`;

  const EditorToolsIcon =
    editorToolsHiddenElement === 'second' ? ChevronUpIcon : ChevronDownIcon;

  const editors = (
    <div className="graphiql-editors">
      <section
        className="graphiql-query-editor"
        aria-label="Operation Editor"
        ref={editorToolsFirstRef}
      >
        {hasMonaco ? <QueryEditor onEdit={onEditQuery} /> : <Spinner />}
      </section>

      <div ref={editorToolsDragBarRef} className="graphiql-editor-tools">
        <Tooltip label={editorToolsText}>
          <UnStyledButton
            type="button"
            onClick={toggleEditorTools}
            aria-label={editorToolsText}
            className="graphiql-toggle-editor-tools"
          >
            <EditorToolsIcon
              className="graphiql-chevron-icon"
              aria-hidden="true"
            />
          </UnStyledButton>
        </Tooltip>
      </div>

      <section
        className="graphiql-editor-tool"
        aria-label="Variables and Headers"
        ref={editorToolsSecondRef}
      >
        <VarHeadersStrip
          defaultTab={((d: typeof defaultEditorToolsVisibility) => {
            if (d === 'variables' || d === 'headers') {
              return d;
            }
            return !initialVariables && initialHeaders && isHeadersEditorEnabled
              ? 'headers'
              : 'variables';
          })(defaultEditorToolsVisibility)}
          headersEditorEnabled={isHeadersEditorEnabled}
          onEditVariables={onEditVariables}
          onEditHeaders={onEditHeaders}
        />
      </section>
    </div>
  );

  const tabContainerRef = useRef<HTMLUListElement>(null!);

  return (
    <Tooltip.Provider>
      {needsPortalScope &&
        createPortal(
          <div
            ref={setPortalScope}
            className="graphiql-theme"
            style={{ display: 'contents' }}
            data-theme={resolvedTheme}
            data-density={density}
            data-font-size={fontSize}
          />,
          portalContainer,
        )}
      <PortalProvider
        container={
          needsPortalScope
            ? portalScope
            : (portalContainer ?? defaultPortalContainer)
        }
      >
        <div
          ref={setContainerRef}
          className={clsx('graphiql-container', className)}
        >
          <TopBar brand={brand} />
          <div className="graphiql-body">
            <ActivityBar
              forcedTheme={forcedTheme}
              showPersistHeadersSettings={showPersistHeadersSettings}
              setHiddenElement={setPluginHiddenElement}
            />
            <div className="graphiql-main">
              <div ref={pluginFirstRef} className="graphiql-plugin">
                <SidePanel />
              </div>
              {visiblePlugin && (
                <div
                  className="graphiql-horizontal-drag-bar"
                  ref={pluginDragBarRef}
                />
              )}
              <div ref={pluginSecondRef} className="graphiql-sessions">
                <div className="graphiql-session-row">
                  <div ref={editorFirstRef} className="graphiql-editor-column">
                    <div className="graphiql-session-header">
                      <Tabs
                        ref={tabContainerRef}
                        values={tabs}
                        onReorder={moveTab}
                        aria-label="Select active operation"
                        className="no-scrollbar"
                      >
                        {tabs.map((tab, index) => {
                          const isActive = index === activeTabIndex;
                          // For the active tab, surface how many other operations the
                          // document holds alongside the one the cursor is in. Only
                          // when the active operation is named, so the title reads as
                          // `<name> +N`; an anonymous active operation has no name to
                          // anchor the count to.
                          const otherOperations =
                            isActive && tab.operationName && operations
                              ? operations.length - 1
                              : 0;
                          const tabTitle =
                            otherOperations > 0
                              ? `${tab.title} +${otherOperations}`
                              : tab.title;
                          return (
                            <Tab
                              key={tab.id}
                              // Prevent overscroll over container
                              dragConstraints={tabContainerRef}
                              value={tab}
                              isActive={isActive}
                              isDirty={
                                canSave &&
                                tab.lastSavedQuery !== null &&
                                tab.query !== tab.lastSavedQuery
                              }
                            >
                              <Tab.Button
                                aria-controls="graphiql-session"
                                id={`graphiql-session-tab-${index}`}
                                title={tabTitle}
                                onClick={handleTabClick}
                              >
                                {tabTitle}
                              </Tab.Button>
                              {tabs.length > 1 && (
                                <Tab.Close onClick={handleTabClose} />
                              )}
                            </Tab>
                          );
                        })}
                      </Tabs>
                      <Tooltip label={LABEL.newTab}>
                        <UnStyledButton
                          type="button"
                          className="graphiql-tab-add"
                          onClick={addTab}
                          aria-label={LABEL.newTab}
                        >
                          <PlusIcon aria-hidden="true" />
                        </UnStyledButton>
                      </Tooltip>
                      <div className="graphiql-tab-strip-actions">
                        <Tooltip
                          label={withShortcut(
                            LABEL.prettify,
                            SHORTCUT.prettify,
                          )}
                        >
                          <UnStyledButton
                            type="button"
                            className="graphiql-tab-strip-action"
                            onClick={prettifyEditors}
                            aria-label={LABEL.prettify}
                          >
                            <PrettifyIcon aria-hidden="true" />
                          </UnStyledButton>
                        </Tooltip>
                        <Tooltip
                          label={withShortcut(LABEL.merge, SHORTCUT.merge)}
                        >
                          <UnStyledButton
                            type="button"
                            className="graphiql-tab-strip-action"
                            onClick={mergeQuery}
                            aria-label={LABEL.merge}
                          >
                            <MergeIcon aria-hidden="true" />
                          </UnStyledButton>
                        </Tooltip>
                        <Tooltip
                          label={withShortcut(LABEL.copy, SHORTCUT.copy)}
                        >
                          <UnStyledButton
                            type="button"
                            className="graphiql-tab-strip-action"
                            onClick={copyQuery}
                            aria-label={LABEL.copy}
                          >
                            <CopyIcon aria-hidden="true" />
                          </UnStyledButton>
                        </Tooltip>
                        {canSave && (
                          <Tooltip
                            label={
                              isSaving
                                ? 'Saving operation'
                                : withShortcut(LABEL.save, SHORTCUT.save)
                            }
                          >
                            <UnStyledButton
                              type="button"
                              className="graphiql-tab-strip-action"
                              onClick={saveQuery}
                              aria-label={
                                isSaving ? 'Saving operation' : LABEL.save
                              }
                              aria-busy={isSaving}
                            >
                              {isSaving ? (
                                <Spinner
                                  className="graphiql-tab-save-spinner"
                                  aria-hidden="true"
                                />
                              ) : (
                                <SaveIcon aria-hidden="true" />
                              )}
                            </UnStyledButton>
                          </Tooltip>
                        )}
                        {saveError && (
                          <span
                            className="graphiql-save-error"
                            role="alert"
                            title={saveError}
                          >
                            Save failed: {saveError}
                          </span>
                        )}
                        {plugins.map(plugin =>
                          plugin.sessionActions ? (
                            <plugin.sessionActions key={plugin.title} />
                          ) : null,
                        )}
                      </div>
                    </div>
                    <div
                      role="region"
                      id="graphiql-session" // used by aria-controls="graphiql-session"
                      aria-labelledby={`${TAB_CLASS_PREFIX}${activeTabIndex}`}
                    >
                      {editors}
                    </div>
                  </div>
                  <div
                    className="graphiql-horizontal-drag-bar"
                    ref={editorDragBarRef}
                  />
                  <div
                    ref={editorSecondRef}
                    className="graphiql-response-column"
                  >
                    <div className="graphiql-response">
                      <ResponseEditor responseTooltip={responseTooltip} />
                      {footer}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <StatusBar />
        </div>
        {children}
      </PortalProvider>
    </Tooltip.Provider>
  );
};

function getChildComponentType(child: ReactNode) {
  if (
    child &&
    typeof child === 'object' &&
    'type' in child &&
    typeof child.type === 'function'
  ) {
    return child.type;
  }
}

// Export main windows/panes to be used separately if desired.
export const GraphiQL = Object.assign(GraphiQL_, {
  Footer: GraphiQLFooter,
});
