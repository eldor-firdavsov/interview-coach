import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cn } from '@/lib/utils'

/** One prominent action on a sheet, a quieter one beside it, and plain text for the rest. The looks are in globals.css. */
export type ButtonVariant = 'prominent' | 'quiet' | 'plain'

export function Button({ variant = 'prominent', className, ...props }: ButtonPrimitive.Props & { variant?: ButtonVariant }) {
  return <ButtonPrimitive data-slot="button" className={cn(variant, className as string)} {...props} />
}
