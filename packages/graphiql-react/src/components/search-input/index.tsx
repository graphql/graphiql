import { clsx } from 'clsx';
import {
  type ComponentPropsWithoutRef,
  type ReactNode,
  forwardRef,
} from 'react';
import { MagnifyingGlassIcon } from '../../icons';
import './index.css';

export interface SearchInputProps extends ComponentPropsWithoutRef<'input'> {
  /** A non-interactive hint displayed after the search field. */
  hint?: ReactNode;
  /** Use GraphiQL's monospace type scale. */
  monospace?: boolean;
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  ({ className, hint, monospace, ...props }, ref) => (
    <div
      className={clsx(
        'graphiql-search-input',
        monospace && 'graphiql-search-input-monospace',
      )}
      onClick={event => event.currentTarget.querySelector('input')?.focus()}
    >
      <MagnifyingGlassIcon aria-hidden="true" />
      <input
        {...props}
        ref={ref}
        className={clsx('graphiql-search-input-field', className)}
      />
      {hint}
    </div>
  ),
);
SearchInput.displayName = 'SearchInput';
