/**
 * MarketingJSON - 营销分析中间层
 *
 * PRD 核心原则：所有内容来源于原始素材，禁止 AI 虚构。
 * MarketingJSON 是从产品资料中提取的结构化营销数据，
 * 作为后续 PagePlan 和 LayoutSchema 的唯一事实源。
 */

// ── 产品定位 ──
export interface ProductPositioning {
  oneLiner: string        // 一句话定位
  targetUsers: string[]   // 目标人群
  scenarios: string[]     // 消费场景
  priceTier: string       // 价格带
  tone: string            // 传播基调
}

// ── 核心卖点（最多4条）──
export type SellingPointLevel = 'S' | 'A' | 'B'

export interface CoreSellingPoint {
  name: string            // 卖点名称
  level: SellingPointLevel
  evidence: string        // 卖点证据（来源于原文档）
  userValue: string       // 用户价值
  visualExpression: string // 推荐视觉表达
}

// ── 痛点映射 ──
export interface PainSolutionPair {
  pain: string            // 痛点描述
  solution: string        // 解决方案
  benefit: string         // 最终收益
}

// ── 信任资产 ──
export type TrustAssetType = 'patent' | 'certification' | 'award' | 'sales' | 'media' | 'review'
export type CredibilityLevel = 'high' | 'medium' | 'low'

export interface TrustAsset {
  type: TrustAssetType
  name: string
  credibilityLevel: CredibilityLevel
  displayMethod: string   // 推荐展示方式（证书墙/数据展示/媒体LOGO等）
}

// ── 竞品差异化 ──
export interface CompetitiveAdvantage {
  advantagePoint: string  // 优势点
  differencePoint: string // 差异点
  visualStrategy: string  // 视觉策略
}

// ── 完整营销分析 ──
export interface MarketingAnalysis {
  productPositioning: ProductPositioning
  coreSellingPoints: CoreSellingPoint[]    // 最多4条
  painSolutionPairs: PainSolutionPair[]
  trustAssets: TrustAsset[]
  competitiveAdvantages: CompetitiveAdvantage[]
  visualKeywords: string[]
}
