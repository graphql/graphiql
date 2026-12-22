/**
 * List args must work where `crypto.randomUUID` is unavailable. Browsers only
 * expose it in secure contexts (HTTPS or localhost), so on plain HTTP "Add item"
 * and rendering existing list values must not depend on it.
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLInt, GraphQLList } from 'graphql';
import { type FC, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type ArgValue } from '../../lib/document-mutator';
import { ArgInput } from '../arg-input';

const idsArg = {
  name: 'ids',
  type: new GraphQLList(GraphQLInt),
  description: null,
  defaultValue: undefined,
  deprecationReason: null,
  extensions: {},
  astNode: undefined,
} as Parameters<typeof ArgInput>[0]['arg'];

const StatefulArgInput: FC<{ initialValue: ArgValue }> = ({ initialValue }) => {
  const [value, setValue] = useState<ArgValue>(initialValue);
  return <ArgInput arg={idsArg} value={value} onChange={setValue} />;
};

describe('list args without crypto.randomUUID (non-secure context)', () => {
  beforeEach(() => {
    // What a page served over plain HTTP sees: getRandomValues exists, randomUUID does not.
    const { getRandomValues } = globalThis.crypto;
    vi.stubGlobal('crypto', {
      getRandomValues: getRandomValues.bind(globalThis.crypto),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders existing list values', () => {
    render(<StatefulArgInput initialValue={['1', '2']} />);

    const inputs = screen.getAllByRole('spinbutton', { name: 'ids' });
    expect(inputs.map(input => (input as HTMLInputElement).value)).toEqual([
      '1',
      '2',
    ]);
  });

  it('adds an item when clicking "Add item"', async () => {
    const user = userEvent.setup();
    render(<StatefulArgInput initialValue={[]} />);

    await user.click(screen.getByRole('button', { name: /add item/i }));
    await user.click(screen.getByRole('button', { name: /add item/i }));

    expect(screen.getAllByRole('spinbutton', { name: 'ids' })).toHaveLength(2);
  });
});
