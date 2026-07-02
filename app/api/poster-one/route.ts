import { NextRequest, NextResponse } from 'next/server'
import { generateOnePoster } from '@/lib/pipeline/generatePosters'
import type { Platform } from '@/lib/types/layout'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
// 单张生图约 50-70s。Vercel Hobby 单函数上限 60s，Pro 可放宽到 300s。
// 若部署在 Hobby 且偶发超时，可升级 Pro 或自托管。
export const maxDuration = 60

export async function POST(request: NextRequest) {
  try {
    const {
      platform,
      index,
      marketingAnalysis,
      contentPlan,
      visualBrief,
      images,
      openaiKey,
    } = await request.json()

    if (!marketingAnalysis || !contentPlan || !visualBrief) {
      return NextResponse.json({ error: '缺少上游数据' }, { status: 400 })
    }
    if (typeof index !== 'number' || !platform) {
      return NextResponse.json({ error: '缺少 platform / index' }, { status: 400 })
    }

    const imageSet = {
      product: images?.product ?? [],
      proof: images?.proof ?? [],
      scene: images?.scene ?? [],
    }

    const poster = await generateOnePoster({
      platform: platform as Platform,
      index,
      analysis: marketingAnalysis,
      contentPlan,
      visualBrief,
      images: imageSet,
      apiKey: openaiKey,
    })

    return NextResponse.json({ success: true, poster })
  } catch (error) {
    console.error('[poster-one] error:', error)
    return NextResponse.json(
      { error: '海报生成失败', details: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    )
  }
}
