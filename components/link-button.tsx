import Link from 'next/link'
import type { ComponentProps } from 'react'
import type { ButtonVariant } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function LinkButton({ variant = 'prominent', className, ...props }: ComponentProps<typeof Link> & { variant?: ButtonVariant }) {
  return <Link {...props} className={cn(variant, className)} />
}
