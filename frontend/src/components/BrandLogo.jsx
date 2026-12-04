import { BRAND } from '../config/brand'

export default function BrandLogo({ size = 40, variant = 'badge', className = '', style = {} }) {
  const isLight = variant === 'light'
  const borderColor = isLight ? 'rgba(198, 156, 69, 0.55)' : 'rgba(198, 156, 69, 0.45)'

  return (
    <img
      src={BRAND.logoUrl}
      alt={`${BRAND.name} Logo`}
      width={size}
      height={size}
      className={className}
      style={{
        width: size,
        height: size,
        objectFit: 'contain',
        objectPosition: 'center',
        backgroundColor: '#2B0308',
        borderRadius: size >= 100 ? 18 : 10,
        border: `1.5px solid ${borderColor}`,
        flexShrink: 0,
        display: 'block',
        ...style,
      }}
    />
  )
}
