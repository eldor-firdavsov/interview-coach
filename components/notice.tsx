'use client'

import { Dialog } from '@base-ui/react/dialog'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/lib/i18n/client'

type Props = { notice: { title: string; text: string }; onClose: () => void; /** What the visitor can do about it. */ children?: ReactNode }

/** Something the visitor has to know before going on. It lands on the screen like a page of the interviewer's notes. */
export function Notice({ notice, onClose, children }: Props) {
  const { t } = useI18n()
  return (
    <Dialog.Root open onOpenChange={open => { if (!open) onClose() }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-room/75 transition-opacity duration-300 data-starting-style:opacity-0" />
        <Dialog.Popup className="notice sheet fixed top-1/2 left-1/2 z-50 w-[min(29rem,calc(100vw-2.5rem))] -translate-1/2 -rotate-1 p-7 shadow-[0_30px_60px_-20px_rgb(6_20_19/.7)] transition duration-300 ease-out data-starting-style:-translate-y-[70%] data-starting-style:rotate-6 data-starting-style:opacity-0 sm:p-9">
          <Dialog.Title className="text-2xl leading-tight text-balance sm:text-3xl">{notice.title}</Dialog.Title>
          <Dialog.Description className="mt-3 text-lg leading-relaxed">{notice.text}</Dialog.Description>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            {children}
            <Dialog.Close render={children
              ? <button type="button" className="min-h-11 font-semibold underline underline-offset-4" />
              : <Button className="h-12 px-6 text-base" />}>
              {children ? t.notice.close : t.notice.ok}
            </Dialog.Close>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
