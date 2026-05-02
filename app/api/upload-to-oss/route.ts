import OSS from 'ali-oss'
import { NextResponse } from 'next/server'

const OSS_CONFIG = {
  region: process.env.OSS_REGION || 'cn-chengdu',
  bucket: process.env.OSS_BUCKET || 'zhizhan-files',
  accessKeyId: process.env.OSS_ACCESS_KEY_ID || '',
  accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET || ''
}

const client = new OSS({
  region: OSS_CONFIG.region,
  bucket: OSS_CONFIG.bucket,
  accessKeyId: OSS_CONFIG.accessKeyId,
  accessKeySecret: OSS_CONFIG.accessKeySecret,
  secure: true,
  endpoint: 'https://oss-cn-chengdu.aliyuncs.com'
})

export async function POST(request: Request) {
  try {
    let body
    try {
      body = await request.json()
    } catch (parseError) {
      console.error('JSON解析失败:', parseError)
      return NextResponse.json({ success: false, error: '请求体JSON格式错误' }, { status: 400 })
    }

    const { fileName, base64Content } = body

    if (!fileName || !base64Content) {
      return NextResponse.json({ success: false, error: '缺少参数: fileName或base64Content' }, { status: 400 })
    }

    // 解码base64
    let buffer
    try {
      buffer = Buffer.from(base64Content, 'base64')
    } catch (decodeError) {
      console.error('Base64解码失败:', decodeError)
      return NextResponse.json({ success: false, error: 'Base64解码失败' }, { status: 400 })
    }

    // 生成存储路径，处理文件名中的特殊字符
    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9\u4e00-\u9fa5._-]/g, '_')
    const date = new Date()
    const datePath = `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')}`
    const objectKey = `files/${datePath}/${Date.now()}-${sanitizedFileName}`

    // 上传到OSS
    let result
    try {
      result = await client.put(objectKey, buffer)
    } catch (ossError) {
      console.error('OSS上传失败:', ossError)
      return NextResponse.json({ success: false, error: 'OSS上传失败: ' + (ossError as Error).message }, { status: 500 })
    }

    console.log('OSS上传成功:', result.url)
    return NextResponse.json({ success: true, url: result.url })
  } catch (error) {
    console.error('上传处理失败:', error)
    return NextResponse.json({ success: false, error: '服务器内部错误' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    let body
    try {
      body = await request.json()
    } catch (parseError) {
      console.error('JSON解析失败:', parseError)
      return NextResponse.json({ success: false, error: '请求体JSON格式错误' }, { status: 400 })
    }

    const { url } = body

    if (!url) {
      return NextResponse.json({ success: false, error: '缺少参数: url' }, { status: 400 })
    }

    // 从URL中提取objectKey
    const objectKey = url.replace(`https://${OSS_CONFIG.bucket}.${OSS_CONFIG.region}.aliyuncs.com/`, '')

    // 删除OSS文件
    try {
      await client.delete(objectKey)
      console.log('OSS文件删除成功:', objectKey)
    } catch (ossError) {
      console.error('OSS删除失败:', ossError)
      return NextResponse.json({ success: false, error: 'OSS删除失败: ' + (ossError as Error).message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('删除处理失败:', error)
    return NextResponse.json({ success: false, error: '服务器内部错误' }, { status: 500 })
  }
}