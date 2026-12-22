import { describe, it, expect } from 'vitest';
import { FC } from 'react';
import { fireEvent, render } from '@testing-library/react';
import { GraphQLList, GraphQLObjectType, GraphQLString } from 'graphql';
import { docExplorerStore, useDocExplorer } from '../../context';
import { FieldsList } from '../fields-list';

const Droid = new GraphQLObjectType({
  name: 'Droid',
  fields: { id: { type: GraphQLString } },
});

const Query = new GraphQLObjectType({
  name: 'Query',
  fields: {
    droid: { type: Droid, description: 'Looks a droid up.' },
    names: { type: new GraphQLList(GraphQLString) },
  },
});

const NavStack: FC = () => {
  const stack = useDocExplorer();
  return (
    <span data-testid="nav-stack">
      {stack.map(item => item.name).join(',')}
    </span>
  );
};

function renderFieldsList() {
  docExplorerStore.setState({
    explorerNavStack: [{ name: 'Query', def: Query }],
  });
  return render(
    <>
      <FieldsList type={Query} />
      <NavStack />
    </>,
  );
}

describe('FieldsList', () => {
  it('does not nest a link inside a button', () => {
    const { container } = renderFieldsList();
    expect(container.querySelectorAll('button a')).toHaveLength(0);
    expect(container.querySelectorAll('a')).toHaveLength(2);
  });

  it('keeps the type links outside the button of the field name', () => {
    const { container } = renderFieldsList();
    const rows = container.querySelectorAll('.graphiql-doc-explorer-field-row');
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      const button = row.querySelector('button')!;
      expect(button).toHaveClass('graphiql-doc-explorer-field-row-name');
      expect(button.querySelector('a')).toBeNull();
      expect(row.querySelector('a')).not.toBeNull();
    }
  });

  it('opens the field when its name is clicked', () => {
    const { getByText, getByTestId } = renderFieldsList();
    fireEvent.click(getByText('droid', { selector: 'button' }));
    expect(getByTestId('nav-stack')).toHaveTextContent('Query,droid');
  });

  it('opens the type, not the field, when a type link is clicked', () => {
    const { getByText, getByTestId } = renderFieldsList();
    fireEvent.click(getByText('Droid', { selector: 'a' }));
    expect(getByTestId('nav-stack')).toHaveTextContent('Query,Droid');
  });

  it('marks the active field on its button', () => {
    const { container } = render(
      <FieldsList type={Query} activeFieldName="droid" />,
    );
    const active = container.querySelector(
      '.graphiql-doc-explorer-field-row--active',
    )!;
    expect(active.querySelector('button')).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(
      container.querySelectorAll('button[aria-current="true"]'),
    ).toHaveLength(1);
  });
});
