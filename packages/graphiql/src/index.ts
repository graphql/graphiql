'use no memo';

/**
 *  Copyright (c) 2025 GraphQL Contributors.
 *
 *  This source code is licensed under the MIT license found in the
 *  LICENSE file in the root directory of this source tree.
 */
import './graphiql.css';
import './style-no-monaco.css';

export {
  GraphiQL,
  // https://github.com/graphql/graphiql/issues/4057
  GraphiQLInterface,
  DEFAULT_PLUGINS,
  type GraphiQLProps,
  type GraphiQLInterfaceProps,
} from './GraphiQL';

export { HISTORY_PLUGIN } from '@graphiql/plugin-history';
export { QUERY_BUILDER_PLUGIN } from '@graphiql/plugin-query-builder';
export { COLLECTIONS_PLUGIN } from '@graphiql/plugin-collections';
