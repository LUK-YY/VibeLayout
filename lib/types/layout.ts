export type Platform = 'xiaohongshu' | 'weixin'

export type LayoutType =
  | 'center'
  | 'left-text-right-img'
  | 'full-bleed'
  | 'split'
  | 'stack'

export interface ElementStyle {
  fontSize?: number
  fontWeight?: number
  color?: string
  align?: 'left' | 'center' | 'right'
  marginTop?: number
  marginBottom?: number
  lineHeight?: number
}

export interface LayoutElement {
  id: string
  type: 'title' | 'subtitle' | 'body' | 'image' | 'badge' | 'divider' | 'ingredient' | 'step'
  content: string
  imageUrl?: string
  style?: ElementStyle
}

export interface LayoutPage {
  id: string
  type: 'cover' | 'content' | 'cta' | 'ending'
  layout: LayoutType
  elements: LayoutElement[]
  aspectRatio?: string
}

export interface DerivedTheme {
  bg: string
  cardBg: string
  primary: string
  primaryText: string
  secondary: string
  accent: string
  textPrimary: string
  textSecondary: string
  fontTitle: string
  fontBody: string
}

export interface LayoutSchema {
  platform: Platform
  variant: string
  pages: LayoutPage[]
  theme: DerivedTheme
}

export interface PlatformContent {
  platform: Platform
  adaptedTitle: string
  adaptedSubtitle?: string
  adaptedContent: string
  hashtags?: string[]
}
