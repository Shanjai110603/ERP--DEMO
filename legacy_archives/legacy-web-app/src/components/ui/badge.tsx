import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-md border px-2 py-0.5 text-[10.5px] font-semibold transition-colors focus:outline-hidden',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-[#107C41] text-white',
        secondary: 'border-black/[0.06] bg-black/[0.04] text-slate-800',
        destructive: 'border-rose-200 bg-rose-50 text-rose-700',
        outline: 'border-black/[0.09] text-slate-700 bg-white shadow-2xs',
        success: 'border-emerald-200 bg-emerald-50 text-emerald-800 font-semibold',
        info: 'border-blue-200 bg-blue-50 text-blue-800 font-semibold',
        warning: 'border-amber-200 bg-amber-50 text-amber-800 font-semibold',
        danger: 'border-rose-200 bg-rose-50 text-rose-800 font-semibold',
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

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };

