import type { Chat } from '@/Utils/general/types.js'

export type ChatGroup = {
  label: string
  items: Chat[]
}

export function groupChatsByDate(chats: Chat[]): ChatGroup[] {
  const today = new Date()
  const groups: ChatGroup[] = [
    { label: 'Today', items: [] },
    { label: 'Previous 7 days', items: [] },
    { label: 'Older', items: [] },
  ]

  for (const chat of chats) {
    const ageDays = Math.floor((today.getTime() - new Date(chat.updated_at).getTime()) / 86_400_000)
    const bucket = ageDays < 1 ? 0 : ageDays < 7 ? 1 : 2
    groups[bucket].items.push(chat)
  }

  return groups.filter((group) => group.items.length > 0)
}
