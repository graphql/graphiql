/**
 *  Copyright (c) 2021 GraphQL Contributors
 *  All rights reserved.
 *
 *  This source code is licensed under the license found in the
 *  LICENSE file in the root directory of this source tree.
 *
 */

import { IPosition } from '..';
import {
  CharacterStream,
  onlineParser,
  ContextToken,
  RuleKinds,
  State,
  getTypeInfo,
  parseDocument,
} from '.';
import {
  BREAK,
  FragmentDefinitionNode,
  GraphQLSchema,
  Kind,
  visit,
} from 'graphql';
import type { GraphQLLanguageServiceOptions } from '../types';

export type ParserCallbackFn = (
  stream: CharacterStream,
  state: State,
  style: string,
  index: number,
) => void | 'BREAK';

/**
 * Provides an utility function to parse a given query text and construct a
 * `token` context object.
 * A token context provides useful information about the token/style that
 * CharacterStream currently possesses, as well as the end state and style
 * of the token.
 */
export function runOnlineParser(
  queryText: string,
  callback: ParserCallbackFn,
  options?: GraphQLLanguageServiceOptions,
): ContextToken {
  return parseOnline(queryText, callback, options);
}

function parseOnline(
  queryText: string,
  callback: ParserCallbackFn,
  options?: GraphQLLanguageServiceOptions,
  stopOnBreak?: (state: State) => boolean,
): ContextToken {
  const lines = queryText.split('\n');
  const parser = onlineParser(options);
  let state = parser.startState();
  let style = '';

  let stream: CharacterStream = new CharacterStream('');

  for (let i = 0; i < lines.length; i++) {
    stream = new CharacterStream(lines[i]);
    if (stream.eol()) {
      style = parser.token(stream, state);
    }
    while (!stream.eol()) {
      style = parser.token(stream, state);
      const code = callback(stream, state, style, i);
      if (code === 'BREAK') {
        break;
      }
    }

    // Above while loop won't run if there is an empty line.
    // Run the callback one more time to catch this.
    const code = callback(stream, state, style, i);
    if (code === 'BREAK' && stopOnBreak?.(state)) {
      break;
    }

    if (!state.kind) {
      state = parser.startState();
    }
  }

  return {
    start: stream.getStartOfToken(),
    end: stream.getCurrentPosition(),
    string: stream.current(),
    state,
    style,
  };
}

export enum GraphQLDocumentMode {
  TYPE_SYSTEM = 'TYPE_SYSTEM',
  EXECUTABLE = 'EXECUTABLE',
  UNKNOWN = 'UNKNOWN',
}

export const TYPE_SYSTEM_KINDS: Kind[] = [
  // TypeSystemDefinition
  Kind.SCHEMA_DEFINITION,
  Kind.OPERATION_TYPE_DEFINITION,
  Kind.SCALAR_TYPE_DEFINITION,
  Kind.OBJECT_TYPE_DEFINITION,
  Kind.INTERFACE_TYPE_DEFINITION,
  Kind.UNION_TYPE_DEFINITION,
  Kind.ENUM_TYPE_DEFINITION,
  Kind.INPUT_OBJECT_TYPE_DEFINITION,
  Kind.DIRECTIVE_DEFINITION,
  // TypeSystemExtension
  Kind.SCHEMA_EXTENSION,
  Kind.SCALAR_TYPE_EXTENSION,
  Kind.OBJECT_TYPE_EXTENSION,
  Kind.INTERFACE_TYPE_EXTENSION,
  Kind.UNION_TYPE_EXTENSION,
  Kind.ENUM_TYPE_EXTENSION,
  Kind.INPUT_OBJECT_TYPE_EXTENSION,
];

const getParsedMode = (
  sdl: string | undefined,
  options?: GraphQLLanguageServiceOptions,
): GraphQLDocumentMode => {
  let mode = GraphQLDocumentMode.UNKNOWN;
  if (sdl) {
    try {
      visit(parseDocument(sdl, options), {
        enter(node) {
          if (node.kind === 'Document') {
            mode = GraphQLDocumentMode.EXECUTABLE;
            return;
          }
          if (TYPE_SYSTEM_KINDS.includes(node.kind)) {
            mode = GraphQLDocumentMode.TYPE_SYSTEM;
            return BREAK;
          }
          return false;
        },
      });
    } catch {
      return mode;
    }
  }
  return mode;
};

export function getDocumentMode(
  documentText: string,
  uri?: string,
  options?: GraphQLLanguageServiceOptions,
): GraphQLDocumentMode {
  if (uri?.endsWith('.graphqls')) {
    return GraphQLDocumentMode.TYPE_SYSTEM;
  }
  return getParsedMode(documentText, options);
}

/**
 * Given a query text and a cursor position, return the context token
 */
export function getTokenAtPosition(
  queryText: string,
  cursor: IPosition,
  offset = 0,
  options?: GraphQLLanguageServiceOptions,
): ContextToken {
  let tokenAtCursor: ContextToken | undefined;
  const token = parseOnline(
    queryText,
    (stream, state, style, index) => {
      if (index !== cursor.line) {
        return;
      }
      const end = stream.getCurrentPosition();
      const onEmptyLine =
        cursor.character === 0 && stream.sol() && stream.eol();
      if (!onEmptyLine && end + offset < cursor.character + 1) {
        return;
      }
      tokenAtCursor = {
        start: stream.getStartOfToken(),
        end,
        string: stream.current(),
        state: { ...state },
        style,
      };
      return 'BREAK';
    },
    options,
    // Later named types can update shared ancestors of the cursor state.
    // For fields and spreads inside a selection set those types are settled.
    ({ kind }) =>
      kind === RuleKinds.SELECTION_SET ||
      kind === RuleKinds.FIELD ||
      kind === RuleKinds.ALIASED_FIELD ||
      kind === RuleKinds.FRAGMENT_SPREAD,
  );

  return tokenAtCursor ?? token;
}

/**
 * Returns the token, state, typeInfo and mode at the cursor position
 * Used by getAutocompleteSuggestions
 */
export function getContextAtPosition(
  queryText: string,
  cursor: IPosition,
  schema: GraphQLSchema,
  contextToken?: ContextToken,
  options?: {
    mode?: GraphQLDocumentMode;
    uri?: string;
    fragmentDefinitions?: ReadonlyArray<FragmentDefinitionNode>;
    experimentalFragmentArguments?: boolean;
  },
  offset = 0,
): {
  token: ContextToken;
  state: State;
  typeInfo: ReturnType<typeof getTypeInfo>;
  mode: GraphQLDocumentMode;
} | null {
  const token: ContextToken =
    contextToken || getTokenAtPosition(queryText, cursor, offset, options);
  if (!token) {
    return null;
  }

  const state =
    token.state.kind === 'Invalid' ? token.state.prevState : token.state;
  if (!state) {
    return null;
  }

  // relieve flow errors by checking if `state` exists

  const typeInfo = getTypeInfo(
    schema,
    token.state,
    options?.fragmentDefinitions,
  );
  const mode =
    options?.mode || getDocumentMode(queryText, options?.uri, options);
  return {
    token,
    state,
    typeInfo,
    mode,
  };
}
