import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/src/lib/utils';

const buttonVariants = cva(
  'press inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-[color,background-color,border-color,box-shadow,transform] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*="size-"])]:size-4 shrink-0 [&_svg]:shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
  {
    variants: {
      variant: {
        default:
          'bg-[var(--brand-primary)] text-white shadow-xs hover:bg-[var(--brand-primary-hover)]',
        cyan:
          'bg-[var(--tint)] text-white dark:text-slate-950 shadow-xs hover:opacity-90',
        destructive:
          'bg-[var(--destructive)] text-[var(--destructive-foreground)] shadow-xs hover:bg-rose-700',
        outline:
          'border border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] shadow-2xs hover:border-[var(--tint)] hover:text-[var(--tint)]',
        secondary:
          'border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] hover:border-[var(--tint)]/60',
        ghost:
          'text-[var(--label-2)] hover:bg-[var(--surface-2)] hover:text-[var(--label)]',
        link: 'text-[var(--tint)] underline-offset-4 hover:underline',
      },
      size: {
        default: 'min-h-[42px] px-4 py-2',
        sm: 'min-h-[36px] rounded-lg px-3 text-xs',
        lg: 'min-h-[46px] rounded-xl px-5 text-sm',
        icon: 'min-h-[40px] min-w-[40px] p-2',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        data-slot="button"
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
