import { useEffect, useState } from 'react'
import { BRAND } from '../config/brand'
import BrandLogo from './BrandLogo'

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
    <div
      className={`splash-overlay ${fading ? 'fade-out' : ''}`}
      role="status"
      aria-label={`Loading ${BRAND.name}`}
    >
      <div className="splash-emblem">
        <BrandLogo size={82} />
      </div>
      <h1 className="splash-title">{BRAND.name}</h1>
      <p className="splash-tagline">{BRAND.tagline}</p>
      <div className="splash-loader">
        <div className="splash-loader-bar" />
      </div>
    </div>
  )
}
