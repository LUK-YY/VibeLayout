import { NextRequest, NextResponse } from 'next/server'
import { generateContentPlan } from '@/lib/pipeline/contentPlan'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function POST(request: NextRequest) {
  try {
    const { marketingAnalysis, instructions, deepseekKey } = await request.json()
    if (!marketingAnalysis) {
      return NextResponse.json({ error: '缺少营销分析数据' }, { status: 400 })
    }
    const contentPlan = await generateContentPlan({
      analysis: marketingAnalysis,
      instructions,
      apiKey: deepseekKey,
    })
    return NextResponse.json({ success: true, contentPlan })
  } catch (error) {
    console.error('[content-plan] error:', error)
    return NextResponse.json(
      { error: '营销策略生成失败', details: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    )
  }
}
