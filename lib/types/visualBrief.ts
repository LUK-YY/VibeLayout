/**
 * VisualBrief - AI 视觉设计简报
 *
 * 从 ContentPlan + 产品信息派生的视觉生产指令，是连接"营销策略"与"生图"的桥梁。
 * 体现电商视觉设计逻辑：不是一句简单 prompt，而是结构化的视觉决策。
 *
 * 全局字段（style/color/lighting/atmosphere）保证品牌一致性；
 * pages[] 为每一页提供【独立的场景与构图】，避免所有海报排版雷同。
 */

/** 单页视觉方案：每页场景、构图、情绪各不相同 */
export interface PageVisual {
  pageType: string
  scene: string              // 该页独特场景（如封面=纯净主视觉，场景页=早餐餐桌）
  composition: string        // 该页构图（产品/文字位置，逐页区分）
  mood: string               // 该页情绪
  treatment?: 'normal' | 'grayscale'
}

export interface VisualBrief {
  style: string              // 整体视觉风格（全局一致）
  color: string              // 色彩方向（全局一致）
  lighting: string           // 光影（全局一致）
  atmosphere: string         // 氛围情绪（全局基调）
  productRequirement: string // 产品保真要求（保持瓶型/标签/颜色真实）
  props: string[]            // 可选搭配道具池
  imageRequirements: string[] // 硬性要求
  pages: PageVisual[]        // 每页独立视觉方案，与 ContentPlan.storyFlow 对齐
}
