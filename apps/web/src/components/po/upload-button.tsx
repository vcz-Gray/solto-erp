'use client'

/**
 * PO 수동 업로드 버튼 — 클릭 또는 드래그&드롭
 * 검증: MIME 타입 + 50MB 제한
 * 업로드 후 자동 파싱 트리거 (서버에서)
 */

import { useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Upload, Loader2 } from 'lucide-react'
import { Button } from '@solto/ui'
import { uploadPoFile } from '@/actions/po'
import { useT } from '@/i18n/use-t'

const ACCEPT = '.pdf,.xls,.xlsx,.xlsm,.csv,.jpg,.jpeg,.png,.webp,.eml'
const MAX_SIZE = 50 * 1024 * 1024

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
  const qc = useQueryClient()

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
    onSuccess: ({ success, failed }) => {
      if (success > 0) {
        toast.success(t('upload_done', `Uploaded ${success} file(s). Parsing started.`))
      }
      qc.invalidateQueries({ queryKey: ['po-files'] })
      qc.invalidateQueries({ queryKey: ['po-counts'] })
    },
  })

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return
    const arr = Array.from(files)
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
      <Button type="button" onClick={() => inputRef.current?.click()} disabled={isLoading}>
        {isLoading ? <Loader2 className="animate-spin" /> : <Upload />}
        {isLoading ? t('uploading', 'Uploading...') : t('upload', 'Upload PO')}
      </Button>
    </div>
  )
}
