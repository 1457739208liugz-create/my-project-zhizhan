"use client"

import { useState, useRef, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Upload, FileText, Trash2, Check, Send, Sparkles, BookOpen, X, Paperclip, CheckSquare, Square } from "lucide-react"
import { cozeApi, FileItem, ChatMessage } from "@/lib/cozeApi"

const STORAGE_KEY = 'zhizhan_file_urls'

export default function MainPage() {
  const router = useRouter()
  const [files, setFiles] = useState<FileItem[]>([])
  const [selectedFileIds, setSelectedFileIds] = useState<string[]>([])
  const [selectionOrder, setSelectionOrder] = useState<string[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [previewFileId, setPreviewFileId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // 从localStorage加载URL映射
  const loadUrlMapping = (): Record<string, string> => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      return stored ? JSON.parse(stored) : {}
    } catch {
      return {}
    }
  }

  // 保存URL映射到localStorage
  const saveUrlMapping = (mapping: Record<string, string>) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(mapping))
    } catch {
      console.error('保存URL映射失败')
    }
  }

  const urlMapping = loadUrlMapping()

  useEffect(() => {
    loadFiles()
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const loadFiles = async () => {
    try {
      const fileList = await cozeApi.getFileList()
      // 从localStorage恢复URL
      const mapping = loadUrlMapping()
      const filesWithUrls = fileList.map(file => ({
        ...file,
        url: mapping[file.document_id] || file.url
      }))
      setFiles(filesWithUrls)
    } catch (error) {
      console.error('加载文件列表失败:', error)
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const filesToUpload = e.target.files
    if (!filesToUpload || filesToUpload.length === 0) return

    try {
      setUploading(true)
      const uploadedFileNames: string[] = []
      const uploadedFiles: { document_id: string, name: string, url: string }[] = []
      const newUrlMapping = loadUrlMapping()

      for (let i = 0; i < filesToUpload.length; i++) {
        const file = filesToUpload[i]
        const reader = new FileReader()
        const base64Content = await new Promise<string>((resolve, reject) => {
          reader.onload = (e) => {
            const result = e.target?.result as string
            resolve(result.split(',')[1])
          }
          reader.onerror = reject
          reader.readAsDataURL(file)
        })

        const ext = file.name.split('.').pop()?.toLowerCase()
        let fileType = 'txt'
        if (ext === 'pdf') fileType = 'pdf'
        else if (ext === 'doc' || ext === 'docx') fileType = 'doc'

        // 调用上传函数，同时获取document_id和url
        const result = await cozeApi.uploadFile(file.name, base64Content, fileType)

        uploadedFileNames.push(file.name)
        uploadedFiles.push({
          document_id: result.document_id,
          name: file.name,
          url: result.url
        })

        // 保存URL映射
        newUrlMapping[result.document_id] = result.url
      }

      saveUrlMapping(newUrlMapping)

      // 重新加载文件列表
      await loadFiles()

      // 自动选中刚上传的所有文件
      const newIds = uploadedFiles.map(f => f.document_id)
      setFiles(prev => prev.map(f => ({
        ...f,
        selected: newIds.includes(f.document_id)
      })))

      setSelectedFileIds(prev => [...new Set([...prev, ...newIds])])
      setSelectionOrder(prev => [...new Set([...prev, ...newIds])])

      // 格式化提示消息
      let messageContent = ''
      if (uploadedFileNames.length === 1) {
        messageContent = `已成功上传文件《${uploadedFileNames[0]}》，现在可以基于此文件提问了。`
      } else if (uploadedFileNames.length === 2) {
        messageContent = `已成功上传文件《${uploadedFileNames[0]}》、《${uploadedFileNames[1]}》，现在可以基于文件提问了。`
      } else {
        const firstTwo = uploadedFileNames.slice(0, 2).map(n => `《${n}》`).join('、')
        messageContent = `已成功上传${uploadedFileNames.length}个文件（${firstTwo}等），现在可以基于文件提问了。`
      }

      setMessages(prev => [...prev, {
        role: 'ai',
        content: messageContent,
        source: uploadedFileNames.join('、')
      }])
    } catch (error) {
      console.error('上传文件失败:', error)
      setMessages(prev => [...prev, {
        role: 'ai',
        content: '文件上传失败，请重试。'
      }])
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const handleFileClick = (document_id: string) => {
    if (previewFileId === document_id) {
      setPreviewFileId(null)
    } else {
      setPreviewFileId(document_id)
    }
  }

  const handleCheckboxClick = (e: React.MouseEvent, document_id: string) => {
    e.stopPropagation()
    
    setFiles(prev => prev.map(f => ({
      ...f,
      selected: f.document_id === document_id ? !f.selected : f.selected
    })))

    setSelectedFileIds(prev => {
      if (prev.includes(document_id)) {
        return prev.filter(id => id !== document_id)
      } else {
        return [...prev, document_id]
      }
    })

    setSelectionOrder(prev => {
      if (prev.includes(document_id)) {
        return prev.filter(id => id !== document_id)
      } else {
        return [...prev, document_id]
      }
    })
  }

  const handleSelectAll = () => {
    const allIds = files.map(f => f.document_id)
    const allSelected = selectedFileIds.length === files.length
    
    if (allSelected) {
      setFiles(prev => prev.map(f => ({ ...f, selected: false })))
      setSelectedFileIds([])
      setSelectionOrder([])
    } else {
      setFiles(prev => prev.map(f => ({ ...f, selected: true })))
      setSelectedFileIds(allIds)
      setSelectionOrder(allIds)
    }
  }

  const handleDeleteClick = async (e: React.MouseEvent, document_id: string, url?: string) => {
    e.stopPropagation()
    try {
      await cozeApi.deleteFile(document_id, url)
      
      // 删除URL映射
      const mapping = loadUrlMapping()
      delete mapping[document_id]
      saveUrlMapping(mapping)
      
      setFiles(prev => prev.filter(f => f.document_id !== document_id))
      setSelectedFileIds(prev => prev.filter(id => id !== document_id))
      setSelectionOrder(prev => prev.filter(id => id !== document_id))
      if (previewFileId === document_id) setPreviewFileId(null)
    } catch (error) {
      console.error('删除文件失败:', error)
    }
  }

  const handleBatchDelete = async () => {
    if (selectedFileIds.length === 0) return
    
    setDeleting(true)
    try {
      const mapping = loadUrlMapping()
      
      for (const id of selectedFileIds) {
        const file = files.find(f => f.document_id === id)
        try {
          await cozeApi.deleteFile(id, file?.url)
          delete mapping[id]
        } catch (error) {
          console.error(`删除文件 ${id} 失败:`, error)
        }
      }
      
      saveUrlMapping(mapping)
      
      setFiles(prev => prev.filter(f => !selectedFileIds.includes(f.document_id)))
      setSelectedFileIds([])
      setSelectionOrder([])
      setPreviewFileId(null)
    } catch (error) {
      console.error('批量删除失败:', error)
    } finally {
      setDeleting(false)
    }
  }

  const handleSend = async () => {
    if (!input.trim() && selectedFileIds.length === 0) return
    if (loading) return

    // 按选择顺序获取选中文件
    const selectedFiles = selectionOrder
      .filter(id => selectedFileIds.includes(id))
      .map(id => files.find(f => f.document_id === id))
      .filter(Boolean) as FileItem[]

    let finalQuestion = input

    // 如果有选中文件，将URL注入到问题中
    if (selectedFiles.length > 0) {
      const fileUrlsText = selectedFiles.map(file => {
        return `【文件：${file.name}】\n链接：${file.url}`
      }).join('\n\n')

      finalQuestion = `请基于以下文档链接回答问题：\n\n${fileUrlsText}\n\n问题：${input}`
    }

    if (input.trim()) {
      setMessages(prev => [...prev, { role: 'user', content: input }])
    } else if (selectedFiles.length > 0) {
      setMessages(prev => [...prev, { role: 'user', content: `已选择 ${selectedFiles.length} 个文件进行分析` }])
    }

    setInput('')
    setLoading(true)

    try {
      const aiAnswer = await cozeApi.chatWithBot(finalQuestion)
      const sourceNames = selectedFiles.length > 0 
        ? selectedFiles.map(f => f.name).join('、')
        : '全局知识库'
      setMessages(prev => [
        ...prev,
        { role: 'ai', content: aiAnswer, source: sourceNames }
      ])
    } catch (error) {
      console.error('对话失败:', error)
      setMessages(prev => [
        ...prev,
        { role: 'ai', content: '抱歉，AI回答失败，请重试。' }
      ])
    } finally {
      setLoading(false)
    }
  }

  // 按选择顺序获取选中文件
  const orderedSelectedFiles = selectionOrder
    .filter(id => selectedFileIds.includes(id))
    .map(id => files.find(f => f.document_id === id))
    .filter(Boolean) as FileItem[]

  const formatSelectedFilesDisplay = () => {
    if (orderedSelectedFiles.length === 0) return null

    const names = orderedSelectedFiles.map(f => `《${f.name}》`)

    if (names.length === 1) {
      return names[0]
    } else if (names.length === 2) {
      return `${names[0]}、${names[1]}`
    } else {
      return `${names[0]}、${names[1]}等${names.length}个文档`
    }
  }

  const isAllSelected = files.length > 0 && selectedFileIds.length === files.length

  return (
    <div className="h-screen w-full flex overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#1e1b4b] to-[#0f172a]">
      {/* Left Sidebar - File Management */}
      <div className="w-80 bg-white/[0.02] backdrop-blur-xl border-r border-white/10 flex flex-col shrink-0">
        {/* Header */}
        <div className="p-5 border-b border-white/10">
          <div className="flex items-center justify-between">
            {/* Logo - 点击返回登录页 */}
            <div
              className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity"
              onClick={() => router.push('/')}
            >
              <div className="w-10 h-10 rounded-2xl overflow-hidden shadow-lg shadow-purple-500/30">
                <img
                  src="/logo.png"
                  alt="知栈"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="text-lg font-bold bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                知栈
              </span>
            </div>
          </div>
        </div>

        {/* 顶部工具栏：与下方文件列表使用完全相同的 grid 三列布局 */}
        <div className="grid grid-cols-[1fr_40px_40px] gap-2 px-3 py-2 border-b border-white/10 items-center">
          
          {/* 区域1：上传按钮 - 填充满剩余空间，图标和文字居中 */}
          <div 
            className="flex items-center justify-center gap-2 py-2 rounded-lg bg-slate-800/40 hover:bg-slate-700/50 cursor-pointer transition-colors select-none"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={16} className="text-slate-300" />
            <span className="text-sm text-slate-300">上传</span>
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept=".pdf,.doc,.docx,.txt" 
              multiple
              onChange={handleFileUpload} 
            />
          </div>

          {/* 区域2：全选按钮 - 向左移动11.5px */}
          <div 
            className="group relative flex items-center justify-center w-[40px] h-[40px] rounded-lg hover:bg-slate-700/50 cursor-pointer transition-colors -ml-[11.5px]"
            onClick={handleSelectAll}
          >
            <div className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors cursor-pointer ${
              isAllSelected 
                ? "bg-blue-500 border-blue-500" 
                : "border-slate-500 hover:border-blue-400"
            }`}>
              {isAllSelected && <Check size={12} className="text-white" />}
            </div>
            {/* Tooltip */}
            <div className="absolute -top-9 left-1/2 -translate-x-1/2 px-2 py-1 bg-slate-900 text-white text-xs rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none border border-slate-700 z-50">
              {isAllSelected ? '取消全选' : '全选'}
              <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900"></div>
            </div>
          </div>

          {/* 区域3：删除选中 - 向左移动12.5px */}
          <div 
            className="group relative flex items-center justify-center w-[40px] h-[40px] rounded-lg hover:bg-red-900/30 cursor-pointer transition-colors -ml-[12.5px]"
            onClick={handleBatchDelete}
          >
            {deleting ? (
              <div className="w-4 h-4 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
            ) : (
              <Trash2 size={16} className="text-slate-500 group-hover:text-red-400 transition-colors" />
            )}
            {/* Tooltip */}
            <div className="absolute -top-9 left-1/2 -translate-x-1/2 px-2 py-1 bg-slate-900 text-white text-xs rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none border border-slate-700 z-50">
              删除选中
              <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900"></div>
            </div>
          </div>

        </div>

        {/* File List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          <p className="text-[10px] uppercase tracking-widest text-purple-300/50 font-semibold px-3 py-2">
            知识库
          </p>
          {files.length === 0 ? (
            <div className="p-8 text-center">
              <div className="w-16 h-16 mx-auto rounded-full bg-white/5 flex items-center justify-center mb-4">
                <FileText className="w-8 h-8 text-white/20" />
              </div>
              <p className="text-sm text-white/40">暂无文档，在右侧对话框上传</p>
            </div>
          ) : (
            files.map((file) => (
              <div key={file.document_id}>
                {/* 文件列表项：同样的 grid 三列布局，严格对齐上方工具栏 */}
                <div 
                  className={`grid grid-cols-[1fr_40px_40px] items-center gap-2 px-3 py-2 rounded-xl cursor-pointer transition-all ${
                    previewFileId === file.document_id 
                      ? "bg-blue-500/10 border border-blue-500/30" 
                      : "hover:bg-slate-800/40 border border-transparent"
                  }`}
                  onClick={() => handleFileClick(file.document_id)}
                >
                  
                  {/* 区域1：文件信息（左） */}
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText size={18} className={previewFileId === file.document_id ? "text-blue-400" : "text-slate-400"} />
                    <span className={`text-sm truncate ${previewFileId === file.document_id ? "text-blue-300" : "text-slate-300"}`}>
                      {file.name}
                    </span>
                  </div>

                  {/* 区域2：选择框 - 固定 40px，与上方"全选"严格对齐 */}
                  <div 
                    className="flex items-center justify-center w-[40px] h-[40px]"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCheckboxClick(e, file.document_id);
                    }}
                  >
                    <div className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors cursor-pointer ${
                      file.selected 
                        ? "bg-blue-500 border-blue-500" 
                        : "border-slate-500 hover:border-blue-400"
                    }`}>
                      {file.selected && <Check size={12} className="text-white" />}
                    </div>
                  </div>

                  {/* 区域3：删除按钮 - 固定 40px，与上方"删除选中"严格对齐 */}
                  <div 
                    className="group relative flex items-center justify-center w-[40px] h-[40px] rounded-lg hover:bg-red-900/30 transition-colors"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteClick(e, file.document_id, file.url);
                    }}
                  >
                    <Trash2 size={16} className="text-slate-500 group-hover:text-red-400 transition-colors" />
                    
                    {/* 单个文件的删除 Tooltip */}
                    <div className="absolute -top-9 left-1/2 -translate-x-1/2 px-2 py-1 bg-slate-900 text-white text-xs rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none border border-slate-700 z-50">
                      删除
                      <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900"></div>
                    </div>
                  </div>

                </div>

                {/* Preview Area */}
                {previewFileId === file.document_id && (
                  <div className="mt-2 p-3 rounded-xl bg-white/[0.03] border border-white/10">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                        <span className="text-xs text-purple-300/60">预览</span>
                      </div>
                      <button
                        onClick={() => setPreviewFileId(null)}
                        className="text-white/40 hover:text-white/60 transition-colors"
                      >
                        <X size={14} />
                      </button>
                    </div>
                    <div className="text-xs text-white/50 mb-2">
                      文档ID: {file.document_id}
                    </div>
                    <div className="text-xs text-white/50 mb-3">
                      上传时间: {new Date(file.update_time * 1000).toLocaleString('zh-CN')}
                    </div>
                    {file.url && (
                      <div className="text-xs text-blue-400/70 mb-3 break-all">
                        URL: {file.url}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/10 bg-white/[0.02]">
          <div className="flex items-center justify-between">
            <p className="text-xs text-purple-300/50">
              {files.length} 个文档
              {selectedFileIds.length > 0 && ` (已选${selectedFileIds.length}个)`}
            </p>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-400 shadow-lg shadow-emerald-400/50 animate-pulse" />
              <span className="text-xs text-emerald-400/80">已同步</span>
            </div>
          </div>
        </div>
      </div>

      {/* Middle - Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header - 显示选中的文件 */}
        <div className="h-16 border-b border-white/10 flex items-center px-6 shrink-0 backdrop-blur-xl bg-white/[0.02]">
          {orderedSelectedFiles.length > 0 ? (
            <div className="inline-flex items-center gap-3 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 backdrop-blur-sm px-5 py-2.5 rounded-full border border-purple-400/20">
              <div className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-indigo-400 to-purple-400 animate-pulse shadow-lg shadow-purple-400/50" />
              <span className="text-purple-200/70 text-sm">正在基于</span>
              <span className="text-white font-medium text-sm bg-gradient-to-r from-indigo-300 via-purple-300 to-pink-300 bg-clip-text text-transparent">
                {formatSelectedFilesDisplay()}
                </span>
              <span className="text-purple-200/70 text-sm">对话</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-3 bg-amber-500/10 backdrop-blur-sm px-5 py-2.5 rounded-full border border-amber-400/20">
              <div className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
              <span className="text-amber-200/80 text-sm">
                未选择文档，将进行全局知识库搜索
              </span>
            </div>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-6 py-8 space-y-6">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-indigo-500/20 via-purple-500/20 to-pink-500/20 flex items-center justify-center mb-6 border border-purple-400/20">
                <Sparkles className="w-10 h-10 text-purple-300/60" />
              </div>
              <h3 className="text-lg font-medium text-white mb-2">开始与AI对话</h3>
              <p className="text-sm text-white/40 max-w-md">
                我是你的个人知识库思考伴侣知栈，拒绝知识沉睡，即刻开始对话！
              </p>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div key={idx} className="animate-in fade-in slide-in-from-bottom-2 duration-500">
                {msg.role === 'user' ? (
                  <div className="flex justify-end">
                    <div className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white rounded-2xl rounded-tr-sm px-5 py-4 max-w-[70%] shadow-xl shadow-purple-500/20 text-sm leading-relaxed">
                      {msg.content}
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-4">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500/30 via-purple-500/30 to-pink-500/30 flex items-center justify-center shrink-0 mt-1 border border-purple-400/20 shadow-lg shadow-purple-500/10">
                      <Sparkles className="w-5 h-5 text-purple-300" />
                    </div>
                    <div className="flex-1 space-y-3">
                      <div className="bg-white/[0.05] backdrop-blur-sm border border-white/10 rounded-2xl rounded-tl-sm px-5 py-4 max-w-[85%] text-sm leading-relaxed text-white/90 shadow-xl shadow-black/10">
                        {msg.content}
                      </div>
                      {msg.source && (
                        <div className="inline-flex items-center gap-1 bg-blue-500/10 text-blue-400/80 text-xs px-2 py-1 rounded-full border border-blue-500/20 hover:scale-105 transition-transform cursor-default">
                          <FileText className="w-3 h-3" />
                          <span>来源：{msg.source}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
          {loading && (
            <div className="flex gap-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500/30 via-purple-500/30 to-pink-500/30 flex items-center justify-center shrink-0 mt-1 border border-purple-400/20">
                <Sparkles className="w-5 h-5 text-purple-300 animate-pulse" />
              </div>
              <div className="bg-white/[0.05] backdrop-blur-sm border border-white/10 rounded-2xl rounded-tl-sm px-5 py-4 text-sm text-white/40">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-gradient-to-r from-indigo-400 to-purple-400 animate-bounce" style={{ animationDelay: "0ms" }} />
                  <div className="w-2 h-2 rounded-full bg-gradient-to-r from-purple-400 to-pink-400 animate-bounce" style={{ animationDelay: "150ms" }} />
                  <div className="w-2 h-2 rounded-full bg-gradient-to-r from-pink-400 to-indigo-400 animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area - 添加回形针上传按钮 */}
        <div className="p-5 border-t border-white/10 bg-white/[0.02] backdrop-blur-xl">
          <div className="max-w-3xl mx-auto">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500/20 via-purple-500/20 to-pink-500/20 rounded-2xl blur-lg opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" />
              <div className="relative flex items-end gap-3 bg-white/[0.05] border border-white/10 rounded-2xl focus-within:border-purple-400/50 focus-within:bg-white/[0.08] transition-all duration-300">
                {/* Upload Button */}
                <div className="p-3 pl-4">
                  <label className="relative cursor-pointer group/btn">
                    <input
                      type="file"
                      ref={fileInputRef}
                      className="hidden"
                      accept=".pdf,.doc,.docx,.txt"
                      multiple
                      onChange={handleFileUpload}
                    />
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 ${
                      uploading
                        ? "bg-amber-500/20 text-amber-400"
                        : "bg-white/5 hover:bg-white/10 text-white/40 hover:text-white/60"
                    }`}>
                      {uploading ? (
                        <div className="w-5 h-5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Paperclip className="w-5 h-5" />
                      )}
                    </div>
                  </label>
                </div>

                {/* Textarea */}
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      handleSend()
                    }
                  }}
                  className="flex-1 resize-none bg-transparent text-sm text-white placeholder:text-white/30 focus:outline-none py-4 max-h-[200px]"
                  placeholder="输入问题或上传文件..."
                  rows={1}
                />

                {/* Send Button */}
                <button
                  onClick={handleSend}
                  disabled={!input.trim() && selectedFileIds.length === 0 || loading}
                  className="mr-3 mb-3 w-10 h-10 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-400 hover:via-purple-400 hover:to-pink-400 text-white flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-300 shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 hover:scale-105 active:scale-95"
                >
                  <Send size={16} />
                </button>
              </div>
            </div>
            <p className="text-center text-xs text-purple-300/30 mt-3">
              按 Enter 发送，Shift + Enter 换行 | 支持上传 PDF、DOC、DOCX、TXT 文件（可多选）
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}