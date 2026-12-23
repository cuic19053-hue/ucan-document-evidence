import { cva, type VariantProps } from 'class-variance-authority'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { Slot } from '@radix-ui/react-slot'
import { forwardRef } from 'react'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/*
 * Type scale is deliberately narrow: 12px for meta, 13px for body, 15px for
 * section heads. Anything larger is a number, not a label.
 */
const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 rounded-[var(--radius-control)] font-medium whitespace-nowrap transition-colors duration-[250ms] ease-out disabled:pointer-events-none disabled:opacity-45 select-none',
  {
    variants: {
      variant: {
        primary: 'bg-slate-12 text-slate-1 hover:bg-slate-11',
        secondary: 'bg-white text-slate-12 border-[0.5px] border-slate-6 hover:border-slate-8 hover:bg-slate-1',
        ghost: 'text-slate-11 hover:bg-slate-3 hover:text-slate-12',
        danger: 'bg-red-10 text-white hover:bg-red-11',
        quiet: 'text-slate-9 hover:text-slate-12',
      },
      size: {
        sm: 'h-7 px-2.5 text-[12px]',
        md: 'h-8 px-3 text-[13px]',
        lg: 'h-9 px-4 text-[13px]',
      },
    },
    defaultVariants: {
      variant: 'secondary',
      size: 'md',
    },
  },
)

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Component = asChild ? Slot : 'button'
    return <Component ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  },
)
Button.displayName = 'Button'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-[3px] px-1.5 py-px text-[12px] font-medium whitespace-nowrap',
  {
    variants: {
      tone: {
        neutral: 'bg-slate-3 text-slate-11',
        red: 'bg-red-3 text-red-11',
        amber: 'bg-amber-3 text-amber-12',
        jade: 'bg-jade-3 text-jade-12',
        blue: 'bg-blue-3 text-blue-12',
        outline: 'border-[0.5px] border-slate-6 text-slate-10',
      },
    },
    defaultVariants: {
      tone: 'neutral',
    },
  },
)

export type BadgeProps = React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />
}

export function SectionLabel({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn('label-caps', className)} {...props} />
}

/**
 * A panel is a surface with a hairline edge. It never carries a shadow,
 * because the workbench stacks panels flush and shadows would blur the grid.
 */
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-[var(--radius-panel)] border-[0.5px] border-slate-4 bg-white', className)} {...props} />
}

export function SeparatorLine({ className }: { className?: string }) {
  return <div className={cn('h-px w-full bg-slate-4', className)} />
}

export function Meter({
  value,
  tone = 'neutral',
  className,
  height = 2,
}: {
  value: number
  tone?: 'neutral' | 'red' | 'amber' | 'jade' | 'blue'
  className?: string
  height?: number
}) {
  const fill = {
    neutral: 'bg-slate-8',
    red: 'bg-red-9',
    amber: 'bg-amber-9',
    jade: 'bg-jade-9',
    blue: 'bg-blue-9',
  }[tone]
  return (
    <div className={cn('w-full overflow-hidden rounded-full bg-slate-4', className)} style={{ height }}>
      <div
        className={cn('h-full rounded-full transition-[width] duration-[250ms] ease-out', fill)}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  )
}

/**
 * Mono is reserved for values that are literally code-like: identifiers,
 * scores, page numbers, timestamps. Never for running prose, because the
 * CJK fallback of a mono face looks mismatched next to Inter.
 */
export function Mono({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn('font-mono tnum', className)} {...props} />
}

/**
 * A key/value row used in dense metadata tables. The label column keeps a
 * fixed width so values align optically down the column.
 */
export function MetaRow({
  label,
  children,
  mono = false,
}: {
  label: string
  children: React.ReactNode
  mono?: boolean
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b-[0.5px] border-slate-4 py-1.5 last:border-b-0">
      <dt className="shrink-0 text-[12px] text-slate-9">{label}</dt>
      <dd className={cn('min-w-0 truncate text-[12px] text-slate-12', mono && 'font-mono tnum')}>{children}</dd>
    </div>
  )
}
