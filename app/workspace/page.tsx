'use client'

import { useState, useEffect } from 'react'
import FileDropZone from '@/components/upload/FileDropZone'
import StageReveal from '@/components/workshop/StageReveal'
import PosterResultPanel from '@/components/workshop/PosterResultPanel'
import type { MarketingAnalysis } from '@/lib/types/marketing'
import type { ContentPlan } from '@/lib/types/contentPlan'
import type { VisualBrief } from '@/lib/types/visualBrief'
import type { PosterSet, Poster } from '@/lib/types/poster'
import type { Platform } from '@/lib/types/layout'
import { Sparkles, Check, Key, ChevronDown, ChevronUp, Eye, EyeOff } from 'lucide-react'

export const runtime = 'nodejs'

interface UploadedDoc {
  text: string
  filename: string
  type: string
}

type View = 'input' | 'running'
type StageStatus = 'pending' | 'active' | 'done' | 'error'

const PLATFORM_OPTIONS = [
  { key: 'xiaohongshu', label: '小红书', desc: '3:4 图文海报' },
  { key: 'weixin', label: '微信公众号', desc: '纵向长图' },
]

export default function WorkspacePage() {
  // ── API Key 配置 ──
  const [apiConfigOpen, setApiConfigOpen] = useState(false)
  const [deepseekKey, setDeepseekKey] = useState('')
  const [openaiKey, setOpenaiKey] = useState('')
  const [showDeepseekKey, setShowDeepseekKey] = useState(false)
  const [showOpenaiKey, setShowOpenaiKey] = useState(false)

  useEffect(() => {
    const dk = localStorage.getItem('deepseek_api_key') || ''
    const ok = localStorage.getItem('openai_api_key') || ''
    setDeepseekKey(dk)
    setOpenaiKey(ok)
  }, [])

  const saveApiKeys = () => {
    if (deepseekKey.trim()) localStorage.setItem('deepseek_api_key', deepseekKey.trim())
    if (openaiKey.trim()) localStorage.setItem('openai_api_key', openaiKey.trim())
    setApiConfigOpen(false)
  }

  const hasDeepseekKey = deepseekKey.trim().length > 0

  // ── 输入 ──
  const [productDoc, setProductDoc] = useState<UploadedDoc | null>(null)
  const [productImages, setProductImages] = useState<File[]>([])
  const [proofImages, setProofImages] = useState<File[]>([])
  const [instructions, setInstructions] = useState('')
  const [platforms, setPlatforms] = useState<string[]>(['xiaohongshu', 'weixin'])

  // ── 视图与阶段结果 ──
  const [view, setView] = useState<View>('input')
  const [error, setError] = useState('')
  const [analysis, setAnalysis] = useState<MarketingAnalysis | null>(null)
  const [contentPlan, setContentPlan] = useState<ContentPlan | null>(null)
  const [visualBrief, setVisualBrief] = useState<VisualBrief | null>(null)
  const [posterSet, setPosterSet] = useState<PosterSet | null>(null)
  /** 阶段状态：pending / active / done */
  const [stage, setStage] = useState<{ analyze: StageStatus; content: StageStatus; visual: StageStatus; posters: StageStatus }>({
    analyze: 'pending',
    content: 'pending',
    visual: 'pending',
    posters: 'pending',
  })

  // ── 文档解析 ──
  const parseDocument = async (file: File): Promise<UploadedDoc> => {
    const formData = new FormData()
    formData.append('file', file)
    const res = await fetch('/api/parse-doc', { method: 'POST', body: formData })
    if (!res.ok) {
      const err = await res.json()
      throw new Error(err.error || '文档解析失败')
    }
    return res.json()
  }

  // 在浏览器端把图片读成 base64 dataURL，随请求体传给后端。
  // Serverless（Vercel）文件系统只读，不能落盘，故不再走 /api/upload。
  const fileToDataURL = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(new Error(`读取图片失败：${file.name}`))
      reader.readAsDataURL(file)
    })

  const filesToDataURLs = async (files: File[]): Promise<string[]> => {
    if (files.length === 0) return []
    return Promise.all(files.map(fileToDataURL))
  }

  const handleDocUpload = async (files: File[]) => {
    if (files.length === 0) return
    try {
      const doc = await parseDocument(files[0])
      setProductDoc(doc)
    } catch (err) {
      setError(err instanceof Error ? err.message : '上传失败')
    }
  }

  const postJSON = async (url: string, payload: unknown) => {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.error || err.details || '请求失败')
    }
    return res.json()
  }

  // ── 分阶段生成 ──
  const handleGenerate = async () => {
    if (!productDoc) return setError('请上传产品资料文档')
    if (productImages.length === 0) return setError('请上传至少 1 张产品白底图')
    if (platforms.length === 0) return setError('请至少选择一个平台')

    setError('')
    setView('running')
    setAnalysis(null)
    setContentPlan(null)
    setVisualBrief(null)
    setPosterSet(null)
    setStage({ analyze: 'active', content: 'pending', visual: 'pending', posters: 'pending' })

    const dk = localStorage.getItem('deepseek_api_key') || ''
    const ok = localStorage.getItem('openai_api_key') || ''

    try {
      // 图片转 base64（在浏览器端完成，与第一阶段并行）
      const imagePromise = (async () => ({
        product: await filesToDataURLs(productImages),
        proof: await filesToDataURLs(proofImages),
        scene: [] as string[],
      }))()

      // 阶段1：商品营销诊断
      const r1 = await postJSON('/api/analyze', {
        productText: productDoc.text,
        instructions,
        deepseekKey: dk,
      })
      setAnalysis(r1.marketingAnalysis)
      setStage((s) => ({ ...s, analyze: 'done', content: 'active' }))

      // 阶段2：营销策略
      const r2 = await postJSON('/api/content-plan', {
        marketingAnalysis: r1.marketingAnalysis,
        instructions,
        deepseekKey: dk,
      })
      setContentPlan(r2.contentPlan)
      setStage((s) => ({ ...s, content: 'done', visual: 'active' }))

      // 阶段3：视觉设计
      const r3 = await postJSON('/api/visual-brief', {
        marketingAnalysis: r1.marketingAnalysis,
        contentPlan: r2.contentPlan,
        instructions,
        deepseekKey: dk,
      })
      setVisualBrief(r3.visualBrief)
      setStage((s) => ({ ...s, visual: 'done', posters: 'active' }))

      // 阶段4：平台海报 —— 逐张生成
      // 为适配 Serverless 函数超时（Vercel Hobby 单函数 ≤60s），把「一批 16 张」
      // 拆成「每张一个 /api/poster-one 请求」，浏览器端用并发池编排，逐张浮现。
      const images = await imagePromise
      const contentPlanData = r2.contentPlan as ContentPlan
      const nodes = contentPlanData.storyFlow

      // 展开成 (平台 × 页) 的任务列表，并预置空海报占位以便逐张填充
      const jobs: { platform: Platform; index: number }[] = []
      const initialPlatforms = (platforms as Platform[]).map((platform) => ({
        platform,
        posters: nodes.map((node, index) => {
          jobs.push({ platform, index })
          return {
            id: `${platform}-${node.pageType}-${index}`,
            pageType: node.pageType,
            title: node.title || node.pageType,
            imageUrl: '',
            width: 1024,
            height: 1536,
          } as Poster
        }),
      }))
      setPosterSet({ platforms: initialPlatforms })

      const genOne = async (job: { platform: Platform; index: number }) => {
        const resp = await postJSON('/api/poster-one', {
          platform: job.platform,
          index: job.index,
          marketingAnalysis: r1.marketingAnalysis,
          contentPlan: contentPlanData,
          visualBrief: r3.visualBrief,
          images,
          openaiKey: ok,
        }).catch(() => null)
        const poster: Poster | undefined = resp?.poster
        // 把结果写回对应平台/页；失败则保留空 imageUrl（PosterResultPanel 会降级为占位）
        setPosterSet((prev) => {
          if (!prev) return prev
          return {
            platforms: prev.platforms.map((p) =>
              p.platform !== job.platform
                ? p
                : {
                    ...p,
                    posters: p.posters.map((ps, i) => (i === job.index && poster ? poster : ps)),
                  },
            ),
          }
        })
      }

      // 浏览器端并发池：一次最多 3 个在途请求，兼顾速度与上游限流
      const POOL = 3
      let cursor = 0
      const workers = Array.from({ length: Math.min(POOL, jobs.length) }, async () => {
        while (cursor < jobs.length) {
          const job = jobs[cursor++]
          await genOne(job)
        }
      })
      await Promise.all(workers)

      setStage((s) => ({ ...s, posters: 'done' }))
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败，请重试')
      setStage((s) => {
        const next = { ...s }
        for (const k of Object.keys(next) as (keyof typeof next)[]) {
          if (next[k] === 'active') next[k] = 'error'
        }
        return next
      })
    }
  }

  const resetAll = () => {
    setView('input')
    setError('')
    setAnalysis(null)
    setContentPlan(null)
    setVisualBrief(null)
    setPosterSet(null)
  }

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Header */}
      <header className="border-b border-stone-200 bg-white sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-stone-900 flex items-center justify-center text-white text-lg font-bold">
              V
            </div>
            <div>
              <h1 className="text-lg font-bold text-stone-900">VibeLayout</h1>
              <p className="text-xs text-stone-400">AI 电商营销设计助手</p>
            </div>
          </div>
          {view === 'running' && (
            <button onClick={resetAll} className="text-sm text-stone-500 hover:text-stone-900 transition-colors">
              ← 重新开始
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="max-w-5xl mx-auto px-6 pt-6">
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">{error}</div>
        </div>
      )}

      {/* ════ 运行视图：分阶段浮现 ════ */}
      {view === 'running' && (
        <main className="max-w-5xl mx-auto px-6 py-8 space-y-6">
          <StageReveal
            stage={stage}
            analysis={analysis}
            contentPlan={contentPlan}
            visualBrief={visualBrief}
          />

          {posterSet && (
            <section className="animate-[fadeIn_0.5s_ease]">
              <h3 className="text-base font-bold text-stone-800 mb-4">④ 多平台营销物料</h3>
              <PosterResultPanel posterSet={posterSet} />
            </section>
          )}

          <style jsx>{`
            @keyframes fadeIn {
              from { opacity: 0; transform: translateY(12px); }
              to { opacity: 1; transform: translateY(0); }
            }
          `}</style>
        </main>
      )}

      {/* ════ 输入视图 ════ */}
      {view === 'input' && (
        <main className="max-w-3xl mx-auto px-6 py-10 space-y-8">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-stone-900">上传产品资料，AI 自动生成营销物料</h2>
            <p className="text-sm text-stone-500 mt-2">理解商品 → 制定策略 → 设计视觉 → 多平台成图，一站完成</p>
          </div>

          {/* API 配置 */}
          <section className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
            <button
              onClick={() => setApiConfigOpen(!apiConfigOpen)}
              className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-stone-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <Key size={18} className={hasDeepseekKey ? 'text-emerald-500' : 'text-amber-500'} />
                <div>
                  <h3 className="text-sm font-semibold text-stone-800">API 配置</h3>
                  <p className="text-xs text-stone-400">
                    {hasDeepseekKey ? '✅ DeepSeek 已配置' : '⚠️ 需要配置 DeepSeek API Key'}
                    {openaiKey ? ' · 生图 Key 已配置' : ''}
                  </p>
                </div>
              </div>
              {apiConfigOpen ? <ChevronUp size={18} className="text-stone-400" /> : <ChevronDown size={18} className="text-stone-400" />}
            </button>
            {apiConfigOpen && (
              <div className="px-6 pb-6 space-y-4 border-t border-stone-100">
                <div className="pt-4">
                  <label className="block text-sm font-medium text-stone-700 mb-2">
                    DeepSeek API Key <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showDeepseekKey ? 'text' : 'password'}
                      value={deepseekKey}
                      onChange={(e) => setDeepseekKey(e.target.value)}
                      placeholder="sk-xxxxxxxx"
                      className="w-full px-4 py-3 pr-10 rounded-xl border border-stone-200 bg-stone-50 focus:border-amber-500 outline-none text-sm font-mono"
                    />
                    <button type="button" onClick={() => setShowDeepseekKey(!showDeepseekKey)} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400">
                      {showDeepseekKey ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-2">
                    生图 API Key <span className="text-stone-400 font-normal">（可选，不填用占位图）</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showOpenaiKey ? 'text' : 'password'}
                      value={openaiKey}
                      onChange={(e) => setOpenaiKey(e.target.value)}
                      placeholder="sk-xxxxxxxx"
                      className="w-full px-4 py-3 pr-10 rounded-xl border border-stone-200 bg-stone-50 focus:border-amber-500 outline-none text-sm font-mono"
                    />
                    <button type="button" onClick={() => setShowOpenaiKey(!showOpenaiKey)} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400">
                      {showOpenaiKey ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <button onClick={saveApiKeys} className="px-6 py-2.5 bg-stone-900 text-white rounded-xl text-sm font-medium hover:bg-stone-800 transition-colors">
                  保存配置
                </button>
              </div>
            )}
          </section>

          {/* 1. 产品资料文档 */}
          <section className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-stone-900 text-white text-xs flex items-center justify-center font-bold">1</span>
              <h3 className="text-base font-bold text-stone-800">产品资料文档</h3>
              <span className="text-xs text-red-500">*</span>
            </div>
            <FileDropZone
              accept=".txt,.doc,.docx,.pdf"
              files={productDoc ? [{ name: productDoc.filename, size: 0 } as File] : []}
              onFilesAdd={handleDocUpload}
              onFileRemove={() => setProductDoc(null)}
              label="产品资料文档"
              description="一份文档涵盖：产品信息、卖点、用户痛点、品牌资料、竞品资料等（txt/doc/docx/pdf）"
              required
            />
            {productDoc && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 flex items-center gap-2">
                <Check size={16} className="text-emerald-600" />
                <span className="text-sm text-emerald-700">已解析：{productDoc.text.length} 字符</span>
              </div>
            )}
          </section>

          {/* 2. 图片素材 */}
          <section className="bg-white rounded-2xl border border-stone-200 p-6 space-y-6">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-stone-900 text-white text-xs flex items-center justify-center font-bold">2</span>
              <h3 className="text-base font-bold text-stone-800">图片素材</h3>
              <span className="text-xs text-red-500">*</span>
            </div>
            <FileDropZone
              accept="image/png,image/jpeg,image/jpg,image/webp"
              multiple
              files={productImages}
              onFilesAdd={(files) => setProductImages((prev) => [...prev, ...files].slice(0, 10))}
              onFileRemove={(i) => setProductImages((prev) => prev.filter((_, idx) => idx !== i))}
              label="产品白底图"
              description="1-10 张，产品主体完整，正面/侧面/细节皆可"
              required
            />
            <FileDropZone
              accept="image/png,image/jpeg,image/jpg,image/webp"
              multiple
              files={proofImages}
              onFilesAdd={(files) => setProofImages((prev) => [...prev, ...files])}
              onFileRemove={(i) => setProofImages((prev) => prev.filter((_, idx) => idx !== i))}
              label="卖点证明素材图"
              description="专利、质检报告、资质认证、销量数据等（可选）"
            />
          </section>

          {/* 3. 拓展指令 */}
          <section className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-stone-900 text-white text-xs flex items-center justify-center font-bold">3</span>
              <h3 className="text-base font-bold text-stone-800">拓展指令</h3>
              <span className="text-xs text-stone-400">可选</span>
            </div>
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="例如：风格偏好极简科技风；约束：禁止使用红色；禁忌：禁止夸大宣传..."
              rows={4}
              className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-stone-50 focus:border-amber-500 outline-none text-sm resize-y"
            />
          </section>

          {/* 4. 平台选择 */}
          <section className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-stone-900 text-white text-xs flex items-center justify-center font-bold">4</span>
              <h3 className="text-base font-bold text-stone-800">输出平台</h3>
            </div>
            <div className="flex gap-3">
              {PLATFORM_OPTIONS.map((p) => (
                <button
                  key={p.key}
                  onClick={() =>
                    setPlatforms((prev) => (prev.includes(p.key) ? prev.filter((x) => x !== p.key) : [...prev, p.key]))
                  }
                  className={`flex-1 p-4 rounded-xl border text-left transition-all ${
                    platforms.includes(p.key) ? 'border-amber-500 bg-amber-50' : 'border-stone-200 hover:border-stone-300'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <div className={`w-4 h-4 rounded border flex items-center justify-center ${platforms.includes(p.key) ? 'bg-amber-500 border-amber-500' : 'border-stone-300'}`}>
                      {platforms.includes(p.key) && <Check size={12} className="text-white" />}
                    </div>
                    <span className="text-sm font-semibold text-stone-800">{p.label}</span>
                  </div>
                  <p className="text-xs text-stone-400 ml-6">{p.desc}</p>
                </button>
              ))}
            </div>
          </section>

          {/* 提交 */}
          <div className="sticky bottom-6 bg-white/90 backdrop-blur-sm rounded-2xl border border-stone-200 p-4 shadow-lg">
            {!hasDeepseekKey && (
              <div className="mb-3 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5 text-sm text-amber-700 flex items-center gap-2">
                <Key size={14} />
                <span>请先配置 DeepSeek API Key</span>
                <button onClick={() => setApiConfigOpen(true)} className="text-amber-800 underline font-medium ml-auto">去配置</button>
              </div>
            )}
            <button
              onClick={handleGenerate}
              disabled={!productDoc || productImages.length === 0 || platforms.length === 0 || !hasDeepseekKey}
              className="w-full py-4 bg-stone-900 text-white rounded-xl text-base font-medium hover:bg-stone-800 disabled:opacity-40 transition-colors flex items-center justify-center gap-2"
            >
              <Sparkles size={20} /> 开始 AI 生成
            </button>
            <p className="text-center text-xs text-stone-400 mt-2">
              生成过程约需 30-60 秒，结果会逐步浮现
              {!openaiKey && ' · 未配置生图 Key，将使用占位图'}
            </p>
          </div>
        </main>
      )}
    </div>
  )
}
