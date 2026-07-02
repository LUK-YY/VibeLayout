import type { MarketingAnalysis } from '../types/marketing'
import { callDeepSeek } from '../llm'
import { MARKETING_ANALYSIS_PROMPT } from '../prompts'

interface AnalyzeInput {
  productText: string
  brandText?: string
  competitorText?: string
  instructions?: string
  apiKey?: string
}

function buildAnalyzePrompt(input: AnalyzeInput): string {
  const parts = [
    '请分析以下产品资料，提取结构化营销数据。严格基于提供的素材，禁止编造。',
    '',
    '## 产品信息',
    input.productText,
  ]

  if (input.brandText) {
    parts.push('', '## 品牌资料', input.brandText)
  }

  if (input.competitorText) {
    parts.push('', '## 竞品资料', input.competitorText)
  }

  if (input.instructions) {
    parts.push('', '## 拓展指令', input.instructions)
  }

  parts.push(
    '',
    '核心要求：',
    '1. 所有卖点必须来源于上述文档，禁止虚构',
    '2. 核心卖点最多4条，按优先级排序（S > A > B）',
    '3. 数据类内容必须与原文档一致',
    '4. 分析结果控制在10条以内，精简落地'
  )

  return parts.join('\n')
}

export async function analyzeMarketing(input: AnalyzeInput): Promise<MarketingAnalysis> {
  const jsonStr = await callDeepSeek({
    system: MARKETING_ANALYSIS_PROMPT,
    user: buildAnalyzePrompt(input),
    jsonMode: true,
    temperature: 0.5,
    apiKey: input.apiKey,
  })

  const analysis = JSON.parse(jsonStr) as MarketingAnalysis

  // 验证和清理
  analysis.coreSellingPoints = analysis.coreSellingPoints?.slice(0, 4) || []
  analysis.painSolutionPairs = analysis.painSolutionPairs?.slice(0, 4) || []
  analysis.trustAssets = analysis.trustAssets?.slice(0, 6) || []
  analysis.competitiveAdvantages = analysis.competitiveAdvantages?.slice(0, 3) || []

  return analysis
}
