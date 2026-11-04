import { Avatar, AvatarImage, EmojiIcon } from '@cherrystudio/ui'
import { getAgentAvatarFromConfiguration, resolveAvatarForRender } from '@renderer/utils/agent'
import { isEmoji } from '@renderer/utils/naming'
import { cn } from '@renderer/utils/style'
import type { AgentConfiguration } from '@shared/data/api/schemas/agents'

export type AgentLabelProps = {
  agent: { name?: string; configuration?: AgentConfiguration | null } | undefined | null
  avatarSize?: number
  classNames?: {
    container?: string
    avatar?: string
    name?: string
  }
  hideIcon?: boolean
}

export const AgentLabel = ({ agent, avatarSize = 24, classNames, hideIcon }: AgentLabelProps) => {
  const emoji = resolveAvatarForRender(getAgentAvatarFromConfiguration(agent?.configuration))

  return (
    <div className={cn('flex w-full items-center gap-2 truncate', classNames?.container)}>
      {!hideIcon &&
        (isEmoji(emoji) ? (
          <EmojiIcon emoji={emoji} className={classNames?.avatar} size={avatarSize} />
        ) : (
          <Avatar className={classNames?.avatar} style={{ width: avatarSize, height: avatarSize }}>
            <AvatarImage src={emoji} className="size-full object-cover" />
          </Avatar>
        ))}
      <span className={cn('truncate', 'text-foreground', classNames?.name)}>{agent?.name ?? ''}</span>
    </div>
  )
}
