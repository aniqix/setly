import { useEffect, useRef, type ReactNode } from 'react'
import { useT } from '../hooks'

/** A native modal <dialog>: focus stays inside, the page behind is inert, Esc and a tap outside close it. */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const t = useT()
  const ref = useRef<HTMLDialogElement>(null)
  // A drag that starts in a field and ends outside must not close the sheet, so the press has to start outside too.
  const pressedOutside = useRef(false)
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onPointerDown={(e) => { pressedOutside.current = e.target === e.currentTarget }}
      onClick={(e) => pressedOutside.current && e.target === e.currentTarget && onClose()}
    >
      <div className="modal-body">
        <div className="row between" style={{ marginBottom: 14 }}>
          <h2>{title}</h2>
          <button className="btn small ghost" onClick={onClose}>{t('Close')}</button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
