'use client';

import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center rounded-[2px] font-display uppercase tracking-wider text-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stamp focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:opacity-40 disabled:pointer-events-none',
  {
    variants: {
      variant: {
        default: 'bg-ink text-paper-white hover:bg-ink/85 border border-ink',
        destructive: 'bg-stamp text-paper-white hover:bg-stamp/85 border border-stamp',
        outline: 'border-2 border-ink text-ink hover:bg-ink hover:text-paper-white',
        secondary: 'bg-paper-white text-ink border border-ink/30 hover:border-ink',
        ghost: 'text-ink hover:bg-ink/5',
        link: 'text-ballpoint underline-offset-4 hover:underline normal-case font-body tracking-normal',
        glass: 'border-2 border-stamp text-stamp hover:bg-stamp hover:text-paper-white -rotate-1',
        subtle: 'bg-paper-light text-ink hover:bg-paper-white border border-ink/20',
      },
      size: {
        default: 'h-10 py-2 px-5',
        sm: 'h-9 px-3.5 text-xs',
        lg: 'h-12 px-8 text-base',
        icon: 'h-10 w-10',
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
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
