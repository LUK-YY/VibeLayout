import type { Platform } from '../types/layout'
import type { MarketingAnalysis } from '../types/marketing'
import type { ContentPlan, StoryNode } from '../types/contentPlan'
import type { VisualBrief } from '../types/visualBrief'
import type { Poster, ImageSet } from '../types/poster'
import { generateImageWithGPTImage2 } from '../llm'

/**
 * 单张海报生成。
 *
 * 为适配 Serverless（Vercel）函数超时（Hobby ≤60s），生图不再「一批 16 张」
 * 在一个请求里跑，而是由前端对每张海报单独调用 /api/poster-one。
 * 因此本模块只负责「给定平台 + 页序号 → 生成一张海报」，
 * 并发与编排交给前端并发池。参考图由前端转好 base64 dataURL 直接传入，
 * 后端不再触碰文件系统。
 */

interface GenerateOnePosterInput {
  platform: Platform
  index: number
  analysis: MarketingAnalysis
  contentPlan: ContentPlan
  visualBrief: VisualBrief
  images: ImageSet
  apiKey?: string
  useReferenceImage?: boolean
}

/** 平台尺寸：均用已验证可用的竖版，公众号长图由多张竖版海报纵向拼接 */
function platformSize(): string {
  return '1024x1536'
}

/** 按页型强制的构图模板（双保险：即便 AI 简报偏单一，也拉开版式差异） */
const COMPOSITION_TEMPLATES: Record<string, string> = {
  hero: 'Hero composition: product as large centered or slightly off-center main subject, generous negative space at top for the headline. Bold, premium, magazine-cover feel.',
  feature: 'Feature close-up: tight macro / detail shot highlighting the selling point (texture, ingredient, cross-section). Headline along one side, product detail filling the rest.',
  scene: 'Lifestyle scene: product placed in a real-life usage environment with contextual props and atmosphere. Text in a calm corner over the scene.',
  pain: 'Problem scene: cluttered or dull "before" situation conveying the pain point. Desaturated. Text overlaid with a heavy mood.',
  trust: 'Trust layout: orderly, grid-like arrangement of badges / certificates / data points. Structured, symmetric, credible.',
  specs: 'Spec sheet: clean studio product shot with parameter callouts arranged neatly around it.',
  cta: 'Closing brand composition: product with brand elements, airy and aspirational, centered call-to-action text.',
}

/** 文字位置轮换池：逐页错开，避免每页文字都在同一角 */
const TEXT_POSITIONS = [
  'top-left', 'bottom-right', 'centered', 'bottom-left', 'top-right', 'bottom-center',
]

/**
 * 构建"带文字成品海报"的生图 prompt。
 * 路线1：文字直接烧进图片。注入真实文案 + 每页独立视觉 + 平台风格 + 构图模板。
 */
function buildPosterPrompt(
  node: StoryNode,
  index: number,
  platform: Platform,
  analysis: MarketingAnalysis,
  brief: VisualBrief,
  contentPlan: ContentPlan,
  hasReference: boolean,
): string {
  const productName = analysis.productPositioning?.oneLiner || ''
  const platformStyle =
    platform === 'xiaohongshu'
      ? `Xiaohongshu (RED) poster, 3:4 portrait. ${contentPlan.xhsStrategy?.visualStyle || ''}. Emotional, eye-catching, lifestyle vibe.`
      : `WeChat article banner, vertical. Clean, informative, editorial. ${contentPlan.wechatStrategy?.articleAngle || ''}.`

  const bodyText = (node.content || []).join(' ')
  const pageVisual = brief.pages?.[index] || brief.pages?.find((p) => p.pageType === node.pageType)
  const isPain = node.pageType === 'pain' || pageVisual?.treatment === 'grayscale'
  const compTemplate = COMPOSITION_TEMPLATES[node.pageType] || COMPOSITION_TEMPLATES.scene
  const textPos = TEXT_POSITIONS[index % TEXT_POSITIONS.length]

  const parts: string[] = []

  if (hasReference) {
    parts.push(
      'Use the PROVIDED product image as the authoritative reference for the product.',
      'Reproduce the product faithfully — same package shape, label, logo, colors and proportions. Do NOT redesign or invent a different product.',
    )
  } else {
    parts.push('Create a professional e-commerce marketing poster.')
  }

  parts.push(
    '',
    `Platform: ${platformStyle}`,
    productName ? `Product: ${productName}` : '',
    `Page role: ${node.pageType}`,
    '',
    '## Text to render ON the poster (render exactly, no typos):',
    node.title ? `Headline: "${node.title}"` : '',
    node.subtitle ? `Subhead: "${node.subtitle}"` : '',
    bodyText ? `Body: "${bodyText}"` : '',
    `Place the text in the ${textPos} region.`,
    '',
    '## Visual direction (global style — keep consistent across pages)',
    `Style: ${brief.style}`,
    `Color: ${brief.color}`,
    `Lighting: ${brief.lighting}`,
    `Product fidelity: ${brief.productRequirement}`,
    '',
    '## This page (make it visually DISTINCT from other pages)',
    `Scene: ${isPain ? 'negative / problem scenario, before the product solves it' : pageVisual?.scene || brief.atmosphere}`,
    `Mood: ${pageVisual?.mood || brief.atmosphere}`,
    `Composition: ${pageVisual?.composition || ''} ${compTemplate}`,
    brief.props.length ? `Optional props (vary per page, do not repeat the same arrangement): ${brief.props.join(', ')}` : '',
    '',
    '## Requirements',
    '- This is a FINISHED poster with text composited in a clean, professional layout.',
    '- Typography must be legible, well-aligned, with clear hierarchy (headline > subhead > body).',
    '- Use at most 2 fonts and 3 colors. High contrast between text and background.',
    '- Vary the scene and layout from a generic "product + flavor element" shot — make each page feel like a different page of a real campaign.',
    '- Keep the real product accurate; no surreal or exaggerated illustration.',
    isPain ? '- Mood: desaturated / black-and-white to convey the pain point.' : '',
    '- Magazine editorial aesthetic, high quality.',
  )

  return parts.filter(Boolean).join('\n')
}

/** 为某节点挑选产品参考图（hero/feature 用产品图，pain 用产品图，trust 用证明图） */
function pickReference(node: StoryNode, images: ImageSet, seq: number): string | undefined {
  switch (node.pageType) {
    case 'trust':
      return images.proof[0]
    case 'scene':
      return images.scene[0] || images.product[0]
    case 'specs':
      return undefined
    default:
      return images.product.length ? images.product[seq % images.product.length] : undefined
  }
}

/**
 * 生成单张海报。参考图（images.* 内的元素）已是 base64 dataURL，
 * generateImageWithGPTImage2 会自行去掉 data: 前缀。
 */
export async function generateOnePoster(
  input: GenerateOnePosterInput,
): Promise<Poster> {
  const { platform, index, analysis, contentPlan, visualBrief, images } = input
  const useRef = input.useReferenceImage ?? true
  const size = platformSize()
  const [w, h] = size.split('x').map(Number)

  const node = contentPlan.storyFlow[index]
  if (!node) {
    throw new Error(`storyFlow 中不存在第 ${index} 页`)
  }

  const refDataUrl = pickReference(node, images, index)
  const referenceImage = useRef && refDataUrl ? refDataUrl : undefined

  const prompt = buildPosterPrompt(node, index, platform, analysis, visualBrief, contentPlan, !!referenceImage)

  console.log(`[Poster] ${platform} page ${index} (${node.pageType}): ref=${referenceImage ? 'yes' : 'none'} size=${size}`)

  // 失败重试：偶发超时/限流/5xx 时再试，降低空白概率
  const MAX_ATTEMPTS = 3
  let imageUrl = ''
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      imageUrl = await generateImageWithGPTImage2(prompt, input.apiKey, { image: referenceImage, size })
      if (imageUrl) break
      console.warn(`[Poster] ${platform} page ${index} empty result (attempt ${attempt}/${MAX_ATTEMPTS})`)
    } catch (err) {
      console.warn(`[Poster] ${platform} page ${index} failed (attempt ${attempt}/${MAX_ATTEMPTS}):`, err)
    }
    if (attempt < MAX_ATTEMPTS) {
      await new Promise((r) => setTimeout(r, 1500 * attempt))
    }
  }

  return {
    id: `${platform}-${node.pageType}-${index}`,
    pageType: node.pageType,
    title: node.title || node.pageType,
    imageUrl,
    width: w,
    height: h,
  }
}
