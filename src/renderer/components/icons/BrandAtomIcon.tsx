import { cn } from '@cherrystudio/ui/lib/utils'
import atomDark from '@renderer/assets/images/brand-atom-dark.png'
import atomLight from '@renderer/assets/images/brand-atom-light.png'

interface BrandAtomIconProps {
  /** Rendered square size in px. Omit to fill the parent (avatar containers). */
  size?: number
  className?: string
  /** Accessible name. Pass `''` (default) when the mark is decorative. */
  alt?: string
}

/**
 * Transparent-background SkinBuddy atom mark. Picks the light glyph on dark
 * surfaces and the dark glyph on light surfaces, so it never sits on top of the
 * old dark square tile.
 */
const BrandAtomIcon = ({ size, className, alt = '' }: BrandAtomIconProps) => {
  const sizing = size === undefined ? undefined : { width: size, height: size }

  return (
    <>
      <img
        src={atomDark}
        alt={alt}
        draggable={false}
        style={sizing}
        className={cn('object-contain dark:hidden', size === undefined && 'size-full', className)}
      />
      <img
        src={atomLight}
        alt=""
        aria-hidden="true"
        draggable={false}
        style={sizing}
        className={cn('hidden object-contain dark:block', size === undefined && 'size-full', className)}
      />
    </>
  )
}

export default BrandAtomIcon
