'use client'

import { Dialog } from '@base-ui/react/dialog'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/lib/i18n/client'

type Props = { notice: { title: string; text: string }; onClose: () => void; /** What the visitor can do about it. */ children?: ReactNode }

/** Something the visitor has to know before going on. It opens in front of the page. */
export function Notice({ notice, onClose, children }: Props) {
  const { t } = useI18n()
  return (
    <Dialog.Root open onOpenChange={open => { if (!open) onClose() }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-[#061413]/55 transition-opacity duration-300 data-starting-style:opacity-0" />
        <Dialog.Popup className="panel fixed top-1/2 left-1/2 z-50 w-[min(27rem,calc(100vw-2rem))] -translate-1/2 rounded-[30px] p-7 transition duration-300 ease-[cubic-bezier(.32,.72,0,1)] data-starting-style:scale-90 data-starting-style:opacity-0">
          <Dialog.Title className="text-2xl leading-tight text-balance">{notice.title}</Dialog.Title>
          <Dialog.Description className="mt-2 text-lg leading-normal">{notice.text}</Dialog.Description>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
            {children}
            <Dialog.Close render={<Button variant={children ? 'plain' : 'prominent'} />}>{children ? t.notice.close : t.notice.ok}</Dialog.Close>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
