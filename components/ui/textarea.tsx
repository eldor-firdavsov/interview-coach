import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      className={cn('block w-full resize-y rounded-[18px] bg-card p-4 leading-normal placeholder:text-muted-foreground disabled:opacity-60', className)}
      {...props}
    />
  )
}
