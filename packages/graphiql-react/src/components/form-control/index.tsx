import { type ComponentPropsWithoutRef, forwardRef } from 'react';
import { clsx } from 'clsx';

interface FormControlStyleProps {
  /** Use tighter padding for controls embedded in a row. */
  compact?: boolean;
  /** Use GraphiQL's code typography for the field value. */
  monospace?: boolean;
}

export type InputProps = ComponentPropsWithoutRef<'input'> &
  FormControlStyleProps;
export type SelectProps = ComponentPropsWithoutRef<'select'> &
  FormControlStyleProps;
export type TextareaProps = ComponentPropsWithoutRef<'textarea'> &
  FormControlStyleProps;

function formControlClassName(
  compact?: boolean,
  monospace?: boolean,
  className?: string,
) {
  return clsx(
    'graphiql-form-control',
    compact && 'graphiql-form-control-compact',
    monospace && 'graphiql-form-control-monospace',
    className,
  );
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ compact, monospace, className, ...props }, ref) => (
    <input
      {...props}
      ref={ref}
      className={formControlClassName(compact, monospace, className)}
    />
  ),
);
Input.displayName = 'Input';

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ compact, monospace, className, ...props }, ref) => (
    <select
      {...props}
      ref={ref}
      className={formControlClassName(compact, monospace, className)}
    />
  ),
);
Select.displayName = 'Select';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ compact, monospace, className, ...props }, ref) => (
    <textarea
      {...props}
      ref={ref}
      className={formControlClassName(compact, monospace, className)}
    />
  ),
);
Textarea.displayName = 'Textarea';
