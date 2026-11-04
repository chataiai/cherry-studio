import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from 'react'

import { Avatar, AvatarFallback, AvatarImage, EmojiIcon } from '@cherrystudio/ui'
import { cn } from '@cherrystudio/ui/lib/utils'
import BrandAtomIcon from '@renderer/components/icons/BrandAtomIcon'
import { isBrandAvatar, resolveAvatarForRender } from '@renderer/utils/agent'
import { isEmoji } from '@renderer/utils/naming'

export const MESSAGE_AVATAR_SIZE = 30
export const MESSAGE_AVATAR_CONTAINER_CLASS =
  'message-avatar flex size-[30px] shrink-0 items-center justify-center overflow-hidden rounded-full p-0'
export const MESSAGE_AVATAR_INNER_CLASS = 'size-full rounded-full p-0'
export const MESSAGE_AVATAR_IMAGE_CLASS = 'size-full object-cover p-0'
export const MESSAGE_AVATAR_FALLBACK_CLASS = 'size-full rounded-full p-0'
export const MESSAGE_MODEL_AVATAR_ICON_CLASS = 'size-full'

export const MessageAvatarFrame = ({ className, ...props }: ComponentPropsWithoutRef<'div'>) => (
  <div className={cn(MESSAGE_AVATAR_CONTAINER_CLASS, className)} {...props} />
)

interface MessageAvatarProps extends ComponentPropsWithoutRef<'div'> {
  avatar?: string
  fallback?: ReactNode
  fallbackAvatarStyle?: CSSProperties
}

const MessageAvatar = ({
  avatar = '',
  fallback,
  fallbackAvatarStyle,
  className,
  onClick,
  ...props
}: MessageAvatarProps) => {
  const clickable = !!onClick
  const resolvedAvatar = resolveAvatarForRender(avatar)

  return (
    <MessageAvatarFrame className={cn(clickable && 'cursor-pointer', className)} onClick={onClick} {...props}>
      {isEmoji(resolvedAvatar) ? (
        <EmojiIcon emoji={resolvedAvatar} size={MESSAGE_AVATAR_SIZE} />
      ) : isBrandAvatar(resolvedAvatar) ? (
        <BrandAtomIcon />
      ) : (
        <Avatar className={MESSAGE_AVATAR_INNER_CLASS} style={!avatar ? fallbackAvatarStyle : undefined}>
          {resolvedAvatar && <AvatarImage className={MESSAGE_AVATAR_IMAGE_CLASS} src={resolvedAvatar} />}
          {fallback !== undefined && (
            <AvatarFallback className={MESSAGE_AVATAR_FALLBACK_CLASS}>{fallback}</AvatarFallback>
          )}
        </Avatar>
      )}
    </MessageAvatarFrame>
  )
}

export default MessageAvatar
