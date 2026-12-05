'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-[3px] border-2 px-2.5 py-0.5 font-display text-xs uppercase tracking-widest transition-colors -rotate-2',
  {
    variants: {
      variant: {
        default: 'border-ink text-ink bg-transparent',
        secondary: 'border-ballpoint text-ballpoint bg-transparent',
        destructive: 'border-stamp text-stamp bg-transparent',
        outline: 'border-ink/40 text-ink/70',
        glass: 'border-stamp text-stamp bg-stamp-light',
        subtle: 'border-ink/20 text-ink/60 rotate-0',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ className, variant, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
);
Badge.displayName = 'Badge';

export { Badge, badgeVariants };
