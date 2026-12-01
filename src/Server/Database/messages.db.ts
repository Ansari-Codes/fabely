import { appDb } from '#/Database/db.js'
import { detectAttachmentKind } from '@/Utils/files/attachments.js'
import type { Attachment, Message, MessagePart } from '@/Utils/general/types.js'

type RawMessageRow = {
  id: string
  chat_id: string
  role: 'user' | 'assistant'
  content: string
  parts: string | null
  created_at: string
}

type RawAttachmentRow = {
  id: string
  message_id: string | null
  name: string
  mime_type: string
  size: number
  content: string
}

export const messagesDb = {
  listByChat(chatId: string): Message[] {
    const rows = appDb.db
      .prepare(
        'SELECT id, chat_id, role, content, parts, created_at FROM messages WHERE chat_id = ? ORDER BY created_at, rowid',
      )
      .all(chatId) as RawMessageRow[]

    const attachmentRows = appDb.db
      .prepare(
        'SELECT id, message_id, name, mime_type, size, content FROM attachments WHERE chat_id = ? ORDER BY created_at, rowid',
      )
      .all(chatId) as RawAttachmentRow[]

    const byMessage = new Map<string, Attachment[]>()
    for (const att of attachmentRows) {
      if (!att.message_id) continue
      const list = byMessage.get(att.message_id) || []
      list.push({
        id: att.id,
        name: att.name,
        type: att.mime_type,
        size: att.size,
        kind: detectAttachmentKind({ name: att.name, type: att.mime_type }),
        content: att.content,
      })
      byMessage.set(att.message_id, list)
    }

    return rows.map((row) => {
      let parsedParts: MessagePart[] | undefined
      if (row.parts) {
        try {
          parsedParts = JSON.parse(row.parts) as MessagePart[]
        } catch {
          parsedParts = undefined
        }
      }
      const attachments = byMessage.get(row.id)
      return {
        id: row.id,
        chat_id: row.chat_id,
        role: row.role,
        content: row.content,
        ...(parsedParts ? { parts: parsedParts } : {}),
        ...(attachments?.length ? { attachments } : {}),
        created_at: row.created_at,
      }
    })
  },

  insert(message: Message): Message {
    appDb.db
      .prepare('INSERT INTO messages (id, chat_id, role, content, parts, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(
        message.id,
        message.chat_id,
        message.role,
        message.content,
        message.parts ? JSON.stringify(message.parts) : null,
        message.created_at,
      )
    return message
  },

  insertAttachment(
    id: string,
    chatId: string,
    messageId: string,
    file: Attachment,
    createdAt: string,
  ): void {
    appDb.db
      .prepare(
        `
        INSERT INTO attachments (id, chat_id, message_id, name, mime_type, size, content, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `,
      )
      .run(
        id,
        chatId,
        messageId,
        file.name.slice(0, 255),
        String(file.type || 'application/octet-stream').slice(0, 100),
        Number(file.size) || 0,
        file.content,
        createdAt,
      )
  },

  deleteFromMessageOnwards(chatId: string, messageId: string): boolean {
    const row = appDb.db
      .prepare('SELECT rowid FROM messages WHERE id = ? AND chat_id = ?')
      .get(messageId, chatId) as { rowid: number } | undefined

    if (!row) return false

    appDb.db
      .prepare(
        'DELETE FROM attachments WHERE chat_id = ? AND message_id IN (SELECT id FROM messages WHERE chat_id = ? AND rowid >= ?)',
      )
      .run(chatId, chatId, row.rowid)

    appDb.db.prepare('DELETE FROM messages WHERE chat_id = ? AND rowid >= ?').run(chatId, row.rowid)

    return true
  },
}
