'use client'

import type { MarketingAnalysis } from '@/lib/types/marketing'
import type { ContentPlan } from '@/lib/types/contentPlan'
import type { VisualBrief } from '@/lib/types/visualBrief'
import { Check, Loader2, Circle } from 'lucide-react'

type StageStatus = 'pending' | 'active' | 'done' | 'error'

interface Props {
  stage: { analyze: StageStatus; content: StageStatus; visual: StageStatus; posters: StageStatus }
  analysis: MarketingAnalysis | null
  contentPlan: ContentPlan | null
  visualBrief: VisualBrief | null
}

function StageHeader({ status, index, title }: { status: StageStatus; index: number; title: string }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div
        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
          status === 'done'
            ? 'bg-emerald-500 text-white'
            : status === 'active'
            ? 'bg-amber-500 text-white'
            : status === 'error'
            ? 'bg-red-500 text-white'
            : 'bg-stone-200 text-stone-400'
        }`}
      >
        {status === 'done' ? (
          <Check size={15} />
        ) : status === 'active' ? (
          <Loader2 size={15} className="animate-spin" />
        ) : (
          <span className="text-xs font-bold">{index}</span>
        )}
      </div>
      <h3 className="text-base font-bold text-stone-800">{title}</h3>
      {status === 'active' && <span className="text-xs text-amber-600 animate-pulse">AI 处理中...</span>}
    </div>
  )
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-6 animate-[fadeIn_0.5s_ease]">
      {children}
      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-xs px-3 py-1 rounded-full bg-stone-50 border border-stone-200 text-stone-600">{children}</span>
  )
}

/** 占位骨架（阶段进行中尚无数据时） */
function Skeleton() {
  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-3">
      <div className="h-4 w-1/3 bg-stone-100 rounded animate-pulse" />
      <div className="h-3 w-2/3 bg-stone-100 rounded animate-pulse" />
      <div className="h-3 w-1/2 bg-stone-100 rounded animate-pulse" />
    </div>
  )
}

export default function StageReveal({ stage, analysis, contentPlan, visualBrief }: Props) {
  return (
    <div className="space-y-6">
      {/* 阶段1：商品营销诊断 */}
      <div>
        <StageHeader status={stage.analyze} index={1} title="商品营销诊断" />
        {analysis ? (
          <Card>
            <p className="text-lg font-semibold text-stone-900 mb-3">{analysis.productPositioning.oneLiner}</p>
            <div className="flex flex-wrap gap-2 mb-3">
              {analysis.productPositioning.targetUsers.map((u) => <Tag key={u}>👤 {u}</Tag>)}
              {analysis.productPositioning.scenarios.map((s) => <Tag key={s}>📍 {s}</Tag>)}
            </div>
            {analysis.coreSellingPoints.length > 0 && (
              <div className="space-y-2 mt-4">
                <p className="text-xs text-stone-400">核心卖点</p>
                {analysis.coreSellingPoints.map((sp, i) => (
                  <div key={i} className="flex items-center gap-2 bg-stone-50 rounded-lg px-3 py-2">
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-700">{sp.level}级</span>
                    <span className="text-sm font-medium text-stone-800">{sp.name}</span>
                    <span className="text-xs text-stone-400 ml-auto truncate max-w-[45%]">{sp.userValue}</span>
                  </div>
                ))}
              </div>
            )}
            <p className="text-xs text-stone-400 mt-3">
              价格带：{analysis.productPositioning.priceTier} · 基调：{analysis.productPositioning.tone}
            </p>
          </Card>
        ) : stage.analyze === 'active' ? (
          <Skeleton />
        ) : null}
      </div>

      {/* 阶段2：营销策略 */}
      {stage.content !== 'pending' && (
        <div>
          <StageHeader status={stage.content} index={2} title="AI 营销策略 ContentPlan" />
          {contentPlan ? (
            <Card>
              <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 mb-4">
                <p className="text-xs text-amber-600 mb-1">核心传播主张</p>
                <p className="text-base font-semibold text-stone-900">{contentPlan.coreMessage}</p>
              </div>
              <p className="text-sm text-stone-700 mb-4">{contentPlan.storyLine}</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-stone-50 rounded-lg p-3">
                  <p className="text-xs font-semibold text-rose-500 mb-1">小红书策略</p>
                  <p className="text-xs text-stone-600">{contentPlan.xhsStrategy?.contentAngle}</p>
                </div>
                <div className="bg-stone-50 rounded-lg p-3">
                  <p className="text-xs font-semibold text-emerald-600 mb-1">公众号策略</p>
                  <p className="text-xs text-stone-600">{contentPlan.wechatStrategy?.articleAngle}</p>
                </div>
              </div>
            </Card>
          ) : (
            <Skeleton />
          )}
        </div>
      )}

      {/* 阶段3：视觉设计 */}
      {stage.visual !== 'pending' && (
        <div>
          <StageHeader status={stage.visual} index={3} title="AI 视觉设计 VisualBrief" />
          {visualBrief ? (
            <Card>
              <div className="grid grid-cols-2 gap-3 text-sm mb-4">
                <div><span className="text-stone-400">风格：</span>{visualBrief.style}</div>
                <div><span className="text-stone-400">色彩：</span>{visualBrief.color}</div>
                <div><span className="text-stone-400">光影：</span>{visualBrief.lighting}</div>
                <div><span className="text-stone-400">氛围：</span>{visualBrief.atmosphere}</div>
              </div>
              {visualBrief.pages?.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs text-stone-400">各页视觉方案（场景已差异化）</p>
                  {visualBrief.pages.map((pv, i) => (
                    <div key={i} className="flex items-start gap-2 bg-stone-50 rounded-lg px-3 py-2">
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-stone-200 text-stone-600 shrink-0">{pv.pageType}</span>
                      <span className="text-xs text-stone-600">{pv.scene}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          ) : (
            <Skeleton />
          )}
        </div>
      )}

      {/* 阶段4：海报生成中提示 */}
      {stage.posters === 'active' && (
        <div>
          <StageHeader status="active" index={4} title="多平台营销物料" />
          <div className="grid grid-cols-3 gap-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="aspect-[3/4] rounded-xl bg-stone-100 overflow-hidden relative">
                <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.6s_infinite] bg-gradient-to-r from-transparent via-white/60 to-transparent" />
              </div>
            ))}
          </div>
          <p className="text-xs text-stone-400 mt-3 flex items-center gap-1">
            <Circle size={8} className="fill-amber-400 text-amber-400 animate-pulse" />
            正在生成带文字的成品海报，单张约 50-70 秒...
          </p>
          <style jsx>{`
            @keyframes shimmer {
              100% { transform: translateX(100%); }
            }
          `}</style>
        </div>
      )}
    </div>
  )
}
