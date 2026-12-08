'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
  id?: string;
  'aria-label'?: string;
}

const Switch = React.forwardRef<HTMLButtonElement, SwitchProps>(
  ({ checked, onCheckedChange, disabled, className, id, ...props }, ref) => (
    <button
      ref={ref}
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ballpoint focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'border-green-800 bg-green-700' : 'border-ink/70 bg-ink/65',
        className
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn('inline-block h-4 w-4 transform rounded-full bg-paper-white shadow-sm transition-transform', checked ? 'translate-x-6' : 'translate-x-0')}
      />
    </button>
  )
);
Switch.displayName = 'Switch';

export { Switch };
