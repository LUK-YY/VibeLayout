'use client'

import { useState, useRef } from 'react'
import type { PosterSet } from '@/lib/types/poster'
import type { Platform } from '@/lib/types/layout'
import { Download, ImageOff } from 'lucide-react'
import { toPng } from 'html-to-image'

interface Props {
  posterSet: PosterSet
}

const PLATFORM_LABELS: Record<Platform, string> = {
  xiaohongshu: '小红书',
  weixin: '微信公众号',
}

export default function PosterResultPanel({ posterSet }: Props) {
  const available = posterSet.platforms.map((p) => p.platform)
  const [selected, setSelected] = useState<Platform>(available[0] || 'xiaohongshu')
  const stackRef = useRef<HTMLDivElement>(null)

  const current = posterSet.platforms.find((p) => p.platform === selected)
  const isXHS = selected === 'xiaohongshu'

  const downloadOne = (url: string, name: string) => {
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.target = '_blank'
    a.click()
  }

  const downloadLong = async () => {
    if (!stackRef.current) return
    const dataUrl = await toPng(stackRef.current, { quality: 0.95, pixelRatio: 2 })
    downloadOne(dataUrl, `${PLATFORM_LABELS[selected]}-长图.png`)
  }

  return (
    <div className="space-y-6">
      {/* Platform tabs */}
      <div className="flex items-center justify-center gap-2">
        {posterSet.platforms.map((p) => (
          <button
            key={p.platform}
            onClick={() => setSelected(p.platform)}
            className={`px-6 py-2.5 rounded-xl text-sm font-medium transition-all ${
              selected === p.platform
                ? 'bg-stone-900 text-white'
                : 'bg-white border border-stone-200 text-stone-500 hover:bg-stone-50'
            }`}
          >
            {PLATFORM_LABELS[p.platform]}
            <span className="ml-2 text-xs opacity-60">{p.posters.length}页</span>
          </button>
        ))}
      </div>

      {!current ? (
        <div className="text-center text-stone-400 py-12">未找到对应平台内容</div>
      ) : isXHS ? (
        // 小红书：3:4 卡片网格
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {current.posters.map((poster) => (
            <div key={poster.id} className="group relative rounded-xl overflow-hidden bg-stone-100 shadow-sm">
              <div className="aspect-[3/4] flex items-center justify-center">
                {poster.imageUrl ? (
                  <img src={poster.imageUrl} alt={poster.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-stone-400">
                    <ImageOff size={24} />
                    <span className="text-xs px-2 text-center">{poster.title}</span>
                  </div>
                )}
              </div>
              {poster.imageUrl && (
                <button
                  onClick={() => downloadOne(poster.imageUrl, `小红书-${poster.title}.png`)}
                  className="absolute top-2 right-2 p-2 rounded-lg bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Download size={14} />
                </button>
              )}
              <div className="px-2 py-1.5 text-xs text-stone-500 truncate">{poster.title}</div>
            </div>
          ))}
        </div>
      ) : (
        // 公众号：纵向拼接长图
        <div className="space-y-4">
          <div ref={stackRef} className="max-w-md mx-auto bg-white">
            {current.posters.map((poster) => (
              <div key={poster.id} className="w-full bg-stone-100">
                {poster.imageUrl ? (
                  <img src={poster.imageUrl} alt={poster.title} className="w-full block" />
                ) : (
                  <div className="aspect-[3/4] flex flex-col items-center justify-center gap-2 text-stone-400">
                    <ImageOff size={24} />
                    <span className="text-xs">{poster.title}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
          <button
            onClick={downloadLong}
            className="w-full max-w-md mx-auto py-3 bg-stone-900 text-white rounded-xl text-sm font-medium hover:bg-stone-800 transition-colors flex items-center justify-center gap-2"
          >
            <Download size={16} /> 下载公众号长图
          </button>
        </div>
      )}
    </div>
  )
}
