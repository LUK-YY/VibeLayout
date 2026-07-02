'use client'

import { useCallback } from 'react'
import { Upload, X } from 'lucide-react'

interface Props {
  accept?: string
  multiple?: boolean
  files: File[]
  onFilesAdd: (files: File[]) => void
  onFileRemove: (index: number) => void
  label: string
  description?: string
  required?: boolean
}

export default function FileDropZone({
  accept,
  multiple = false,
  files,
  onFilesAdd,
  onFileRemove,
  label,
  description,
  required,
}: Props) {
  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      const dropped = Array.from(e.dataTransfer.files)
      if (dropped.length > 0) {
        onFilesAdd(multiple ? dropped : [dropped[0]])
      }
    },
    [multiple, onFilesAdd]
  )

  const handleInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selected = Array.from(e.target.files || [])
      if (selected.length > 0) {
        onFilesAdd(multiple ? selected : [selected[0]])
      }
      e.target.value = ''
    },
    [multiple, onFilesAdd]
  )

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <label className="text-sm font-medium text-stone-700">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      </div>

      {description && <p className="text-xs text-stone-400">{description}</p>}

      {/* Drop zone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className="border-2 border-dashed border-stone-200 rounded-xl p-6 text-center hover:border-amber-400 hover:bg-amber-50/30 transition-colors cursor-pointer"
        onClick={() => document.getElementById(`file-input-${label}`)?.click()}
      >
        <Upload size={28} className="mx-auto text-stone-300 mb-2" />
        <p className="text-sm text-stone-500">拖拽文件到此处，或点击上传</p>
        <p className="text-xs text-stone-400 mt-1">
          {accept ? accept.split(',').join('、') : '支持多种格式'}
        </p>
        <input
          id={`file-input-${label}`}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={handleInput}
        />
      </div>

      {/* File list */}
      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((file, i) => (
            <div
              key={`${file.name}-${i}`}
              className="flex items-center gap-3 bg-stone-50 rounded-lg px-3 py-2"
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm text-stone-700 truncate">{file.name}</p>
                <p className="text-xs text-stone-400">{formatSize(file.size)}</p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onFileRemove(i)
                }}
                className="p-1 text-stone-400 hover:text-red-500 transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
