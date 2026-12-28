import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { ExampleSubInterface } from './fixtures';
import { TypeCard } from '../type-card';

describe('TypeCard', () => {
  it('lists the interfaces an interface implements', () => {
    const { container } = render(<TypeCard type={ExampleSubInterface} />);
    expect(
      container.querySelector('.graphiql-doc-explorer-type-card-implements'),
    ).toHaveTextContent('exampleInterface');
  });
});
