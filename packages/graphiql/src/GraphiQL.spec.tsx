'use no memo';

import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';

/**
 *  Copyright (c) 2021 GraphQL Contributors.
 *
 *  This source code is licensed under the MIT license found in the
 *  LICENSE file in the root directory of this source tree.
 */
import {
  act,
  render,
  waitFor,
  fireEvent,
  within,
} from '@testing-library/react';
import { Component, FC, useEffect } from 'react';
import { DEFAULT_PLUGINS, GraphiQL } from './GraphiQL';
import { StorageAPI, type Fetcher, type Transport } from '@graphiql/toolkit';
import { buildSchema, introspectionFromSchema } from 'graphql';
import {
  ToolbarButton,
  GraphiQLProvider,
  PortalProvider,
  useGraphiQL,
  useMonaco,
  useOperationsEditorState,
  MonacoEditor,
  isMacOs,
  useGraphiQLActions,
} from '@graphiql/react';
import '@graphiql/react/setup-workers/vite';

const simpleSchema = buildSchema('type Query { q: Query }');
const simpleIntrospectionData = introspectionFromSchema(simpleSchema);
// Fetcher return type expects `data: Record<string, unknown>`, so we
// spread into a plain object to satisfy both the Fetcher and schema prop types.
const simpleIntrospection = { data: { ...simpleIntrospectionData } };

beforeEach(() => {
  localStorage.clear();
});

describe('GraphiQL', () => {
  // @ts-expect-error -- fixme
  const noOpFetcher: Fetcher = () => {};

  it('exports immutable default plugins', () => {
    expect(Object.isFrozen(DEFAULT_PLUGINS)).toBe(true);
    expect(DEFAULT_PLUGINS.map(plugin => plugin.title)).toEqual([
      'History',
      'Query Builder',
      'Collections',
    ]);
  });

  beforeAll(async () => {
    let isMonacoReady = false;

    const MonacoReady: FC = () => {
      const ready = useMonaco(state => Boolean(state.monaco));
      useEffect(() => {
        isMonacoReady = ready;
      }, [ready]);
      return null;
    };

    const { unmount } = render(
      <GraphiQLProvider fetcher={noOpFetcher}>
        <MonacoReady />
      </GraphiQLProvider>,
    );

    try {
      await waitFor(
        () => {
          if (!isMonacoReady) {
            throw new Error('Monaco is not initialized');
          }
        },
        { timeout: 60_000 },
      );
    } finally {
      unmount();
    }
  }, 65_000);

  describe('fetcher', () => {
    it('should throw error without fetcher or transport', () => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

      // @ts-expect-error -- one of fetcher | transport is required on GraphiQL
      expect(() => render(<GraphiQL />)).toThrow(
        'The `GraphiQLProvider` component requires either a `transport` or a `fetcher` prop.',
      );
      spy.mockRestore();
    });

    it('is a type error to pass both `fetcher` and `transport`', () => {
      // The assertion that matters here is the `@ts-expect-error` directive:
      // if the XOR on `GraphiQLProps` regresses and both props become valid,
      // tsc reports the directive as unused and this test fails to compile.
      // The runtime guard in `GraphiQLProvider` belt-and-suspenders the type
      // check.
      const transport: Transport = {
        url: 'https://example.com/graphql',
        method: 'POST',
        supportedMethods: ['POST'],
        send: async () => ({
          ok: true,
          body: { data: {} },
          timing: { totalMs: 0 },
          size: {},
        }),
      };
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(() =>
        render(
          // @ts-expect-error -- `fetcher` and `transport` are mutually exclusive
          <GraphiQL fetcher={noOpFetcher} transport={transport} />,
        ),
      ).toThrow(
        'The `fetcher` and `transport` props are mutually exclusive. Pass one or the other, not both.',
      );
      spy.mockRestore();
    });

    it('should construct correctly with fetcher', () => {
      // `return` fix error:
      // Warning: An update to GraphiQLInterface inside a test was not wrapped in act(...).
      return act(() => {
        expect(() => render(<GraphiQL fetcher={noOpFetcher} />)).not.toThrow();
      });
    });

    it('should refetch schema with new fetcher', async () => {
      let firstCalled = false;

      function firstFetcher() {
        firstCalled = true;
        return Promise.resolve(simpleIntrospection);
      }

      let secondCalled = false;

      function secondFetcher() {
        secondCalled = true;
        return Promise.resolve(simpleIntrospection);
      }

      // Initial render calls fetcher
      const { rerender } = render(<GraphiQL fetcher={firstFetcher} />);

      await waitFor(() => {
        expect(firstCalled).toEqual(true);
      });

      // Re-render does not call fetcher again
      firstCalled = false;
      await act(async () => {
        rerender(<GraphiQL fetcher={firstFetcher} />);
      });

      await waitFor(() => {
        expect(firstCalled).toEqual(false);
      });

      // Re-render with new fetcher is called.
      await act(async () => {
        rerender(<GraphiQL fetcher={secondFetcher} />);
      });

      await waitFor(() => {
        expect(secondCalled).toEqual(true);
      });
    });

    it('should refresh schema with new fetcher after a fetchError', async () => {
      function firstFetcher() {
        return Promise.reject('Schema Error');
      }

      function secondFetcher() {
        return Promise.resolve(simpleIntrospection);
      }

      // Use a bad fetcher for our initial render
      const { rerender, container, getByLabelText } = render(
        <GraphiQL fetcher={firstFetcher} />,
      );

      const showDocExplorerButton = getByLabelText(
        'Show Documentation Explorer',
      );

      await waitFor(() => {
        expect(showDocExplorerButton).not.toBe(null);
      });

      act(() => {
        fireEvent.click(showDocExplorerButton);
      });

      await waitFor(() => {
        expect(
          container.querySelector('.graphiql-doc-explorer-error'),
        ).not.toBe(null);
      });

      // Re-render with valid fetcher
      await act(async () => {
        rerender(<GraphiQL fetcher={secondFetcher} />);
      });

      await waitFor(() => {
        expect(container.querySelector('.graphiql-doc-explorer-error')).toBe(
          null,
        );
      });
    });
  }); // fetcher

  describe('schema', () => {
    it('should not throw error if schema missing and query provided', async () => {
      await act(async () => {
        expect(() =>
          render(<GraphiQL fetcher={noOpFetcher} initialQuery="{}" />),
        ).not.toThrow();
      });
    });

    it('should not introspect when IntrospectionQuery is provided as schema prop', async () => {
      const trackingFetcher = vi.fn().mockResolvedValue(simpleIntrospection);

      await act(() => {
        render(
          <GraphiQL
            fetcher={trackingFetcher}
            schema={simpleIntrospectionData}
          />,
        );
      });

      expect(trackingFetcher).not.toHaveBeenCalled();
    });
  }); // schema

  describe('default query', () => {
    const InitialQuery: FC = () => {
      const initialQuery = useGraphiQL(state => state.initialQuery);
      return <output data-testid="initial-query">{initialQuery}</output>;
    };

    it('defaults to the built-in default query', async () => {
      const { findByTestId } = render(
        <GraphiQL fetcher={noOpFetcher}>
          <InitialQuery />
        </GraphiQL>,
      );

      expect((await findByTestId('initial-query')).textContent).toMatch(
        /^# Welcome to GraphiQL/,
      );
    });

    it('accepts a custom default query', async () => {
      const { findByTestId } = render(
        <GraphiQL fetcher={noOpFetcher} defaultQuery="GraphQL Party!!">
          <InitialQuery />
        </GraphiQL>,
      );

      expect((await findByTestId('initial-query')).textContent).toBe(
        'GraphQL Party!!',
      );
    });
  }); // default query

  describe('brand', () => {
    it('shows the default GraphiQL wordmark when brand is unset', async () => {
      const { getByText } = render(<GraphiQL fetcher={noOpFetcher} />);

      await waitFor(() => {
        expect(getByText('GraphiQL')).toBeInTheDocument();
      });
    });

    it('overrides the top bar branding with the brand prop', async () => {
      const { getByText, queryByText } = render(
        <GraphiQL fetcher={noOpFetcher} brand="My Company" />,
      );

      await waitFor(() => {
        expect(getByText('My Company')).toBeInTheDocument();
        expect(queryByText('GraphiQL')).not.toBeInTheDocument();
      });
    });
  });

  // TODO: rewrite these plugin tests after plugin API has more structure
  describe('plugins', () => {
    it('displays correct plugin when visiblePlugin prop is used', async () => {
      const { container } = render(
        <GraphiQL
          fetcher={noOpFetcher}
          visiblePlugin="Documentation Explorer"
        />,
      );
      await waitFor(() => {
        expect(
          container.querySelector('.graphiql-doc-explorer'),
        ).toBeInTheDocument();
      });
    });

    it('defaults to not displaying plugin pane', async () => {
      const { container } = render(<GraphiQL fetcher={noOpFetcher} />);

      await waitFor(() => {
        expect(container.querySelector('.graphiql-plugin')).not.toBeVisible();
      });
    });

    it('opens and focuses Docs search only for Cmd/Ctrl+K inside GraphiQL', async () => {
      const { container, getByRole } = render(
        <>
          <button type="button">Host search</button>
          <GraphiQL fetcher={noOpFetcher} schema={simpleSchema} />
        </>,
      );

      const pane = container.querySelector('.graphiql-plugin');
      await waitFor(() => {
        expect(pane).not.toBeVisible();
      });

      const shortcut = {
        code: 'KeyK',
        metaKey: isMacOs,
        ctrlKey: !isMacOs,
      };
      const hostButton = getByRole('button', { name: 'Host search' });
      expect(fireEvent.keyDown(hostButton, shortcut)).toBe(true);
      expect(pane).not.toBeVisible();

      const settingsButton = getByRole('button', { name: 'Settings' });
      expect(fireEvent.keyDown(settingsButton, shortcut)).toBe(false);

      await waitFor(() => {
        expect(pane).toBeVisible();
        expect(getByRole('combobox', { name: /^Search / })).toHaveFocus();
      });
    });
  }); // plugins

  describe('editor tools', () => {
    it('can control the default editor tools visibility', async () => {
      const { container } = render(<GraphiQL fetcher={noOpFetcher} />);

      const editorToolTabPanelWrap = container.querySelector(
        '.graphiql-editor-tool',
      );

      await waitFor(() => {
        expect(editorToolTabPanelWrap).not.toBeVisible();
      });

      const secondaryEditorTitle = container.querySelector(
        '.graphiql-editor-tools',
      )!;

      // drag the editor tools handle up
      act(() => {
        fireEvent.mouseDown(secondaryEditorTitle);
        fireEvent.mouseMove(secondaryEditorTitle, { buttons: 1, clientY: 50 });
      });

      await waitFor(() => {
        expect(editorToolTabPanelWrap).toBeVisible();
      });
    });

    it('correctly displays variables editor when using defaultEditorToolsVisibility prop', async () => {
      const { container } = render(
        <GraphiQL
          fetcher={noOpFetcher}
          defaultEditorToolsVisibility="variables"
        />,
      );
      await waitFor(() => {
        // The editor tools section should be visible and the Variables radio checked
        const section = container.querySelector(
          '[aria-label="Variables and Headers"]',
        );
        expect(section).toBeVisible();
        const variablesRadio = container.querySelector(
          'input[type="radio"][value="variables"]',
        );
        expect(variablesRadio).toBeChecked();
      });
    });

    it('correctly displays request headers editor when using defaultEditorToolsVisibility prop', async () => {
      const { container } = render(
        <GraphiQL
          fetcher={noOpFetcher}
          defaultEditorToolsVisibility="headers"
        />,
      );
      await waitFor(() => {
        // The editor tools section should be visible and the Headers radio checked
        const section = container.querySelector(
          '[aria-label="Variables and Headers"]',
        );
        expect(section).toBeVisible();
        const headersRadio = container.querySelector(
          'input[type="radio"][value="headers"]',
        );
        expect(headersRadio).toBeChecked();
      });
    });

    it('correctly hides editor tools when using defaultEditorToolsVisibility prop is false but either of the editors has a value', async () => {
      const { container } = render(
        <GraphiQL
          fetcher={noOpFetcher}
          initialVariables="🚀"
          defaultEditorToolsVisibility={false}
        />,
      );

      const editorToolTabPanelWrap = container.querySelector(
        '.graphiql-editor-tool',
      );

      await waitFor(() => {
        expect(editorToolTabPanelWrap).not.toBeVisible();
      });
    });
  }); // editor tools

  describe('panel resizing', () => {
    it('readjusts the query wrapper flex style field when the result panel is resized', async () => {
      // Mock the drag bar width
      const clientWidthSpy = vi
        .spyOn(Element.prototype, 'clientWidth', 'get')
        .mockReturnValue(0);
      // Mock the container width
      const boundingClientRectSpy = vi
        .spyOn(Element.prototype, 'getBoundingClientRect')
        .mockReturnValue({ left: 0, right: 900 } as DOMRect);

      const { container } = render(<GraphiQL fetcher={noOpFetcher} />);

      const dragBar = container.querySelector('.graphiql-horizontal-drag-bar')!;
      const editorColumn = container.querySelector<HTMLDivElement>(
        '.graphiql-editor-column',
      )!;

      act(() => {
        fireEvent.mouseDown(dragBar, {
          button: 0,
          ctrlKey: false,
        });

        fireEvent.mouseMove(dragBar, {
          buttons: 1,
          clientX: 700,
        });

        fireEvent.mouseUp(dragBar);
      });

      await waitFor(() => {
        // 700 / (900 - 700) = 3.5
        expect(editorColumn.style.flexGrow).toEqual('3.5');
      });

      clientWidthSpy.mockRestore();
      boundingClientRectSpy.mockRestore();
    });

    it('allows for resizing the doc explorer correctly', async () => {
      // Mock the drag bar width
      const clientWidthSpy = vi
        .spyOn(Element.prototype, 'clientWidth', 'get')
        .mockReturnValue(0);
      // Mock the container width
      const boundingClientRectSpy = vi
        .spyOn(Element.prototype, 'getBoundingClientRect')
        .mockReturnValue({ left: 0, right: 1200 } as DOMRect);

      const { container } = render(<GraphiQL fetcher={noOpFetcher} />);

      act(() => {
        fireEvent.click(
          container.querySelector(
            '[aria-label="Show Documentation Explorer"]',
          )!,
        );
      });

      const dragBar = container.querySelector('.graphiql-horizontal-drag-bar')!;

      act(() => {
        fireEvent.mouseDown(dragBar, {
          clientX: 3,
        });

        fireEvent.mouseMove(dragBar, {
          buttons: 1,
          clientX: 800,
        });
        fireEvent.mouseUp(dragBar);
      });

      await waitFor(() => {
        // CSSOM serialization can round the resize ratio.
        expect(
          Number(
            container.querySelector<HTMLDivElement>('.graphiql-plugin')!.style
              .flexGrow,
          ),
        ).toBeCloseTo(797 / (1200 - 797), 5);
      });

      clientWidthSpy.mockRestore();
      boundingClientRectSpy.mockRestore();
    });
  }); // panel resizing

  describe('Settings dialog', () => {
    async function openSettings(container: HTMLElement) {
      await act(async () => {
        fireEvent.click(container.querySelector('[aria-label="Settings"]')!);
        await new Promise(resolve => setTimeout(resolve, 0));
      });
      return document.querySelector<HTMLElement>('[role="dialog"]')!;
    }

    it('updates the open Settings dialog without styling the portal host', async () => {
      const { container: portalHost } = render(<div />);
      portalHost.dataset.theme = 'light';
      const { container: outerHost } = render(<div />);
      const { container } = render(
        <PortalProvider container={outerHost}>
          <GraphiQL fetcher={noOpFetcher} portalContainer={portalHost} />
        </PortalProvider>,
      );

      const dialog = await openSettings(container);
      expect(portalHost).toContainElement(dialog);
      expect(
        portalHost.querySelector('.graphiql-dialog-overlay'),
      ).toBeInTheDocument();

      const settings = within(dialog);
      const density = settings.getByRole('group', { name: 'Density' });
      fireEvent.click(within(density).getByLabelText('Compact'));
      fireEvent.click(settings.getByLabelText('Large'));
      fireEvent.click(settings.getByLabelText('Dark'));

      const theme = dialog.closest('.graphiql-theme');
      expect(theme).toHaveAttribute('data-theme', 'dark');
      expect(theme).toHaveAttribute('data-density', 'compact');
      expect(theme).toHaveAttribute('data-font-size', 'large');
      expect(portalHost).toHaveAttribute('data-theme', 'light');
      expect(portalHost).not.toHaveAttribute('data-density');
      expect(portalHost).not.toHaveAttribute('data-font-size');
    });

    it('keeps separate portal scopes for instances sharing a host', () => {
      const first = render(
        <GraphiQL fetcher={noOpFetcher} portalContainer={document.body} />,
      );
      const second = render(
        <GraphiQL fetcher={noOpFetcher} portalContainer={document.body} />,
      );
      const scopes = document.getElementsByClassName('graphiql-theme');
      expect(scopes).toHaveLength(2);
      first.unmount();
      expect(scopes).toHaveLength(1);
      second.unmount();
      expect(scopes).toHaveLength(0);
    });

    it.each(['graphiql-theme', 'graphiql-container'])(
      'preserves the theme of a portal host inside .%s',
      async className => {
        const { container: scope } = render(<div />);
        scope.className = className;
        const portalHost = scope.firstElementChild as HTMLElement;
        const { container } = render(
          <GraphiQL fetcher={noOpFetcher} portalContainer={portalHost} />,
        );

        expect(portalHost).toContainElement(await openSettings(container));
        expect(portalHost.querySelector('.graphiql-theme')).toBeNull();
      },
    );

    it.each([undefined, null])(
      'renders Settings inside GraphiQL when portalContainer is %s',
      async portalContainer => {
        const { container: outerHost } = render(<div />);
        const { container } = render(
          <PortalProvider container={outerHost}>
            <GraphiQL fetcher={noOpFetcher} portalContainer={portalContainer} />
          </PortalProvider>,
        );

        expect(container.querySelector('.graphiql-container')).toContainElement(
          await openSettings(container),
        );
      },
    );

    it('shows the persist-headers control when shouldPersistHeaders is true', async () => {
      const { container } = render(
        <GraphiQL shouldPersistHeaders fetcher={noOpFetcher} />,
      );
      const dialog = await openSettings(container);
      expect(dialog).toHaveTextContent('Persist headers');
    });

    it('shows the persist-headers control by default', async () => {
      const { container } = render(<GraphiQL fetcher={noOpFetcher} />);
      const dialog = await openSettings(container);
      expect(dialog).toHaveTextContent('Persist headers');
    });

    it('hides the persist-headers control when shouldPersistHeaders is false', async () => {
      const { container } = render(
        <GraphiQL shouldPersistHeaders={false} fetcher={noOpFetcher} />,
      );
      const dialog = await openSettings(container);
      // "Density" confirms the dialog is open before asserting absence.
      expect(dialog).toHaveTextContent('Density');
      expect(dialog).not.toHaveTextContent('Persist headers');
    });

    describe('the persist-headers setting a user chose', () => {
      const persistHeadersValue = (dialog: HTMLElement) =>
        dialog.querySelector<HTMLInputElement>('fieldset input[value="on"]')!
          .checked
          ? 'on'
          : 'off';

      // Tab state is written after a debounce, so a test that ended just
      // before can still write its tabs. Wait for the tab of this test.
      const storedTab = (query: string) =>
        waitFor(() => {
          const stored = JSON.parse(
            localStorage.getItem('graphiql:tabState') ?? '{"tabs":[]}',
          );
          const tab = stored.tabs.find(
            (t: { query: string | null }) => t.query === query,
          );
          expect(tab).toBeDefined();
          return tab as { headers?: string | null };
        });

      it('keeps it on after a reload when shouldPersistHeaders is not set', async () => {
        localStorage.setItem('graphiql:shouldPersistHeaders', 'true');
        const { container } = render(<GraphiQL fetcher={noOpFetcher} />);
        const dialog = await openSettings(container);
        expect(persistHeadersValue(dialog)).toBe('on');
      });

      it('keeps the headers in storage when shouldPersistHeaders is not set', async () => {
        localStorage.setItem('graphiql:shouldPersistHeaders', 'true');
        localStorage.setItem('graphiql:headers', '{"X-Test":"1"}');
        render(
          <GraphiQL initialQuery="# headers-kept" fetcher={noOpFetcher} />,
        );
        const tab = await storedTab('# headers-kept');
        expect(tab.headers).toBe('{"X-Test":"1"}');
      });

      it('keeps it off after a reload when shouldPersistHeaders is true', async () => {
        localStorage.setItem('graphiql:shouldPersistHeaders', 'false');
        const { container } = render(
          <GraphiQL shouldPersistHeaders fetcher={noOpFetcher} />,
        );
        const dialog = await openSettings(container);
        expect(persistHeadersValue(dialog)).toBe('off');
      });

      it('is ignored when shouldPersistHeaders is false', async () => {
        localStorage.setItem('graphiql:shouldPersistHeaders', 'true');
        localStorage.setItem('graphiql:headers', '{"X-Test":"1"}');
        render(
          <GraphiQL
            shouldPersistHeaders={false}
            initialQuery="# headers-dropped"
            fetcher={noOpFetcher}
          />,
        );
        const tab = await storedTab('# headers-dropped');
        expect(tab.headers ?? null).toBeNull();
      });
    });

    it('hides the theme control when forcedTheme is set', async () => {
      const { container } = render(
        <GraphiQL forcedTheme="dark" fetcher={noOpFetcher} />,
      );
      const dialog = await openSettings(container);
      expect(dialog).toHaveTextContent('Density');
      expect(dialog).not.toHaveTextContent('Theme');
    });
  });

  describe('Tabs', () => {
    it('show tabs', async () => {
      const { container } = render(<GraphiQL fetcher={noOpFetcher} />);

      await waitFor(() => {
        expect(
          container.querySelectorAll('.graphiql-tabs .graphiql-tab'),
        ).toHaveLength(1);
      });

      act(() => {
        fireEvent.click(container.querySelector('.graphiql-tab-add')!);
      });

      await waitFor(() => {
        expect(
          container.querySelectorAll('.graphiql-tabs .graphiql-tab'),
        ).toHaveLength(2);
      });

      act(() => {
        fireEvent.click(container.querySelector('.graphiql-tab-add')!);
      });

      await waitFor(() => {
        expect(
          container.querySelectorAll('.graphiql-tabs .graphiql-tab'),
        ).toHaveLength(3);
      });
    });

    it('each tab has a close button when multiple tabs are open', async () => {
      const { container } = render(<GraphiQL fetcher={noOpFetcher} />);

      await waitFor(() => {
        expect(
          container.querySelectorAll('.graphiql-tab .graphiql-tab-close'),
        ).toHaveLength(0);
      });

      act(() => {
        fireEvent.click(container.querySelector('.graphiql-tab-add')!);
      });

      await waitFor(() => {
        expect(
          container.querySelectorAll('.graphiql-tab .graphiql-tab-close'),
        ).toHaveLength(2);
      });

      act(() => {
        fireEvent.click(container.querySelector('.graphiql-tab-add')!);
      });

      await waitFor(() => {
        expect(
          container.querySelectorAll('.graphiql-tab .graphiql-tab-close'),
        ).toHaveLength(3);
      });
    });

    it('close button removes a tab', async () => {
      const { container } = render(<GraphiQL fetcher={noOpFetcher} />);

      act(() => {
        fireEvent.click(container.querySelector('.graphiql-tab-add')!);
      });

      await waitFor(() => {
        expect(
          container.querySelectorAll('.graphiql-tab .graphiql-tab-close'),
        ).toHaveLength(2);
      });

      act(() => {
        fireEvent.click(
          container.querySelector('.graphiql-tab .graphiql-tab-close')!,
        );
      });

      await waitFor(() => {
        expect(
          container.querySelectorAll('.graphiql-tabs .graphiql-tab'),
        ).toHaveLength(1);
        expect(
          container.querySelectorAll('.graphiql-tab .graphiql-tab-close'),
        ).toHaveLength(0);
      });
    });

    it('keeps the active tab active when a tab to its right is closed', async () => {
      const { container } = render(
        <GraphiQL
          fetcher={noOpFetcher}
          defaultTabs={[
            { query: 'query First { first }' },
            { query: 'query Second { second }' },
            { query: 'query Third { third }' },
          ]}
        />,
      );

      await waitFor(() => {
        expect(
          container.querySelectorAll('.graphiql-tabs .graphiql-tab'),
        ).toHaveLength(3);
      });

      act(() => {
        fireEvent.click(container.querySelectorAll('.graphiql-tab-button')[1]!);
      });

      await waitFor(() => {
        expect(
          container.querySelectorAll('.graphiql-tabs .graphiql-tab')[1],
        ).toHaveClass('graphiql-tab-active');
      });

      act(() => {
        fireEvent.click(
          container.querySelectorAll('.graphiql-tab .graphiql-tab-close')[2]!,
        );
      });

      await waitFor(() => {
        expect(
          container.querySelectorAll('.graphiql-tabs .graphiql-tab'),
        ).toHaveLength(2);
      });

      expect(
        container.querySelectorAll('.graphiql-tabs .graphiql-tab')[1],
      ).toHaveClass('graphiql-tab-active');
      expect(
        container.querySelectorAll('.graphiql-tab-button')[1],
      ).toHaveTextContent('Second');
    });

    it('restores the active stored tab when individual editor keys are absent', async () => {
      const storage = new StorageAPI();
      const query = 'query Second { second }';
      const variables = '{"id": 2}';
      const headers = '{"X-Test": "second"}';
      storage.set(
        'tabState',
        JSON.stringify({
          activeTabIndex: 1,
          tabs: ['query First { first }', query].map((tabQuery, index) => ({
            id: String(index),
            title: index === 0 ? 'First' : 'Second',
            query: tabQuery,
            variables,
            headers,
            operationName: index === 0 ? 'First' : 'Second',
            response: null,
          })),
        }),
      );

      function InitialEditorState() {
        const state = useGraphiQL(value => ({
          activeTabIndex: value.activeTabIndex,
          tabCount: value.tabs.length,
          query: value.initialQuery,
          variables: value.initialVariables,
          headers: value.initialHeaders,
        }));
        return <output>{JSON.stringify(state)}</output>;
      }

      const { container } = render(
        <GraphiQLProvider
          fetcher={noOpFetcher}
          schema={null}
          shouldPersistHeaders
        >
          <InitialEditorState />
        </GraphiQLProvider>,
      );

      await waitFor(() => {
        expect(container.querySelector('output')?.textContent).toBe(
          JSON.stringify({
            activeTabIndex: 1,
            tabCount: 2,
            query,
            variables,
            headers,
          }),
        );
      });
    });

    it('shows default tabs', async () => {
      const { container } = render(
        <GraphiQL
          fetcher={noOpFetcher}
          defaultTabs={[
            {
              query: 'query Person { person { name } }',
            },
            {
              query: 'query Image { image }',
            },
          ]}
        />,
      );

      await waitFor(() => {
        expect(
          container.querySelectorAll('.graphiql-tabs .graphiql-tab'),
        ).toHaveLength(2);
      });
    });
  });

  describe('children overrides', () => {
    const MyFunctionalComponent = () => {
      return null;
    };

    it('properly ignores fragments', async () => {
      const myFragment = (
        <>
          <MyFunctionalComponent />
          <MyFunctionalComponent />
        </>
      );

      const { container } = render(
        <GraphiQL fetcher={noOpFetcher}>{myFragment}</GraphiQL>,
      );

      await waitFor(() => {
        expect(
          container.querySelector('.graphiql-container'),
        ).toBeInTheDocument();
        expect(
          container.querySelector('.graphiql-footer'),
        ).not.toBeInTheDocument();
      });
    });

    it('properly ignores non-override children components', async () => {
      const { container } = render(
        <GraphiQL fetcher={noOpFetcher}>
          <MyFunctionalComponent />
        </GraphiQL>,
      );

      await waitFor(() => {
        expect(
          container.querySelector('.graphiql-container'),
        ).toBeInTheDocument();
        expect(
          container.querySelector('.graphiql-footer'),
        ).not.toBeInTheDocument();
      });
    });

    it('properly ignores non-override class components', async () => {
      // eslint-disable-next-line react/prefer-stateless-function
      class MyClassComponent extends Component {
        render() {
          return null;
        }
      }

      const { container } = render(
        <GraphiQL fetcher={noOpFetcher}>
          <MyClassComponent />
        </GraphiQL>,
      );

      await waitFor(() => {
        expect(
          container.querySelector('.graphiql-container'),
        ).toBeInTheDocument();
        expect(
          container.querySelector('.graphiql-footer'),
        ).not.toBeInTheDocument();
      });
    });

    describe('GraphiQL.Footer', () => {
      it('can be overridden using the exported type', async () => {
        const { container } = render(
          <GraphiQL fetcher={noOpFetcher}>
            <GraphiQL.Footer>
              <ToolbarButton label="My Fun Label" />
            </GraphiQL.Footer>
          </GraphiQL>,
        );

        await waitFor(() => {
          expect(
            container.querySelectorAll('.graphiql-footer button'),
          ).toHaveLength(1);
        });
      });
    });
  });

  describe('Short Keys dialog', () => {
    it('opens from the activity rail and returns focus to its button', async () => {
      const { container } = render(<GraphiQL fetcher={noOpFetcher} />);
      const button = container.querySelector<HTMLButtonElement>(
        '[aria-label="Keyboard shortcuts"]',
      )!;
      expect(button).toBeInTheDocument();

      await act(async () => {
        fireEvent.click(button);
        await new Promise(resolve => setTimeout(resolve, 0));
      });
      const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
      expect(dialog).toHaveTextContent('Short Keys');
      expect(dialog).toHaveTextContent('Prettify editors');

      await act(async () => {
        fireEvent.keyDown(dialog, { key: 'Escape' });
        await new Promise(resolve => setTimeout(resolve, 0));
      });
      await waitFor(() => {
        expect(document.querySelector('[role="dialog"]')).toBeNull();
      });
      expect(button).toHaveFocus();
    });
  });

  describe('tab strip actions', () => {
    // jsdom's user agent is not macOS, so the keys render as on Windows and
    // Linux, where all four bindings use Ctrl.
    it.each([
      ['Prettify editors', 'Prettify editors shortcut', ['Shift', 'Ctrl', 'P']],
      ['Merge fragments', 'Merge fragments shortcut', ['Shift', 'Ctrl', 'M']],
      ['Copy operation', 'Copy operation shortcut', ['Shift', 'Ctrl', 'C']],
      ['Save operation', 'Save operation shortcut', ['Ctrl', 'S']],
    ])('shows the shortcut in the %s tooltip', async (label, hint, keys) => {
      const { container } = render(<GraphiQL fetcher={noOpFetcher} />);
      const button = container.querySelector<HTMLButtonElement>(
        `[aria-label="${label}"]`,
      )!;

      await act(async () => {
        fireEvent.focus(button);
        await new Promise(resolve => setTimeout(resolve, 0));
      });
      await waitFor(() => {
        expect(
          document.querySelector(`[aria-label="${hint}"]`),
        ).toBeInTheDocument();
      });
      const shown = [
        ...document.querySelectorAll(`[aria-label="${hint}"] kbd`),
      ].map(kbd => kbd.textContent);
      expect(shown).toEqual(keys);
    });

    it('renders exactly one prettify, merge, copy, and save action', async () => {
      const { container } = render(<GraphiQL fetcher={noOpFetcher} />);

      await waitFor(() => {
        expect(
          container.querySelectorAll('[aria-label="Prettify editors"]'),
        ).toHaveLength(1);
        expect(
          container.querySelectorAll('[aria-label="Merge fragments"]'),
        ).toHaveLength(1);
        expect(
          container.querySelectorAll('[aria-label="Copy operation"]'),
        ).toHaveLength(1);
        expect(
          container.querySelectorAll('[aria-label="Save operation"]'),
        ).toHaveLength(1);
      });
    });

    describe('Cmd/Ctrl+S', () => {
      const shortcut = { code: 'KeyS', metaKey: isMacOs, ctrlKey: !isMacOs };

      it('saves from anywhere inside GraphiQL when a save handler is registered', async () => {
        const saveHandler = vi.fn(async () => true);
        const RegisterSaveHandler: FC = () => {
          const { registerSaveHandler } = useGraphiQLActions();
          useEffect(
            () => registerSaveHandler(saveHandler),
            [registerSaveHandler],
          );
          return null;
        };
        const { getByRole } = render(
          <>
            <button type="button">Host save</button>
            <GraphiQL fetcher={noOpFetcher} plugins={[]}>
              <RegisterSaveHandler />
            </GraphiQL>
          </>,
        );
        await waitFor(() => {
          expect(getByRole('button', { name: 'Save operation' })).toBeVisible();
        });

        const hostButton = getByRole('button', { name: 'Host save' });
        expect(fireEvent.keyDown(hostButton, shortcut)).toBe(true);
        expect(saveHandler).not.toHaveBeenCalled();

        const settingsButton = getByRole('button', { name: 'Settings' });
        expect(
          fireEvent.keyDown(settingsButton, { ...shortcut, shiftKey: true }),
        ).toBe(true);
        expect(saveHandler).not.toHaveBeenCalled();

        expect(fireEvent.keyDown(settingsButton, shortcut)).toBe(false);
        expect(saveHandler).toHaveBeenCalledTimes(1);
      });

      it("leaves the browser's shortcut alone without a save handler", async () => {
        const { getByRole, queryByRole } = render(
          <GraphiQL fetcher={noOpFetcher} plugins={[]} />,
        );
        const settingsButton = getByRole('button', { name: 'Settings' });
        await waitFor(() => {
          expect(settingsButton).toBeVisible();
        });
        expect(queryByRole('button', { name: 'Save operation' })).toBeNull();

        expect(fireEvent.keyDown(settingsButton, shortcut)).toBe(true);
      });
    });

    it('merges fragments into the operation when Merge Fragments is clicked', async () => {
      let queryEditor: MonacoEditor;
      let documentAST: unknown;

      const HookConsumer: FC = () => {
        const $queryEditor = useGraphiQL(state => state.queryEditor);
        const $documentAST = useGraphiQL(state => state.documentAST);
        useEffect(() => {
          queryEditor = $queryEditor!;
          documentAST = $documentAST;
        }, [$queryEditor, $documentAST]);
        return null;
      };

      const { getByLabelText } = render(
        <GraphiQL fetcher={noOpFetcher}>
          <HookConsumer />
        </GraphiQL>,
      );

      const query = `fragment NameFragment on Query { q }
query TestQuery { ...NameFragment }`;

      await waitFor(() => {
        expect(queryEditor).toBeTruthy();
      });
      act(() => {
        queryEditor.setValue(query);
      });

      await waitFor(() => {
        expect(queryEditor.getValue()).toContain('...NameFragment');
        // The editor debounces content-change handling before it updates the
        // document AST that `mergeQuery` reads from.
        expect(documentAST).toBeTruthy();
      });

      fireEvent.click(getByLabelText('Merge fragments'));

      await waitFor(() => {
        const merged = queryEditor.getValue();
        expect(merged).not.toContain('...NameFragment');
        expect(merged).toContain('q');
      });
    }, 15_000);
  });

  it('should support multiple instances', async () => {
    const queryEditors: Record<0 | 1, MonacoEditor> = Object.create(null);

    const HookConsumer: FC<{ id: 0 | 1 }> = ({ id }) => {
      const $queryEditor = useGraphiQL(state => state.queryEditor);
      useEffect(() => {
        queryEditors[id] = $queryEditor!;
      }, [$queryEditor, id]);
      return null;
    };

    const { container, getAllByLabelText } = render(
      <>
        <GraphiQL fetcher={noOpFetcher}>
          <HookConsumer id={0} />
        </GraphiQL>
        <GraphiQL fetcher={noOpFetcher}>
          <HookConsumer id={1} />
        </GraphiQL>
      </>,
    );
    const [firstEl, secondEl] = container.querySelectorAll(
      '.graphiql-container',
    );
    expect(firstEl).toBeInTheDocument();
    expect(secondEl).toBeInTheDocument();
    const [showDocExplorerButton] = getAllByLabelText(
      'Show Documentation Explorer',
    );
    const [addTab] = getAllByLabelText('New tab');
    fireEvent.click(showDocExplorerButton!);
    fireEvent.click(addTab!);

    await waitFor(() => {
      // Plugin store
      expect(
        firstEl!.querySelector('.graphiql-doc-explorer'),
      ).toBeInTheDocument();
      expect(
        secondEl!.querySelector('.graphiql-doc-explorer'),
      ).not.toBeInTheDocument();

      // Editor store
      expect(firstEl!.querySelectorAll('.graphiql-tab').length).toBe(2);
      expect(secondEl!.querySelectorAll('.graphiql-tab').length).toBe(1);

      // Query
      queryEditors[0].setValue('{__typename}');
      queryEditors[1].setValue('bar');
      const editors = container.querySelectorAll<HTMLDivElement>(
        '.graphiql-query-editor .monaco-scrollable-element',
      );
      expect(editors[0]!.textContent).toBe('{__typename}');
      expect(editors[1]!.textContent).toBe('bar');
    });
  });

  it('`useOperationsEditorState` hook', async () => {
    let hookResult: ReturnType<typeof useOperationsEditorState>;
    let queryEditor: MonacoEditor;

    const HookConsumer: FC = () => {
      const $hookResult = useOperationsEditorState();
      const $queryEditor = useGraphiQL(state => state.queryEditor);
      useEffect(() => {
        hookResult = $hookResult;
        queryEditor = $queryEditor!;
      }, [$hookResult, $queryEditor]);
      return null;
    };

    const { container } = render(
      <GraphiQL fetcher={noOpFetcher} initialQuery="query { hello }">
        <HookConsumer />
      </GraphiQL>,
    );
    let editor: HTMLDivElement = null!;

    // Assert initial values
    await waitFor(() => {
      editor = container.querySelector<HTMLDivElement>(
        '.graphiql-editor .monaco-scrollable-element',
      )!;
      expect(editor.textContent).toBe('query { hello }');
      expect(hookResult[0]).toBe('query { hello }');
    });
    // Assert value was changed after UI editing
    await waitFor(() => {
      const newValue = 'bar';
      queryEditor.setValue(newValue);
      expect(editor.textContent).toBe(newValue);
      expect(hookResult[0]).toBe(newValue);
    });

    // Assert using hook handler
    await waitFor(() => {
      const newValue = 'foo';
      hookResult[1](newValue);
      expect(editor.textContent).toBe(newValue);
      expect(hookResult[0]).toBe(newValue);
    });
  });
});
