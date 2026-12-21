import Link from 'next/link'
import type { ComponentProps } from 'react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type Props = ComponentProps<typeof Link> & { variant?: 'default' | 'outline' }

export function LinkButton({ variant = 'default', className, ...props }: Props) {
  return <Link {...props} className={cn(buttonVariants({ variant }), 'h-11 px-5 text-base', className)} />
}
