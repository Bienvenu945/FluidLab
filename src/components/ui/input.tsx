import * as React from 'react';
import { cn } from '@/src/lib/utils';

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        data-slot="input"
        className={cn(
          'flex min-h-[40px] w-full rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--label)] transition-colors placeholder:text-[var(--label-2)]/70 focus-visible:border-[var(--tint)] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--ring)]/40 disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

export { Input };
