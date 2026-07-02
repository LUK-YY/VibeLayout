/**
 * PosterSet - 成品海报集合（路线1：AI 直接生成带文字海报）
 *
 * 由于文字被烧进图片，海报本身即成品，无法跨平台复用
 * （小红书 3:4 与公众号长图的文字排版不同）。
 * 因此 PosterSet 按平台各生成一套；共享的是上游的
 * MarketingAnalysis + ContentPlan + VisualBrief + 产品参考图。
 */

import type { Platform } from './layout'

/** 图片分类集合（来源于上传时的 product / proof / scene 分类） */
export interface ImageSet {
  product: string[]
  proof: string[]
  scene: string[]
}

export interface Poster {
  id: string
  pageType: string       // hero / pain / feature / scene / trust / specs / cta
  title: string          // 该页对应文案标题（用于无图时降级展示 / 下载命名）
  imageUrl: string       // 成品海报 URL（带文字），失败时为空
  width: number
  height: number
}

export interface PlatformPosters {
  platform: Platform
  posters: Poster[]
}

export interface PosterSet {
  platforms: PlatformPosters[]
}
