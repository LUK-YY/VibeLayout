import { NextRequest, NextResponse } from 'next/server'
import { analyzeMarketing } from '@/lib/pipeline/analyze'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function POST(request: NextRequest) {
  try {
    const { productText, instructions, deepseekKey } = await request.json()
    if (!productText) {
      return NextResponse.json({ error: '产品资料文档不能为空' }, { status: 400 })
    }
    if (!deepseekKey) {
      return NextResponse.json({ error: '请先设置 DeepSeek API Key' }, { status: 400 })
    }

    const marketingAnalysis = await analyzeMarketing({
      productText,
      instructions,
      apiKey: deepseekKey,
    })

    return NextResponse.json({ success: true, marketingAnalysis })
  } catch (error) {
    console.error('[analyze] error:', error)
    return NextResponse.json(
      { error: '营销分析失败', details: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    )
  }
}
