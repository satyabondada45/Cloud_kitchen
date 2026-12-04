import { useEffect, useRef, useState } from 'react'
import { BRAND } from '../config/brand'
import BrandLogo from './BrandLogo'

export default function SplashScreen({ onComplete, durationMs = 1100, fadeMs = 400 }) {
  const [fading, setFading] = useState(false)
  const onCompleteRef = useRef(onComplete)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), durationMs)
    const doneTimer = window.setTimeout(() => {
      onCompleteRef.current?.()
    }, durationMs + fadeMs)

    return () => {
      window.clearTimeout(fadeTimer)
      window.clearTimeout(doneTimer)
    }
  }, [durationMs, fadeMs])

  return (
    <div
      className={`splash-overlay ${fading ? 'fade-out' : ''}`}
      role="status"
      aria-label={`Loading ${BRAND.name}`}
    >
      <div className="splash-emblem">
        <BrandLogo size={168} className="splash-logo-img" />
      </div>
      <h1 className="splash-title">{BRAND.name}</h1>
      <p className="splash-tagline">{BRAND.tagline}</p>
      <div className="splash-loader" aria-hidden="true">
        <div className="splash-loader-bar" />
      </div>
    </div>
  )
}
