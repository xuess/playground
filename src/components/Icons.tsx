type IconProps = {
  size?: number
  className?: string
}

export function StarIcon({ size = 24, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M12 2.7c.5 0 .9.3 1.1.7l2.4 4.9 5.4.8c1 .1 1.4 1.4.7 2.1l-3.9 3.8.9 5.4c.2 1-.9 1.8-1.8 1.3L12 19.2l-4.8 2.5c-.9.5-2-.3-1.8-1.3l.9-5.4-3.9-3.8c-.7-.7-.3-2 .7-2.1l5.4-.8 2.4-4.9c.2-.4.6-.7 1.1-.7Z"
        fill="currentColor"
      />
      <circle cx="9.3" cy="10.2" r=".9" fill="#7a541f" opacity=".6" />
      <circle cx="14.7" cy="10.2" r=".9" fill="#7a541f" opacity=".6" />
      <path d="M9.8 13.4c.6.9 1.3 1.3 2.2 1.3.9 0 1.6-.4 2.2-1.3" stroke="#7a541f" strokeWidth="1.1" strokeLinecap="round" opacity=".7" />
    </svg>
  )
}

export function SoundIcon({ muted, size = 24, className = '' }: IconProps & { muted: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M4.5 9.3h3.2l4.6-3.8c.5-.4 1.2 0 1.2.6v11.8c0 .6-.7 1-1.2.6l-4.6-3.8H4.5c-.6 0-1-.4-1-1v-3.4c0-.6.4-1 1-1Z" fill="currentColor" />
      {muted ? (
        <path d="m16.5 9.2 5 5.6m0-5.6-5 5.6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      ) : (
        <>
          <path d="M16 8.4c1.8 1.7 1.8 5.5 0 7.2" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M19 6c3.2 3.2 3.2 8.8 0 12" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        </>
      )}
    </svg>
  )
}

export function HomeIcon({ size = 24, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="m3.5 10.8 7.2-6.4c.7-.7 1.9-.7 2.6 0l7.2 6.4c.5.4.6 1.1.2 1.6-.4.5-1.1.6-1.6.2l-.6-.5v6.4c0 1.1-.9 2-2 2h-3v-5.2h-3.4v5.2h-3c-1.1 0-2-.9-2-2v-6.4l-.6.5c-.5.4-1.2.3-1.6-.2-.4-.5-.3-1.2.2-1.6Z" fill="currentColor" />
    </svg>
  )
}

export function BackIcon({ size = 24, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="m10.4 5.1-6.2 6.2c-.6.6-.6 1.5 0 2.1l6.2 6.2c.6.6 1.6.2 1.6-.7v-3.3c4.8.1 7.9 2.1 9.4 5.5.5 1.1 2.1.6 1.9-.6-.8-5.1-4.4-8.6-11.3-8.9V6c0-.9-1-1.3-1.6-.7Z" fill="currentColor" />
    </svg>
  )
}

export function PaletteIcon({ size = 24, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M12 2.8C6.3 2.8 2.2 6.9 2.2 12c0 4.9 3.7 8.9 8.1 9.2 1.7.1 2.8-1 2.8-2.4 0-1.1-.7-1.9-.7-2.7 0-1.3 1.1-2.2 2.8-2.2h2.2c2.5 0 4.4-2 4.4-4.4 0-3.7-4.3-6.7-9.8-6.7Z" fill="currentColor" />
      <circle cx="7.7" cy="10.2" r="1.6" fill="#ff8fb7" />
      <circle cx="10.3" cy="6.9" r="1.6" fill="#ffd166" />
      <circle cx="15.2" cy="6.6" r="1.6" fill="#8fe1cf" />
      <circle cx="18" cy="10.7" r="1.6" fill="#a897ff" />
    </svg>
  )
}

export function SparkleIcon({ size = 24, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M12 2.2c.4 4.5 2.2 6.3 6.7 6.7-4.5.4-6.3 2.2-6.7 6.7-.4-4.5-2.2-6.3-6.7-6.7 4.5-.4 6.3-2.2 6.7-6.7Z" fill="currentColor" />
      <path d="M19 14c.2 2.4 1.2 3.4 3.6 3.6-2.4.2-3.4 1.2-3.6 3.6-.2-2.4-1.2-3.4-3.6-3.6 2.4-.2 3.4-1.2 3.6-3.6Z" fill="currentColor" opacity=".65" />
      <path d="M5.1 15.3c.1 1.6.8 2.3 2.4 2.4-1.6.1-2.3.8-2.4 2.4-.1-1.6-.8-2.3-2.4-2.4 1.6-.1 2.3-.8 2.4-2.4Z" fill="currentColor" opacity=".5" />
    </svg>
  )
}
