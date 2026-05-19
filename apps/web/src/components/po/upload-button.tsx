'use client'

/**
 * PO 수동 업로드 버튼 — 클릭 또는 드래그&드롭
 * 검증: MIME 타입 + 50MB 제한
 * 업로드 후 자동 파싱 트리거 (서버에서)
 */

import { useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Upload, Loader2 } from 'lucide-react'
import { Button } from '@solto/ui'
import { uploadPoFile } from '@/actions/po'
import { useT } from '@/i18n/use-t'

const ACCEPT = '.pdf,.xls,.xlsx,.xlsm,.csv,.jpg,.jpeg,.png,.webp,.eml'
const MAX_SIZE = 50 * 1024 * 1024
const AUTO_PARSE_KEY = 'solto.po.auto-parse'

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const r = reader.result
      if (typeof r === 'string') {
        // dataURL → base64 부분만
        const idx = r.indexOf(',')
        resolve(idx >= 0 ? r.slice(idx + 1) : r)
      } else reject(new Error('FileReader result not string'))
    }
    reader.onerror = () => reject(reader.error ?? new Error('FileReader error'))
    reader.readAsDataURL(file)
  })
}

export function PoUploadButton() {
  const t = useT('po')
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [autoParse, setAutoParse] = useState(true)
  const qc = useQueryClient()

  useEffect(() => {
    const saved = localStorage.getItem(AUTO_PARSE_KEY)
    if (saved === '0') setAutoParse(false)
  }, [])

  const toggleAutoParse = (checked: boolean) => {
    setAutoParse(checked)
    localStorage.setItem(AUTO_PARSE_KEY, checked ? '1' : '0')
  }

  const uploadMutation = useMutation({
    mutationFn: async (files: File[]) => {
      let success = 0
      let failed = 0
      for (const f of files) {
        if (f.size > MAX_SIZE) {
          toast.error(t('upload_too_large', `${f.name}: file exceeds 50MB`))
          failed++
          continue
        }
        const b64 = await fileToBase64(f)
        const res = await uploadPoFile({
          filename: f.name,
          mimeType: f.type || 'application/octet-stream',
          sizeBytes: f.size,
          contentBase64: b64,
          autoParse,
        })
        if (!res.success) {
          toast.error(`${f.name}: ${res.error.message}`)
          failed++
        } else {
          success++
        }
      }
      return { success, failed }
    },
    onSuccess: async ({ success }) => {
      if (success > 0) {
        toast.success(
          autoParse
            ? t('upload_done', `Uploaded ${success} file(s). Analysis started.`)
            : t('upload_done_manual_parse', `Uploaded ${success} file(s). Analysis paused.`),
        )
      }
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['po-files'], refetchType: 'active' }),
        qc.invalidateQueries({ queryKey: ['po-counts'], refetchType: 'active' }),
      ])
      await Promise.all([
        qc.refetchQueries({ queryKey: ['po-files'], type: 'active' }),
        qc.refetchQueries({ queryKey: ['po-counts'], type: 'active' }),
      ])
    },
  })

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return
    const arr = Array.from(files)
    if (inputRef.current) inputRef.current.value = ''
    uploadMutation.mutate(arr)
  }

  const isLoading = uploadMutation.isPending

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setIsDragging(true)
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setIsDragging(false)
        handleFiles(e.dataTransfer.files)
      }}
      className={isDragging ? 'ring-2 ring-primary rounded-md' : ''}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" onClick={() => inputRef.current?.click()} disabled={isLoading}>
          {isLoading ? <Loader2 className="animate-spin" /> : <Upload />}
          {isLoading ? t('uploading', 'Uploading...') : t('upload', 'Upload PO')}
        </Button>
        <label className="inline-flex h-9 items-center gap-2 rounded-md border bg-background px-3 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={autoParse}
            onChange={(e) => toggleAutoParse(e.target.checked)}
            disabled={isLoading}
            className="h-3.5 w-3.5 accent-primary"
          />
          <span className="whitespace-nowrap">{t('auto_parse', 'Auto AI analysis')}</span>
        </label>
      </div>
    </div>
  )
}
