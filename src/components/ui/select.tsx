'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  variant?: 'default' | 'glass' | 'bordered';
}

const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, variant = 'default', ...props }, ref) => (
    <select
      className={cn(
        'flex h-10 w-full items-center justify-between rounded-[2px] border border-ink/25 bg-paper-white px-3 py-2 text-sm text-ink font-body focus:outline-none focus:ring-2 focus:ring-stamp focus:ring-offset-2 focus:ring-offset-paper disabled:pointer-events-none disabled:opacity-50',
        variant === 'glass' && 'bg-white/5 border-white/20 text-white focus:ring-white/50',
        variant === 'bordered' && 'border-2',
        className
      )}
      ref={ref}
      {...props}
    />
  )
);
Select.displayName = 'Select';

export type SelectItemProps = React.OptionHTMLAttributes<HTMLOptionElement>;

const SelectItem = React.forwardRef<HTMLOptionElement, SelectItemProps>(
  ({ className, ...props }, ref) => (
    <option
      className={cn('text-sm', className)}
      ref={ref}
      {...props}
    />
  )
);
SelectItem.displayName = 'SelectItem';

export { Select, SelectItem };
