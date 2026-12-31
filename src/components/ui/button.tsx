import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center whitespace-nowrap rounded-lg text-xs font-semibold ring-offset-background transition-all focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer',
  {
    variants: {
      variant: {
        default: 'bg-[#107C41] text-white hover:bg-[#0F703B] shadow-2xs',
        destructive: 'bg-rose-600 text-white hover:bg-rose-700 shadow-2xs',
        outline: 'border border-black/[0.09] bg-white hover:bg-black/[0.03] text-slate-800 shadow-2xs',
        secondary: 'bg-black/[0.04] text-slate-800 hover:bg-black/[0.07]',
        ghost: 'hover:bg-black/[0.04] text-slate-700 hover:text-slate-900',
        link: 'text-[#107C41] underline-offset-4 hover:underline',
        emerald: 'bg-[#107C41] text-white hover:bg-[#0F703B] shadow-2xs',
        cobalt: 'bg-blue-600 text-white hover:bg-blue-700 shadow-2xs',
      },
      size: {
        default: 'h-8 px-3.5 py-1.5',
        sm: 'h-7 rounded-md px-2.5 text-xs',
        lg: 'h-9.5 rounded-lg px-6 text-sm',
        icon: 'h-8 w-8',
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
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };

