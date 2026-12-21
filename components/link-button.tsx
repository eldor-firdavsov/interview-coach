import Link from 'next/link'
import type { ComponentProps } from 'react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type Props = ComponentProps<typeof Link> & { variant?: 'default' | 'outline' }

export function LinkButton({ variant = 'default', className, ...props }: Props) {
  return <Link {...props} className={cn(buttonVariants({ variant }), 'h-auto min-h-11 shrink px-5 py-2 text-center text-base whitespace-normal', className)} />
}
