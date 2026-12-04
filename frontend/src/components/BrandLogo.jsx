export default function BrandLogo({ size = 40, variant = 'badge' }) {
  const isLight = variant === 'light'
  const bg = isLight ? '#FFF8ED' : '#641E16'
  const ring = '#C69C45'
  const vessel = isLight ? '#641E16' : '#FFF8ED'
  const accent = isLight ? '#B85C38' : '#C69C45'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Shoba's Home Food Emblem"
      style={{ flexShrink: 0, display: 'block' }}
    >
      <rect x="2" y="2" width="60" height="60" rx="14" fill={bg} stroke={ring} strokeWidth="2.5" />
      <circle cx="32" cy="32" r="24" stroke={ring} strokeOpacity="0.35" strokeWidth="1.2" />
      {/* Gentle aroma wisps */}
      <path d="M25 22C23.5 19.5 25.5 17.5 25 15" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M32 20.5C30.5 17.8 32.5 15.5 32 13" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M39 22C37.5 19.5 39.5 17.5 39 15" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
      {/* Traditional clay handi pot */}
      <path d="M19 28H45" stroke={ring} strokeWidth="2.5" strokeLinecap="round" />
      <path
        d="M21 29.5C18.5 35 19.5 44 26 47.5H38C44.5 44 45.5 35 43 29.5H21Z"
        fill={vessel}
      />
      <path d="M24 36.5H40" stroke={accent} strokeWidth="2" strokeLinecap="round" />
      <path d="M26 48.5H38" stroke={ring} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}
