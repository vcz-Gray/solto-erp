'use client'

/**
 * 트라이얼 사이드 패널 — D09e §5.3
 * 우측 패널: 헤더 / events 타임라인 / 코멘트 스레드
 */

import { useEffect, useState } from 'react'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { Button } from '@solto/ui'
import { useT } from '@/i18n/use-t'
import { formatDate } from '@solto/shared'
import { toast } from 'sonner'
import {
  getTrialEvents,
  getTrialComments,
  addTrialComment,
  toggleCommentReaction,
  resolveComment,
} from '@/actions/dev-quality'
import { Heart, CheckCircle2, X } from 'lucide-react'
import { MkCommentAiSection } from '@/components/trials/mk-comment-ai'

interface Trial {
  trial_id: number
  brand: string
  season: string
  status_color: string | null
  division: string | null
  swatch_image_url: string | null
  items?: { common_name: string | null } | null
  color_variants?: { color_name_en: string | null; pantone_code: string | null } | null
}

interface Props {
  trial: Trial | null
  onClose: () => void
}

const STATUS_BG: Record<string, string> = {
  DROP_HOLD: 'bg-red-50 text-red-700',
  PENDING_TRIAL: 'bg-purple-50 text-purple-700',
  SENT_OUT: 'bg-yellow-50 text-yellow-700',
  APPROVED: 'bg-green-50 text-green-700',
}

export function TrialSidePanel({ trial, onClose }: Props) {
  const t = useT('trials')
  const qc = useQueryClient()
  const [commentBody, setCommentBody] = useState('')

  const eventsQ = useQuery({
    queryKey: ['trial-events', trial?.trial_id],
    queryFn: async () => {
      if (!trial) return []
      const r = await getTrialEvents({ trial_id: trial.trial_id })
      return Array.isArray(r) ? r : []
    },
    enabled: !!trial,
  })

  const commentsQ = useQuery({
    queryKey: ['trial-comments', trial?.trial_id],
    queryFn: async () => {
      if (!trial) return []
      const r = await getTrialComments({ trial_id: trial.trial_id })
      return Array.isArray(r) ? r : []
    },
    enabled: !!trial,
  })

  const addCommentMut = useMutation({
    mutationFn: async (body: string) => {
      if (!trial) return
      return addTrialComment({ trial_id: trial.trial_id, body })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trial-comments', trial?.trial_id] })
      setCommentBody('')
      toast.success(t('comment_added', '코멘트 등록'))
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const reactMut = useMutation({
    mutationFn: ({ commentId }: { commentId: number }) =>
      toggleCommentReaction({ comment_id: commentId, emoji: 'like' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['trial-comments', trial?.trial_id] }),
  })

  const resolveMut = useMutation({
    mutationFn: ({ commentId, resolved }: { commentId: number; resolved: boolean }) =>
      resolveComment({ comment_id: commentId, resolved }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['trial-comments', trial?.trial_id] }),
  })

  useEffect(() => {
    if (!trial) setCommentBody('')
  }, [trial])

  if (!trial) return null

  const statusBg = STATUS_BG[trial.status_color ?? ''] ?? 'bg-gray-100 text-gray-700'

  return (
    <aside className="fixed inset-y-0 right-0 w-[460px] bg-card border-l shadow-xl z-40 flex flex-col">
      <header className="flex items-start justify-between p-4 border-b gap-2">
        <div className="flex-1 min-w-0">
          {trial.swatch_image_url && (
            <img
              src={trial.swatch_image_url}
              alt="swatch"
              className="size-12 rounded border float-right ml-2"
            />
          )}
          <p className="text-sm font-semibold truncate">{trial.items?.common_name ?? '-'}</p>
          <p className="text-xs text-muted-foreground truncate">
            {trial.color_variants?.color_name_en ?? '-'}
            {trial.color_variants?.pantone_code && (
              <span className="ml-1 font-mono">#{trial.color_variants.pantone_code}</span>
            )}
          </p>
          <div className="flex flex-wrap gap-1.5 mt-2">
            <span className={`text-xs px-2 py-0.5 rounded ${statusBg}`}>
              {trial.status_color ?? '-'}
            </span>
            <span className="text-xs px-2 py-0.5 rounded bg-blue-50 text-blue-700">
              {trial.brand} {trial.season}
            </span>
            {trial.division && (
              <span className="text-xs px-2 py-0.5 rounded bg-gray-100 text-gray-700">
                {trial.division}
              </span>
            )}
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="size-4" />
        </Button>
      </header>

      <div className="flex-1 overflow-y-auto">
        {/* MK Comment AI — INT-005 #2 */}
        <MkCommentAiSection trialId={trial.trial_id} />

        {/* 타임라인 */}
        <section className="p-4 border-b">
          <h4 className="text-xs font-semibold mb-3">
            {t('timeline', '트라이얼 타임라인')} ({eventsQ.data?.length ?? 0})
          </h4>
          {eventsQ.isLoading ? (
            <p className="text-xs text-muted-foreground">{t('loading', 'Loading...')}</p>
          ) : !eventsQ.data?.length ? (
            <p className="text-xs text-muted-foreground">{t('no_events', '이벤트 없음')}</p>
          ) : (
            <ol className="relative border-l-2 border-gray-200 ml-2 space-y-3">
              {eventsQ.data.map((ev: { event_id: number; event_date: string | null; event_type: string | null; trial_no: number | null; options: string | null; destination: string | null; notes_en: string | null; notes_ko: string | null }) => (
                <li key={ev.event_id} className="pl-4 ml-2 relative">
                  <span className="absolute -left-[7px] top-1 size-3 rounded-full bg-primary border-2 border-background" />
                  <p className="text-xs font-mono text-muted-foreground">
                    {ev.event_date ? formatDate(ev.event_date) : '-'}
                  </p>
                  <p className="text-xs font-medium">
                    {ev.event_type}
                    {ev.trial_no ? ` · ${ev.trial_no}회차` : ''}
                    {ev.options ? ` · ${ev.options}` : ''}
                  </p>
                  {ev.destination && (
                    <p className="text-xs text-muted-foreground">→ {ev.destination}</p>
                  )}
                  {ev.notes_en && <p className="text-xs mt-1">{ev.notes_en}</p>}
                  {ev.notes_ko && <p className="text-xs mt-1 text-muted-foreground">{ev.notes_ko}</p>}
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* 코멘트 스레드 */}
        <section className="p-4">
          <h4 className="text-xs font-semibold mb-3">
            {t('comments', '내부 코멘트')} ({commentsQ.data?.length ?? 0})
          </h4>
          {commentsQ.isLoading ? (
            <p className="text-xs text-muted-foreground">{t('loading', 'Loading...')}</p>
          ) : (
            <div className="space-y-3">
              {(commentsQ.data ?? []).map(
                (c: {
                  comment_id: number
                  parent_id: number | null
                  body: string
                  reactions: Record<string, string[]> | null
                  resolved: boolean | null
                  created_at: string | null
                  user_profiles?: { display_name: string | null; avatar_url: string | null } | null
                }) => {
                  const likes = c.reactions?.['like']?.length ?? 0
                  return (
                    <div
                      key={c.comment_id}
                      className={`rounded-md border p-2.5 text-xs space-y-1 ${
                        c.parent_id ? 'ml-6' : ''
                      } ${c.resolved ? 'opacity-60' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold truncate">
                          {c.user_profiles?.display_name ?? '-'}
                        </span>
                        <span className="text-muted-foreground font-mono">
                          {c.created_at ? formatDate(c.created_at) : ''}
                        </span>
                      </div>
                      <p className={c.resolved ? 'line-through' : ''}>{c.body}</p>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          className="text-muted-foreground hover:text-red-600 inline-flex items-center gap-1"
                          onClick={() => reactMut.mutate({ commentId: c.comment_id })}
                        >
                          <Heart className="size-3" />
                          {likes > 0 && <span>{likes}</span>}
                        </button>
                        <button
                          type="button"
                          className="text-muted-foreground hover:text-green-600 inline-flex items-center gap-1"
                          onClick={() =>
                            resolveMut.mutate({ commentId: c.comment_id, resolved: !c.resolved })
                          }
                        >
                          <CheckCircle2 className="size-3" />
                          <span>{c.resolved ? t('reopen', '재개') : t('resolve', '해결')}</span>
                        </button>
                      </div>
                    </div>
                  )
                },
              )}
            </div>
          )}
        </section>
      </div>

      <footer className="border-t p-3 space-y-2">
        <textarea
          value={commentBody}
          onChange={(e) => setCommentBody(e.target.value)}
          placeholder={t('comment_placeholder', '코멘트 작성...')}
          className="erp-input w-full min-h-[60px] py-2 text-xs"
        />
        <div className="flex justify-end">
          <Button
            size="sm"
            onClick={() => commentBody.trim() && addCommentMut.mutate(commentBody.trim())}
            disabled={!commentBody.trim() || addCommentMut.isPending}
          >
            {addCommentMut.isPending ? t('sending', '전송 중...') : t('add_comment', '코멘트 추가')}
          </Button>
        </div>
      </footer>
    </aside>
  )
}
