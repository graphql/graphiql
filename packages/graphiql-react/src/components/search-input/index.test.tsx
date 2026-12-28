import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { SearchInput } from './index';

describe('SearchInput', () => {
  it('forwards the input ref and attributes and focuses it from the hint', () => {
    const ref = createRef<HTMLInputElement>();
    const handleChange = vi.fn();

    render(
      <SearchInput
        ref={ref}
        role="combobox"
        aria-label="Search schema"
        aria-expanded={false}
        hint={<span>Ctrl K</span>}
        onChange={handleChange}
      />,
    );

    const input = screen.getByRole('combobox', { name: 'Search schema' });
    expect(ref.current).toBe(input);
    expect(input).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(screen.getByText('Ctrl K'));
    expect(input).toHaveFocus();
    fireEvent.change(input, { target: { value: 'Example' } });
    expect(handleChange).toHaveBeenCalledOnce();
  });
});
