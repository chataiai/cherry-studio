import { isEmoji } from './naming'

/** `Tab.icon` descriptor prefix marking an emoji glyph (vs mini-app id / image url). */
export const TAB_ICON_EMOJI_PREFIX = 'emoji:'

/** Build a `Tab.icon` value for an assistant/agent avatar, or undefined when blank.
 *  Emoji values get the `emoji:` prefix; image URLs / paths pass through as-is. */
export function emojiTabIcon(avatar: string | null | undefined): string | undefined {
  const val = avatar?.trim()
  if (!val) return undefined
  // Image URLs / paths (brand default avatar) pass through — let TabIcon render them as <img>.
  if (!isEmoji(val)) return val
  return `${TAB_ICON_EMOJI_PREFIX}${val}`
}
