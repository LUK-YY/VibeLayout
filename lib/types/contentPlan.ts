/**
 * ContentPlan - AI 营销内容中枢
 *
 * 从 MarketingAnalysis 派生的、平台无关的营销策略层。
 * 这是所有平台共享的唯一内容数据源——生成一次，小红书与公众号都基于它派生，
 * 保证两个平台的核心信息、卖点、故事线一致，仅表达方式不同。
 */

export interface ContentSellingPoint {
  id: string
  title: string          // 卖点短标题
  description: string     // 卖点描述
  evidence?: string       // 证据（来源原文档）
  priority: 'S' | 'A' | 'B'
}

/** 故事线节点：构成内容的叙事顺序 */
export interface StoryNode {
  pageType: 'hero' | 'pain' | 'feature' | 'scene' | 'trust' | 'specs' | 'cta'
  title: string
  subtitle?: string
  content: string[]       // 正文（逐段）
  keySellingPointId?: string // 关联的卖点
}

/** 小红书平台策略 */
export interface XHSStrategy {
  titleStyle: string      // 标题风格（如"情绪共鸣 + 数字冲击"）
  contentAngle: string    // 内容切入角度（如"通勤痛点切入"）
  visualStyle: string     // 视觉风格（如"清新生活方式"）
}

/** 微信公众号平台策略 */
export interface WechatStrategy {
  articleAngle: string    // 文章切入角度
  structure: string[]     // 文章结构段落
}

export interface ContentPlan {
  coreMessage: string     // 核心传播主张（一句话）
  targetAudience: string  // 目标用户画像
  insight: string         // 用户洞察
  storyLine: string       // 整体故事线描述
  sellingPoints: ContentSellingPoint[]
  storyFlow: StoryNode[]  // 平台无关的叙事骨架
  callToAction: string    // 行动号召
  xhsStrategy: XHSStrategy
  wechatStrategy: WechatStrategy
}
