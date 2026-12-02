import { cn } from '@/lib/utils'

interface BrandLogoProps {
  className?: string
  showWordmark?: boolean
  showSlogan?: boolean
  size?: 'sm' | 'md' | 'lg'
}

const sizeMap = {
  sm: { icon: 20, text: 'text-sm', slogan: 'text-[9px]' },
  md: { icon: 24, text: 'text-base', slogan: 'text-[10px]' },
  lg: { icon: 30, text: 'text-lg', slogan: 'text-[11px]' },
}

export function BrandLogo({
  className,
  showWordmark = true,
  showSlogan = true,
  size = 'md',
}: BrandLogoProps) {
  const { icon, text, slogan } = sizeMap[size]

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width={icon}
        height={icon}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 text-foreground"
      >
        <rect
          x="2"
          y="2"
          width="20"
          height="20"
          rx="5"
          stroke="currentColor"
          strokeWidth="1.75"
        />
        <path
          d="M7.5 8.5H16.5M7.5 12H13.5M7.5 15.5H11"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <circle cx="15.75" cy="15.25" r="1.5" fill="currentColor" />
      </svg>
      {showWordmark && (
        <span className="flex flex-col">
          <span className={cn('font-semibold leading-none tracking-tight text-foreground', text)}>
            swainOffice
          </span>
          {showSlogan && (
            <span
              className={cn(
                'mt-0.5 font-mono leading-none tracking-wide text-muted-foreground',
                slogan,
              )}
            >
              free web-based office
            </span>
          )}
        </span>
      )}
    </span>
  )
}
