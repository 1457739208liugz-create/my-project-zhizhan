"use client"

const PAT_TOKEN = process.env.NEXT_PUBLIC_COZE_PAT_TOKEN || ""
const DATASET_ID = process.env.NEXT_PUBLIC_COZE_DATASET_ID || ""
const BOT_ID = process.env.NEXT_PUBLIC_COZE_BOT_ID || ""
const BASE_URL = process.env.NEXT_PUBLIC_COZE_BASE_URL || "https://api.coze.cn"

const headers = {
  "Authorization": `Bearer ${PAT_TOKEN}`,
  "Content-Type": "application/json",
  "Agw-Js-Conv": "str"
}

export interface FileItem {
  document_id: string
  name: string
  url: string
  update_time: number
  selected: boolean
}

export interface ChatMessage {
  role: 'user' | 'ai'
  content: string
  source?: string
}

export const cozeApi = {
  async uploadToOSS(fileName: string, base64Content: string): Promise<string> {
    try {
      const response = await fetch('/api/upload-to-oss', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ fileName, base64Content })
      })

      const data = await response.json()
      if (!data.success) {
        throw new Error(data.error || 'OSS上传失败')
      }

      return data.url
    } catch (error) {
      console.error('OSS上传失败:', error)
      throw new Error('OSS上传失败')
    }
  },

  async uploadFile(fileName: string, base64Content: string, fileType: string): Promise<{ document_id: string, url: string }> {
    try {
      // 1. 先上传到OSS获取URL（通过后端API）
      const ossUrl = await this.uploadToOSS(fileName, base64Content)

      // 2. 再上传到Coze知识库获取document_id
      const response = await fetch(`${BASE_URL}/open_api/knowledge/document/create`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          dataset_id: DATASET_ID,
          document_bases: [
            {
              name: fileName,
              source_info: {
                file_base64: base64Content,
                file_type: fileType
              }
            }
          ],
          chunk_strategy: { chunk_type: 0 },
          format_type: 0
        })
      })

      const data = await response.json()
      if (data.code !== 0) {
        throw new Error(data.msg || '上传到Coze失败')
      }

      const docInfo = data.document_infos?.[0] || data.data?.document_infos?.[0]
      if (!docInfo?.document_id) {
        throw new Error('未获取到文件ID')
      }

      // 返回document_id和url
      return {
        document_id: docInfo.document_id,
        url: ossUrl
      }
    } catch (error) {
      console.error('上传文件失败:', error)
      throw error
    }
  },

  async getFileList(): Promise<FileItem[]> {
    try {
      const response = await fetch(`${BASE_URL}/open_api/knowledge/document/list`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          dataset_id: DATASET_ID
        })
      })

      const data = await response.json()
      if (data.code !== 0) {
        throw new Error(data.msg || '获取文件列表失败')
      }

      const document_infos = data.document_infos || data.data?.document_infos || []
      console.log('获取到的文件列表:', JSON.stringify(document_infos, null, 2))

      return document_infos
        .map((item: { document_id: string; name: string; update_time: number }) => ({
          document_id: item.document_id,
          name: item.name,
          url: '',
          update_time: item.update_time,
          selected: false
        }))
        .sort((a, b) => b.update_time - a.update_time)
    } catch (error) {
      console.error('获取文件列表失败:', error)
      throw new Error('获取文件列表失败')
    }
  },

  async deleteFromOSS(url: string): Promise<void> {
    try {
      const response = await fetch('/api/upload-to-oss', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ url })
      })

      const data = await response.json()
      if (!data.success) {
        throw new Error(data.error || 'OSS删除失败')
      }
    } catch (error) {
      console.error('OSS删除失败:', error)
      throw new Error('OSS删除失败')
    }
  },

  async deleteFile(documentId: string, url?: string): Promise<void> {
    try {
      // 先删除Coze知识库中的文件
      const response = await fetch(`${BASE_URL}/open_api/knowledge/document/delete`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          document_ids: [documentId]
        })
      })

      const data = await response.json()
      if (data.code !== 0) {
        throw new Error(data.msg || '删除文件失败')
      }

      // 如果有URL，同步删除OSS文件
      if (url) {
        await this.deleteFromOSS(url)
      }
    } catch (error) {
      console.error('删除文件失败:', error)
      throw new Error('删除文件失败')
    }
  },

  async chatWithBot(question: string): Promise<string> {
    try {
      const resp = await fetch(`${BASE_URL}/v3/chat`, {
        method: 'POST',
        headers: {
          "Authorization": `Bearer ${PAT_TOKEN}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          bot_id: BOT_ID,
          user_id: "zhizhan_user_001",
          stream: false,
          additional_messages: [
            {
              role: "user",
              content: question,
              content_type: "text",
              type: "question"
            }
          ],
          parameters: {}
        })
      })

      const data = await resp.json()
      if (data.code !== 0) {
        throw new Error(data.msg || '发起对话失败')
      }

      const chatId = data.data.id
      const conversationId = data.data.conversation_id

      const maxRetries = 60
      const retryInterval = 2000

      for (let i = 0; i < maxRetries; i++) {
        await new Promise(r => setTimeout(r, retryInterval))
        const r = await fetch(`${BASE_URL}/v3/chat/retrieve?chat_id=${chatId}&conversation_id=${conversationId}`, {
          headers: {
            "Authorization": `Bearer ${PAT_TOKEN}`,
            "Content-Type": "application/json"
          }
        })
        const rData = await r.json()
        const status = rData.data?.status
        console.log(`轮询第 ${i + 1} 次，状态: ${status}`)
        if (status === 'completed') break
        if (status === 'failed' || status === 'canceled') throw new Error('对话失败')
        if (i === maxRetries - 1) throw new Error('对话超时')
      }

      const msgResp = await fetch(`${BASE_URL}/v3/chat/message/list?chat_id=${chatId}&conversation_id=${conversationId}`, {
        headers: {
          "Authorization": `Bearer ${PAT_TOKEN}`,
          "Content-Type": "application/json"
        }
      })
      const msgData = await msgResp.json()
      console.log('消息列表:', JSON.stringify(msgData, null, 2))

      const messages = msgData.data || []
      const answerMsg = messages.find((m: { type: string }) => m.type === 'answer')

      if (answerMsg && answerMsg.content) {
        return answerMsg.content
      }

      const lastMsg = messages[messages.length - 1]
      if (lastMsg && lastMsg.content) {
        return lastMsg.content
      }

      return '未获取到有效回答'
    } catch (error) {
      console.error('发送消息失败:', error)
      throw new Error('发送消息失败')
    }
  }
}