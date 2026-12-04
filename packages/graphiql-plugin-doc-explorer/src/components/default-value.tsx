import type { FC } from 'react';
import {
  astFromValue,
  print,
  type ConstValueNode,
  type ValueNode,
} from 'graphql';
import type { DocExplorerFieldDef } from '../context';
import './default-value.css';

const printDefault = (ast?: ValueNode | null): string => {
  if (!ast) {
    return '';
  }
  return print(ast);
};

/**
 * graphql 17 stores defaults in `default`: `{ literal }` from SDL and
 * introspection, `{ value }` from code. It leaves the deprecated
 * `defaultValue` undefined in the `literal` case. graphql 16 has only
 * `defaultValue`.
 */
export const getDefaultValueAST = (
  field: DocExplorerFieldDef,
): ValueNode | null | undefined => {
  if (!('defaultValue' in field)) {
    return null;
  }
  // Not in the graphql 16 types.
  const { default: defaultInput } = field as {
    default?: { value?: unknown; literal?: ConstValueNode };
  };
  if (defaultInput) {
    return defaultInput.literal ?? astFromValue(defaultInput.value, field.type);
  }
  if (field.defaultValue === undefined) {
    return null;
  }
  return astFromValue(field.defaultValue, field.type);
};

type DefaultValueProps = {
  /**
   * The field or argument for which to render the default value.
   */
  field: DocExplorerFieldDef;
};

export const DefaultValue: FC<DefaultValueProps> = ({ field }) => {
  const ast = getDefaultValueAST(field);
  if (!ast) {
    return null;
  }
  return (
    <>
      {' = '}
      <span className="graphiql-doc-explorer-default-value">
        {printDefault(ast)}
      </span>
    </>
  );
};
