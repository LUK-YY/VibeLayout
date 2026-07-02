const DEEPSEEK_BASE_URL = 'https://api.deepseek.com/v1'
const IMAGE_BASE_URL = 'https://www.right.codes/draw/v1'

function getDeepSeekKey(): string {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('deepseek_api_key') || ''
  }
  return ''
}

function getOpenAIKey(): string {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('openai_api_key') || ''
  }
  return ''
}

export function setDeepSeekKey(key: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('deepseek_api_key', key)
  }
}

export function setOpenAIKey(key: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('openai_api_key', key)
  }
}

export function getStoredDeepSeekKey(): string {
  return getDeepSeekKey()
}

export function getStoredOpenAIKey(): string {
  return getOpenAIKey()
}

export async function callDeepSeek(options: {
  system: string
  user: string
  temperature?: number
  jsonMode?: boolean
  apiKey?: string
}): Promise<string> {
  // 服务端无法访问 localStorage，优先使用显式传入的 key
  const apiKey = options.apiKey || getDeepSeekKey()
  if (!apiKey) {
    throw new Error('请先设置 DeepSeek API Key')
  }

  const res = await fetch(`${DEEPSEEK_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'deepseek-v4-pro',
      messages: [
        { role: 'system', content: options.system },
        { role: 'user', content: options.user },
      ],
      temperature: options.temperature ?? 0.7,
      response_format: options.jsonMode ? { type: 'json_object' } : undefined,
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`DeepSeek API 错误: ${res.status} ${err}`)
  }

  const data = await res.json()
  return data.choices?.[0]?.message?.content || ''
}

export async function generateImageWithGPTImage2(
  prompt: string,
  apiKey?: string,
  options?: { image?: string; size?: string }
): Promise<string> {
  const key = apiKey || getOpenAIKey()
  if (!key) {
    // fallback: 如果没有图像生成 Key，返回空字符串，前端显示占位
    return ''
  }

  const payload: Record<string, unknown> = {
    model: 'gpt-image-2',
    prompt: prompt,
    n: 1,
    size: options?.size || '1024x1536',
    response_format: 'url',
  }
  // 参考图（图生图）：right.codes 要求 image 为【纯 base64 数组】，
  // 不能带 data:image/... 前缀，也不能是裸字符串。
  if (options?.image) {
    const raw = options.image.replace(/^data:[^;]+;base64,/, '')
    payload.image = [raw]
  }

  const res = await fetch(`${IMAGE_BASE_URL}/images/generations`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    // 上游可能很慢（实测 50-70s），给 3 分钟上限，避免 524 那样卡 8 分钟
    signal: AbortSignal.timeout(180000),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`图像生成 API 错误: ${res.status} ${err}`)
  }

  const data = await res.json()
  const item = data.data?.[0]
  if (!item) return ''
  // 兼容两种返回：URL 或 base64
  if (item.url) return item.url
  if (item.b64_json) return `data:image/png;base64,${item.b64_json}`
  return ''
}
