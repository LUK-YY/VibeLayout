import type { MarketingAnalysis } from '../types/marketing'
import type { ContentPlan } from '../types/contentPlan'
import type { VisualBrief, PageVisual } from '../types/visualBrief'
import { callDeepSeek } from '../llm'
import { VISUAL_BRIEF_PROMPT } from '../prompts'

interface VisualBriefInput {
  analysis: MarketingAnalysis
  contentPlan: ContentPlan
  instructions?: string
  apiKey?: string
}

function buildVisualBriefPrompt(input: VisualBriefInput): string {
  // 只传 storyFlow 的页型/标题，让 AI 为每页定制场景与构图
  const flow = input.contentPlan.storyFlow.map((n, i) => ({
    index: i,
    pageType: n.pageType,
    title: n.title,
  }))

  const parts = [
    '请根据以下营销分析和内容策略，输出视觉简报 VisualBrief。',
    '务必为下方 storyFlow 的每一页生成差异化的 scene 和 composition。',
    '',
    '## 营销分析 (MarketingJSON)',
    JSON.stringify(input.analysis, null, 2),
    '',
    '## 内容策略核心',
    JSON.stringify(
      {
        coreMessage: input.contentPlan.coreMessage,
        targetAudience: input.contentPlan.targetAudience,
        insight: input.contentPlan.insight,
        storyLine: input.contentPlan.storyLine,
      },
      null,
      2,
    ),
    '',
    '## storyFlow（pages 必须与此一一对应）',
    JSON.stringify(flow, null, 2),
  ]

  if (input.instructions) {
    parts.push('', '## 拓展指令', input.instructions)
  }

  return parts.join('\n')
}

/** 兜底：若 AI 没给齐每页，按 storyFlow 补默认页视觉 */
function ensurePages(brief: VisualBrief, contentPlan: ContentPlan): PageVisual[] {
  const flow = contentPlan.storyFlow
  const given = brief.pages || []
  return flow.map((node, i) => {
    const match = given[i] || given.find((p) => p.pageType === node.pageType)
    return {
      pageType: node.pageType,
      scene: match?.scene || brief.atmosphere || '简洁产品场景',
      composition: match?.composition || '产品居中，文字留白处排布',
      mood: match?.mood || brief.atmosphere || '清爽',
      treatment: match?.treatment || (node.pageType === 'pain' ? 'grayscale' : 'normal'),
    }
  })
}

export async function generateVisualBrief(input: VisualBriefInput): Promise<VisualBrief> {
  const jsonStr = await callDeepSeek({
    system: VISUAL_BRIEF_PROMPT,
    user: buildVisualBriefPrompt(input),
    jsonMode: true,
    temperature: 0.7,
    apiKey: input.apiKey,
  })

  const brief = JSON.parse(jsonStr) as VisualBrief
  brief.props = brief.props || []
  brief.imageRequirements = brief.imageRequirements || []
  brief.pages = ensurePages(brief, input.contentPlan)
  return brief
}
