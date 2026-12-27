import { getSelectedOperationName } from '@graphiql/toolkit';
import type { DocumentNode, OperationDefinitionNode } from 'graphql';
import {
  getOperationFacts,
  getContextAtPosition,
} from 'graphql-language-service';
import { FC, useEffect, useRef } from 'react';
import { useMonaco } from '../stores';
import { useGraphiQL, useGraphiQLActions } from './provider';
import {
  getOrCreateModel,
  createEditor,
  onEditorContainerKeyDown,
} from '../utility/create-editor';
import { clsx } from 'clsx';
import { debounce, pick, cleanupDisposables } from '../utility';
import { Uri, Range } from '../utility/monaco-ssr';
import type { MonacoEditor, EditorProps, SchemaReference } from '../types';
import {
  KEY_BINDINGS,
  URI_NAME,
  STORAGE_KEY,
  MONACO_GRAPHQL_DIAGNOSTIC_SETTINGS,
} from '../constants';
import type * as monaco from 'monaco-editor';
import { toGraphQLPosition } from 'monaco-graphql/esm/utils.js';

interface OperationEditorProps extends EditorProps {
  /**
   * Invoked when a reference to the GraphQL schema (type or field) is clicked
   * as part of the editor or one of its tooltips.
   * @param reference - The reference that has been clicked.
   */
  onClickReference?(reference: SchemaReference): void;

  /**
   * Invoked when the contents of the operation editor change.
   * @param value - The new contents of the editor.
   * @param documentAST - The editor contents parsed into a GraphQL document.
   */
  onEdit?(value: string, documentAST?: DocumentNode): void;
}

// monaco-editor's `CursorChangeReason.Explicit` — a cursor move the user made
// directly (mouse or keyboard), as opposed to one caused by a content change
// (`ContentFlush`, e.g. a `setValue` from a plugin) or a programmatic
// `setPosition`. Inlined as a literal to avoid pulling monaco-editor in just
// for the enum.
const CURSOR_CHANGE_EXPLICIT = 3;

/**
 * Returns the name of the operation whose source range contains the editor's
 * cursor, or `undefined` when the cursor is outside every operation or the
 * containing operation is anonymous.
 */
export function getOperationNameAtCursor(
  editor: monaco.editor.ICodeEditor,
  operations: readonly OperationDefinitionNode[],
): string | undefined {
  const position = editor.getPosition();
  if (!position) {
    return undefined;
  }
  const cursorIndex = editor.getModel()!.getOffsetAt(position);

  let operationName: string | undefined;
  for (const operation of operations) {
    if (
      operation.loc &&
      operation.loc.start <= cursorIndex &&
      operation.loc.end >= cursorIndex
    ) {
      operationName = operation.name?.value;
    }
  }
  return operationName;
}

export function selectOperationName(
  editor: monaco.editor.ICodeEditor,
  previousOperations: OperationDefinitionNode[] | undefined,
  previousName: string | undefined,
  nextOperations: OperationDefinitionNode[] | undefined,
  followCursor: boolean,
): string | undefined {
  return (
    (followCursor &&
      nextOperations &&
      getOperationNameAtCursor(editor, nextOperations)) ||
    getSelectedOperationName(previousOperations, previousName, nextOperations)
  );
}

export const OperationEditor: FC<OperationEditorProps> = ({
  onClickReference,
  onEdit,
  ...props
}) => {
  const {
    setOperationName,
    setEditor,
    updateActiveTabValues,
    setVisiblePlugin,
    setSchemaReference,
    run,
    setOperationFacts,
    copyQuery,
    prettifyEditors,
    mergeQuery,
    saveQuery,
  } = useGraphiQLActions();
  const {
    initialQuery,
    schema,
    customScalarSchemas,
    referencePlugin,
    operations,
    operationName,
    externalFragments,
    uriInstanceId,
    storage,
  } = useGraphiQL(
    pick(
      'initialQuery',
      'schema',
      'customScalarSchemas',
      'referencePlugin',
      'operations',
      'operationName',
      'externalFragments',
      'uriInstanceId',
      'storage',
    ),
  );
  const ref = useRef<HTMLDivElement>(null!);
  const { monacoGraphQL, monaco } = useMonaco();
  const onClickReferenceRef = useRef<OperationEditorProps['onClickReference']>(
    null!,
  );
  useEffect(() => {
    onClickReferenceRef.current = onClickReference;
  }, [onClickReference]);

  // The content-change handler below is registered once on mount, so it would
  // otherwise close over the initial (undefined) operation name, schema, and
  // operations. Mirror them into refs so it reconciles against current values
  // instead of reverting the selection to the first operation on every edit.
  const operationNameRef = useRef(operationName);
  const operationsRef = useRef(operations);
  const schemaRef = useRef(schema);
  useEffect(() => {
    operationNameRef.current = operationName;
    operationsRef.current = operations;
    schemaRef.current = schema;
  }, [operationName, operations, schema]);

  /*
  useEffect(() => {
    void importCodeMirrorImports().then(CodeMirror => {
      const container = ref.current;
      const newEditor = CodeMirror(container, {
        hintOptions: {
          closeOnUnfocus: false,
          completeSingle: false,
          autocompleteOptions: {
            // for the operation editor, restrict to executable type definitions
            mode: GraphQLDocumentMode.EXECUTABLE,
          },
        },
        info: {
          renderDescription: (text: string) => markdown.render(text),
          onClick(reference: SchemaReference) {
            onClickReferenceRef(reference);
          },
        },
        jump: {
          onClick(reference: SchemaReference) {
            onClickReferenceRef(reference);
          },
        },
      });

      function showHint() {
        newEditor.showHint({ completeSingle: true, container });
      }

      newEditor.addKeyMap({
        'Cmd-Space': showHint,
        'Ctrl-Space': showHint,
        'Alt-Space': showHint,
        'Shift-Space': showHint,
        'Shift-Alt-Space': showHint,
      });

      let showingHints = false;

      // fired whenever a hint dialog opens
      newEditor.on('startCompletion', () => {
        showingHints = true;
      });

      // the codemirror hint extension fires this anytime the dialog is closed
      // via any method (e.g., focus blur, escape key, ...)
      newEditor.on('endCompletion', () => {
        showingHints = false;
      });

      newEditor.on('keydown', (editorInstance, event) => {
        if (event.key === 'Escape' && showingHints) {
          event.stopPropagation();
        }
      });

      newEditor.on('beforeChange', (editorInstance, change) => {
        // The update function is only present on non-redo, non-undo events.
        if (change.origin === 'paste') {
          const text = change.text.map(normalizeWhitespace);
          change.update?.(change.from, change.to, text);
        }
      });
    });
  }, []);
    */

  function getAndUpdateOperationFacts(
    editorInstance: monaco.editor.ICodeEditor,
    followCursor = false,
  ) {
    const currentSchema = schemaRef.current;
    const currentOperations = operationsRef.current;
    const currentOperationName = operationNameRef.current;
    const operationFacts = getOperationFacts(
      currentSchema,
      editorInstance.getValue(),
      {
        experimentalFragmentArguments:
          monacoGraphQL?.experimentalFragmentArguments,
      },
    );
    // Update the operation name should any query names change.
    const newOperationName = selectOperationName(
      editorInstance,
      currentOperations,
      currentOperationName,
      operationFacts?.operations,
      followCursor,
    );
    setOperationFacts({
      documentAST: operationFacts?.documentAST,
      operationName: newOperationName,
      operations: operationFacts?.operations,
    });

    return operationFacts
      ? { ...operationFacts, operationName: newOperationName }
      : null;
  }

  const runAtCursorRef = useRef<monaco.editor.IActionDescriptor['run']>(null!);

  useEffect(() => {
    runAtCursorRef.current = editor => {
      const currentFacts = getAndUpdateOperationFacts(editor);
      if (!currentFacts) {
        run();
        return;
      }
      const newOperationName = getOperationNameAtCursor(
        editor,
        currentFacts.operations,
      );
      if (newOperationName) {
        updateActiveTabValues({ operationName: newOperationName });
        if (newOperationName !== operationName) {
          setOperationName(newOperationName);
        }
      }
      run();
    };
  });

  // Keep the active operation in sync with the cursor: as it moves between
  // operations, `operationName` follows it (so the Run button, operation
  // dropdown, and operation-aware plugins all reflect where you are editing).
  const syncOperationNameToCursorRef = useRef<(editor: MonacoEditor) => void>(
    null!,
  );

  useEffect(() => {
    syncOperationNameToCursorRef.current = editor => {
      if (!operations) {
        return;
      }
      const newOperationName = getOperationNameAtCursor(editor, operations);
      if (newOperationName && newOperationName !== operationName) {
        setOperationName(newOperationName);
      }
    };
  }, [operationName, operations, setOperationName]);

  useEffect(() => {
    if (!monaco || !monacoGraphQL) {
      return;
    }
    const operationUri = Uri.file(`${uriInstanceId}${URI_NAME.operation}`);
    const variablesUri = Uri.file(`${uriInstanceId}${URI_NAME.variables}`);
    /**
     * Mutate the global `validateVariablesJSON` object to setup which operation editor is validated
     * by which variables editor. Since we can have multiple GraphiQL instances on the same page.
     */
    const { validateVariablesJSON } = MONACO_GRAPHQL_DIAGNOSTIC_SETTINGS;
    validateVariablesJSON![operationUri.toString()] = [variablesUri.toString()];
    monacoGraphQL.setDiagnosticSettings(MONACO_GRAPHQL_DIAGNOSTIC_SETTINGS);
    const model = getOrCreateModel({
      uri: operationUri.path.replace('/', ''),
      value: initialQuery,
    });
    const editor = createEditor(ref, {
      model,
      // Where the GraphQL language service has no completions, such as inside
      // a list argument right after picking it, Monaco falls back to plain
      // words from the open documents. Those are never valid there. This also
      // drops word suggestions inside strings and comments in this editor.
      suggest: { showWords: false },
    });
    setEditor({ queryEditor: editor });

    // We don't use the generic `useChangeHandler` hook here because we want to
    // have additional logic that updates the operation facts that we save in `editorStore`
    const handleChange = debounce(
      100,
      (event: monaco.editor.IModelContentChangedEvent) => {
        const query = editor.getValue();
        storage.set(STORAGE_KEY.query, query);

        const operationFacts = getAndUpdateOperationFacts(
          editor,
          !event.isFlush,
        );
        // Invoke callback props only after the operation facts have been updated
        onEdit?.(query, operationFacts?.documentAST);
        if (
          operationFacts?.operationName &&
          operationNameRef.current !== operationFacts.operationName
        ) {
          setOperationName(operationFacts.operationName);
        }

        updateActiveTabValues({
          query,
          operationName: operationFacts?.operationName ?? null,
        });
      },
    );
    // Call once to initially update the values
    getAndUpdateOperationFacts(editor);

    const disposables = [
      model.onDidChangeContent(handleChange),
      editor.onDidChangeCursorPosition(e => {
        // Only follow cursor moves the user made directly. A `setValue` or
        // programmatic `setPosition` (e.g. from the query builder writing back
        // an edit) must not change the active operation.
        if (e.reason === CURSOR_CHANGE_EXPLICIT) {
          syncOperationNameToCursorRef.current(editor);
        }
      }),
      // Drop pending content updates before disposing the editor.
      { dispose: () => handleChange.cancel() },
      editor.addAction({
        ...KEY_BINDINGS.runQuery,
        run: (...args) => runAtCursorRef.current(...args),
      }),
      editor.addAction({ ...KEY_BINDINGS.copyQuery, run: copyQuery }),
      editor.addAction({ ...KEY_BINDINGS.prettify, run: prettifyEditors }),
      editor.addAction({ ...KEY_BINDINGS.mergeFragments, run: mergeQuery }),
      editor.addAction({ ...KEY_BINDINGS.saveQuery, run: saveQuery }),
      editor,
      model,
    ];
    return cleanupDisposables(disposables);
  }, [monaco, monacoGraphQL]); // eslint-disable-line react-hooks/exhaustive-deps -- only on mount

  useEffect(() => {
    if (!schema || !monaco || !monacoGraphQL) {
      return;
    }
    monacoGraphQL.setSchemaConfig([
      {
        uri: `${uriInstanceId}${URI_NAME.schema}`,
        schema,
        customScalarSchemas,
      },
    ]);
    monacoGraphQL.setExternalFragmentDefinitions([
      ...externalFragments.values(),
    ]);
    if (!referencePlugin) {
      return;
    }

    let currentSchemaReference: SchemaReference | null = null;

    const disposables = [
      monaco.languages.registerDefinitionProvider('graphql', {
        provideDefinition(model, position, _token) {
          const graphQLPosition = toGraphQLPosition(position);
          const context = getContextAtPosition(
            model.getValue(),
            graphQLPosition,
            schema,
          );
          if (!context) {
            return;
          }
          const { typeInfo, token } = context;
          const { kind, step } = token.state;

          if (
            (kind === 'Field' && step === 0 && typeInfo.fieldDef) ||
            (kind === 'AliasedField' && step === 2 && typeInfo.fieldDef) ||
            (kind === 'ObjectField' && step === 0 && typeInfo.fieldDef) ||
            (kind === 'Directive' && step === 1 && typeInfo.directiveDef) ||
            (kind === 'Variable' && typeInfo.type) ||
            (kind === 'Argument' && step === 0 && typeInfo.argDef) ||
            (kind === 'EnumValue' &&
              typeInfo.enumValue &&
              'description' in typeInfo.enumValue) ||
            (kind === 'NamedType' &&
              typeInfo.type &&
              'description' in typeInfo.type)
          ) {
            currentSchemaReference = { kind, typeInfo };
            const { lineNumber, column } = position;
            const range = new Range(lineNumber, column, lineNumber, column);
            return [{ uri: model.uri, range }];
          }
          currentSchemaReference = null;
        },
      }),
      monaco.languages.registerReferenceProvider('graphql', {
        provideReferences(model, { lineNumber, column }, _context, _token) {
          if (!currentSchemaReference) {
            return;
          }
          setVisiblePlugin(referencePlugin);
          setSchemaReference(currentSchemaReference);
          onClickReferenceRef.current?.(currentSchemaReference);

          const range = new Range(lineNumber, column, lineNumber, column);
          return [{ uri: model.uri, range }];
        },
      }),
    ];
    return cleanupDisposables(disposables);
  }, [
    schema,
    customScalarSchemas,
    referencePlugin,
    setSchemaReference,
    setVisiblePlugin,
    externalFragments,
    uriInstanceId,
    monacoGraphQL,
    monaco,
  ]);

  return (
    <div
      ref={ref}
      tabIndex={0}
      onKeyDown={onEditorContainerKeyDown}
      {...props}
      className={clsx('graphiql-editor', props.className)}
    />
  );
};
