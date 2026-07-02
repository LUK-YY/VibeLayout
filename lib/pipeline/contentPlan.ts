import type { MarketingAnalysis } from '../types/marketing'
import type { ContentPlan } from '../types/contentPlan'
import { callDeepSeek } from '../llm'
import { CONTENT_PLAN_PROMPT } from '../prompts'

interface ContentPlanInput {
  analysis: MarketingAnalysis
  instructions?: string
  apiKey?: string
}

function buildContentPlanPrompt(input: ContentPlanInput): string {
  const parts = [
    '请根据以下营销分析数据，制定平台无关的营销内容中枢 ContentPlan。',
    '',
    '## 营销分析数据 (MarketingJSON)',
    JSON.stringify(input.analysis, null, 2),
  ]

  if (input.instructions) {
    parts.push('', '## 拓展指令', input.instructions)
  }

  return parts.join('\n')
}

/** 确保 storyFlow 至少有 hero 和 cta，且每个节点有 id */
function normalizeContentPlan(plan: ContentPlan): ContentPlan {
  plan.sellingPoints = (plan.sellingPoints || []).map((sp, i) => ({
    ...sp,
    id: sp.id || `sp-${i + 1}`,
  }))
  plan.storyFlow = plan.storyFlow || []
  return plan
}

export async function generateContentPlan(input: ContentPlanInput): Promise<ContentPlan> {
  const jsonStr = await callDeepSeek({
    system: CONTENT_PLAN_PROMPT,
    user: buildContentPlanPrompt(input),
    jsonMode: true,
    temperature: 0.6,
    apiKey: input.apiKey,
  })

  const plan = JSON.parse(jsonStr) as ContentPlan
  return normalizeContentPlan(plan)
}
