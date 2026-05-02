"use client"

import { useState, useEffect } from "react"
import { cozeApi } from "@/lib/cozeApi"

export default function TestPage() {
  const [status, setStatus] = useState('ready')
  const [results, setResults] = useState<{name: string, success: boolean, message: string}[]>([])

  const runTests = async () => {
    setStatus('running')
    const newResults: {name: string, success: boolean, message: string}[] = []

    // 测试1: 文件列表
    try {
      const files = await cozeApi.getFileList()
      newResults.push({name: '文件列表', success: true, message: `成功获取 ${files.length} 个文件`})
    } catch (error) {
      newResults.push({name: '文件列表', success: false, message: error instanceof Error ? error.message : '未知错误'})
    }

    // 测试2: 文件上传
    let uploadedDocId: string | null = null
    try {
      const testContent = '测试内容'
      const base64Content = btoa(testContent)
      uploadedDocId = await cozeApi.uploadFile('test_api.txt', base64Content, 'txt')
      newResults.push({name: '文件上传', success: true, message: `上传成功，文件ID: ${uploadedDocId}`})
    } catch (error) {
      newResults.push({name: '文件上传', success: false, message: error instanceof Error ? error.message : '未知错误'})
    }

    // 测试3: 文件删除
    try {
      if (uploadedDocId) {
        await cozeApi.deleteFile(uploadedDocId)
        newResults.push({name: '文件删除', success: true, message: '删除成功'})
      } else {
        newResults.push({name: '文件删除', success: true, message: '跳过（无上传文件）'})
      }
    } catch (error) {
      newResults.push({name: '文件删除', success: false, message: error instanceof Error ? error.message : '未知错误'})
    }

    // 测试4: Bot对话
    try {
      const answer = await cozeApi.chatWithBot('你好')
      newResults.push({name: 'Bot对话', success: true, message: `回答成功: ${answer.substring(0, 50)}...`})
    } catch (error) {
      newResults.push({name: 'Bot对话', success: false, message: error instanceof Error ? error.message : '未知错误'})
    }

    setResults(newResults)
    setStatus('completed')
  }

  useEffect(() => {
    runTests()
  }, [])

  const passed = results.filter(r => r.success).length
  const failed = results.filter(r => !r.success).length

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f172a] via-[#1e1b4b] to-[#0f172a] p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold text-white mb-6 text-center">API功能测试</h1>
        
        <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-6 border border-white/10">
          <button
            onClick={runTests}
            disabled={status === 'running'}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-semibold disabled:opacity-50 mb-6 hover:opacity-90 transition-opacity"
          >
            {status === 'running' ? '测试中...' : '重新测试'}
          </button>

          <div className="space-y-3">
            {results.map((result, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-xl border ${
                  result.success 
                    ? 'bg-green-500/10 border-green-500/30' 
                    : 'bg-red-500/10 border-red-500/30'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`font-medium ${result.success ? 'text-green-400' : 'text-red-400'}`}>
                    {result.success ? '✓' : '✗'} {result.name}
                  </span>
                  <span className={`text-sm ${result.success ? 'text-green-300/70' : 'text-red-300/70'}`}>
                    {result.success ? '通过' : '失败'}
                  </span>
                </div>
                <p className="text-sm text-white/60 mt-2">{result.message}</p>
              </div>
            ))}
          </div>

          {results.length > 0 && (
            <div className="mt-6 pt-4 border-t border-white/10 text-center">
              <p className="text-lg text-white">
                测试结果: <span className="text-green-400 font-bold">{passed}</span> 通过, <span className="text-red-400 font-bold">{failed}</span> 失败
              </p>
              {failed === 0 && (
                <p className="text-sm text-purple-400 mt-2">🎉 所有测试通过！</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}