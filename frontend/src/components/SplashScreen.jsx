import { useEffect, useState } from 'react'
import { Flame } from 'lucide-react'

export default function SplashScreen({ onComplete }) {
  const [fading, setFading] = useState(false)

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), 900)
    const doneTimer = window.setTimeout(() => onComplete(), 1350)
    return () => {
      window.clearTimeout(fadeTimer)
      window.clearTimeout(doneTimer)
    }
  }, [onComplete])

  return (
    <div className={`splash-overlay ${fading ? 'fade-out' : ''}`} role="status" aria-label="Loading Saffron & Hearth Cloud Kitchen">
      <div className="splash-emblem">
        <Flame size={38} strokeWidth={1.8} />
      </div>
      <h1 className="splash-title">SAFFRON &amp; HEARTH</h1>
      <p className="splash-tagline">Freshly prepared. Delivered with care.</p>
      <div className="splash-loader">
        <div className="splash-loader-bar" />
      </div>
    </div>
  )
}
