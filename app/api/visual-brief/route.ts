import { NextRequest, NextResponse } from 'next/server'
import { generateVisualBrief } from '@/lib/pipeline/visualBrief'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function POST(request: NextRequest) {
  try {
    const { marketingAnalysis, contentPlan, instructions, deepseekKey } = await request.json()
    if (!marketingAnalysis || !contentPlan) {
      return NextResponse.json({ error: '缺少分析或策略数据' }, { status: 400 })
    }
    const visualBrief = await generateVisualBrief({
      analysis: marketingAnalysis,
      contentPlan,
      instructions,
      apiKey: deepseekKey,
    })
    return NextResponse.json({ success: true, visualBrief })
  } catch (error) {
    console.error('[visual-brief] error:', error)
    return NextResponse.json(
      { error: '视觉简报生成失败', details: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    )
  }
}
