import type { ComponentProps } from 'react'
import type { VariantProps } from 'class-variance-authority'
import { cva } from 'class-variance-authority'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export const arcadeButtonVariants = cva(
  [
    'group/arcade-button inline-flex items-center justify-center gap-2 rounded-[12px] border-2 border-ink px-5 no-underline',
    'font-sans text-[15px] font-semibold tracking-[-0.01em]',
    'shadow-hard-sm transition-[translate,box-shadow,background-color,color] duration-150 ease-out',
    'focus-visible:border-ink focus-visible:ring-3 focus-visible:ring-cobalt/70',
    'active:translate-x-[2px]! active:translate-y-[2px]! active:shadow-[2px_2px_0_0_var(--ink)]!',
    'disabled:pointer-events-none disabled:opacity-45 disabled:shadow-none',
    '[&_svg]:size-4',
  ].join(' '),
  {
    variants: {
      variant: {
        primary: 'bg-cobalt text-paper hover:bg-cobalt/90 hover:text-paper',
        secondary: 'bg-butter text-ink hover:bg-butter/90 hover:text-ink',
        outline: 'bg-paper text-ink hover:bg-muted hover:text-ink',
        destructive: 'bg-coral text-paper hover:bg-coral/90 hover:text-paper',
        ink: 'bg-ink text-paper shadow-[4px_4px_0_0_var(--coral)] hover:bg-ink/90 hover:text-paper active:shadow-[2px_2px_0_0_var(--coral)]!',
      },
      size: {
        default: 'h-12 px-5',
        sm: 'h-11 rounded-[10px] px-4 text-sm',
        lg: 'h-14 px-7 text-base',
        icon: 'size-12 px-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'default',
    },
  },
)

export type ArcadeButtonVariant = NonNullable<
  VariantProps<typeof arcadeButtonVariants>['variant']
>
export type ArcadeButtonSize = NonNullable<
  VariantProps<typeof arcadeButtonVariants>['size']
>

export type ArcadeButtonProps = Omit<
  ComponentProps<typeof Button>,
  'variant' | 'size'
> & {
  variant?: ArcadeButtonVariant
  size?: ArcadeButtonSize
}

export function ArcadeButton({
  className,
  variant,
  size,
  type,
  ...props
}: ArcadeButtonProps) {
  return (
    <Button
      type={type ?? 'button'}
      variant="ghost"
      size="default"
      data-slot="arcade-button"
      className={cn(arcadeButtonVariants({ variant, size }), className)}
      {...props}
    />
  )
}
