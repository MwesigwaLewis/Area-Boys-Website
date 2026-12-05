'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface CheckboxProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  variant?: 'default' | 'glass';
}

const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, variant = 'default', ...props }, ref) => (
    <input
      type="checkbox"
      className={cn(
        'h-4 w-4 rounded-sm border border-primary text-primary ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        variant === 'glass' && 'border-white/30 bg-white/5',
        className
      )}
      ref={ref}
      {...props}
    />
  )
);
Checkbox.displayName = 'Checkbox';

export { Checkbox };
