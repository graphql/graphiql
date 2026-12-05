import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { expect, it } from 'vitest';
import { Input, Select, Textarea } from './';

it('forwards refs and native props to the form elements', () => {
  const input = createRef<HTMLInputElement>();
  const select = createRef<HTMLSelectElement>();
  const textarea = createRef<HTMLTextAreaElement>();

  render(
    <>
      <Input ref={input} aria-label="Name" defaultValue="Saved query" />
      <Select ref={select} aria-label="Collection" defaultValue="work">
        <option value="work">Work</option>
      </Select>
      <Textarea ref={textarea} aria-label="JSON" rows={6} readOnly />
    </>,
  );

  expect(input.current).toBe(screen.getByRole('textbox', { name: 'Name' }));
  expect(input.current).toHaveValue('Saved query');
  expect(select.current).toBe(
    screen.getByRole('combobox', { name: 'Collection' }),
  );
  expect(select.current).toHaveValue('work');
  expect(textarea.current).toBe(screen.getByRole('textbox', { name: 'JSON' }));
  expect(textarea.current).toHaveAttribute('rows', '6');
  expect(textarea.current).toHaveAttribute('readonly');
});

it('combines the style props and consumer classes on the native element', () => {
  render(<Input compact monospace className="custom-input" />);

  const input = screen.getByRole('textbox');
  expect(input).toHaveClass(
    'graphiql-form-control',
    'graphiql-form-control-compact',
    'graphiql-form-control-monospace',
    'custom-input',
  );
  expect(input).not.toHaveAttribute('compact');
  expect(input).not.toHaveAttribute('monospace');
});
