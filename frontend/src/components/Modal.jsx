import { useEffect } from 'react'
import { X } from 'lucide-react'

export default function Modal({ open, onClose, title, large = false, children }) {
  useEffect(() => {
    if (!open) return undefined
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className={`modal-panel ${large ? 'modal-panel-lg' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header no-print">
          <h3 style={{ margin: 0, fontSize: 22 }}>{title}</h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}
