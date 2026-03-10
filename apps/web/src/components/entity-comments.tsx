'use client';

import { useEffect, useState, useCallback } from 'react';
import { Button } from '@solto/ui/components/ui/button';
import { Badge } from '@solto/ui/components/ui/badge';
import { ConfirmDialog } from '@/components/confirm-dialog';

function Avatar({ className, children }: { className?: string; children: React.ReactNode }) {
    return (
        <div className={`relative flex shrink-0 overflow-hidden rounded-full ${className || ''}`}>
            {children}
        </div>
    );
}
function AvatarFallback({
    className,
    children,
}: {
    className?: string;
    children: React.ReactNode;
}) {
    return (
        <div
            className={`flex h-full w-full items-center justify-center rounded-full bg-muted ${className || ''}`}
        >
            {children}
        </div>
    );
}
import { createClient } from '@solto/supabase/client';
import { toast } from 'sonner';
import { Send, Pin, Trash2, Reply, MessageSquare, Bell, BellOff } from 'lucide-react';

interface Comment {
    id: string;
    entity_type: string;
    entity_id: string;
    user_id: string;
    content: string;
    parent_id: string | null;
    mentions: string[];
    pinned: boolean;
    created_at: string;
    user_profiles?: { full_name: string; avatar_url: string | null };
    replies?: Comment[];
}

interface EntityCommentsProps {
    entityType: string;
    entityId: string;
}

export function EntityComments({ entityType, entityId }: EntityCommentsProps) {
    const [comments, setComments] = useState<Comment[]>([]);
    const [newComment, setNewComment] = useState('');
    const [replyTo, setReplyTo] = useState<string | null>(null);
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [subscribed, setSubscribed] = useState(false);
    const supabase = createClient();

    const load = useCallback(async () => {
        const { data } = await supabase
            .from('entity_comments')
            .select('*, user_profiles(full_name, avatar_url)')
            .eq('entity_type', entityType)
            .eq('entity_id', entityId)
            .is('deleted_at', null)
            .order('created_at', { ascending: true });
        const all = (data || []) as unknown as Comment[];
        // 스레드 구조화
        const roots = all.filter((c) => !c.parent_id);
        for (const root of roots) {
            root.replies = all.filter((c) => c.parent_id === root.id);
        }
        setComments(roots);
    }, [supabase, entityType, entityId]);

    // SPEC-11 Task 9.5: 구독 상태 로드
    const loadSubscription = useCallback(async () => {
        const {
            data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;
        const { data } = await supabase
            .from('comment_subscriptions')
            .select('id')
            .eq('entity_type', entityType)
            .eq('entity_id', entityId)
            .eq('user_id', user.id)
            .limit(1);
        setSubscribed((data || []).length > 0);
    }, [supabase, entityType, entityId]);

    useEffect(() => {
        load();
        loadSubscription();
    }, [load, loadSubscription]);

    const toggleSubscription = async () => {
        const {
            data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;
        if (subscribed) {
            await supabase
                .from('comment_subscriptions')
                .delete()
                .eq('entity_type', entityType)
                .eq('entity_id', entityId)
                .eq('user_id', user.id);
            setSubscribed(false);
            toast('구독 해제됨');
        } else {
            await supabase.from('comment_subscriptions').insert({
                entity_type: entityType,
                entity_id: entityId,
                user_id: user.id,
            });
            setSubscribed(true);
            toast('구독 설정됨 — 새 코멘트 시 알림을 받습니다');
        }
    };

    const handleSubmit = async () => {
        if (!newComment.trim()) return;
        setSubmitting(true);
        const {
            data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
            toast.error('로그인 필요');
            setSubmitting(false);
            return;
        }
        // @멘션 추출
        const mentions = (newComment.match(/@(\w+)/g) || []).map((m) => m.slice(1));
        const { error } = await supabase.from('entity_comments').insert({
            entity_type: entityType,
            entity_id: entityId,
            user_id: user.id,
            content: newComment,
            parent_id: replyTo,
            mentions,
        });
        if (error) toast.error('작성 실패');
        else {
            setNewComment('');
            setReplyTo(null);
            load();
        }
        setSubmitting(false);
    };

    const handleDelete = async () => {
        if (!deleteId) return;
        await supabase
            .from('entity_comments')
            .update({ deleted_at: new Date().toISOString() })
            .eq('id', deleteId);
        setDeleteId(null);
        load();
    };

    const togglePin = async (id: string, pinned: boolean) => {
        await supabase.from('entity_comments').update({ pinned: !pinned }).eq('id', id);
        load();
    };

    const renderComment = (c: Comment, isReply = false) => (
        <div key={c.id} className={`flex gap-3 ${isReply ? 'ml-10 mt-2' : 'mt-3'}`}>
            <Avatar className="h-8 w-8 shrink-0">
                <AvatarFallback className="text-xs">
                    {(c.user_profiles?.full_name || '?')[0]}
                </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">
                        {c.user_profiles?.full_name || '알 수 없음'}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                        {new Date(c.created_at).toLocaleString('ko-KR')}
                    </span>
                    {c.pinned && (
                        <Badge variant="secondary" className="text-[10px]">
                            <Pin className="h-2 w-2 mr-0.5" />
                            고정
                        </Badge>
                    )}
                </div>
                <p className="text-sm mt-1 whitespace-pre-wrap">{c.content}</p>
                <div className="flex gap-1 mt-1">
                    {!isReply && (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 text-xs"
                            onClick={() => setReplyTo(c.id)}
                        >
                            <Reply className="h-3 w-3 mr-1" />
                            답글
                        </Button>
                    )}
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 text-xs"
                        onClick={() => togglePin(c.id, c.pinned)}
                    >
                        <Pin className="h-3 w-3" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 text-xs text-red-500"
                        onClick={() => setDeleteId(c.id)}
                    >
                        <Trash2 className="h-3 w-3" />
                    </Button>
                </div>
                {c.replies?.map((r) => renderComment(r, true))}
            </div>
        </div>
    );

    return (
        <div className="space-y-3">
            <h3 className="text-sm font-medium flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                코멘트 ({comments.length})
            </h3>

            {/* SPEC-11 Task 9.4: 핀 고정 메모 (상단 표시) */}
            {comments.filter((c) => c.pinned).length > 0 && (
                <div className="border rounded-lg p-2 bg-yellow-50 dark:bg-yellow-950/20 space-y-2">
                    <div className="flex items-center gap-1 text-xs font-medium text-yellow-700 dark:text-yellow-400">
                        <Pin className="h-3 w-3" />
                        고정 메모
                    </div>
                    {comments
                        .filter((c) => c.pinned)
                        .map((c) => (
                            <div
                                key={`pin-${c.id}`}
                                className="text-sm pl-4 border-l-2 border-yellow-300"
                            >
                                <span className="font-medium text-xs">
                                    {c.user_profiles?.full_name || '알 수 없음'}:{' '}
                                </span>
                                {c.content}
                            </div>
                        ))}
                </div>
            )}

            <div className="max-h-[400px] overflow-y-auto">
                {comments.map((c) => renderComment(c))}
            </div>

            {/* SPEC-11 Task 9.5: 코멘트 구독 설정 */}
            <div className="flex items-center justify-between border-t pt-2">
                <div className="flex items-center gap-2">
                    {subscribed ? (
                        <Badge
                            variant="secondary"
                            className="text-[10px] cursor-pointer"
                            onClick={toggleSubscription}
                        >
                            <Bell className="h-2.5 w-2.5 mr-0.5" />
                            구독 중
                        </Badge>
                    ) : (
                        <Badge
                            variant="outline"
                            className="text-[10px] cursor-pointer"
                            onClick={toggleSubscription}
                        >
                            <BellOff className="h-2.5 w-2.5 mr-0.5" />
                            구독 안함
                        </Badge>
                    )}
                    <span className="text-[10px] text-muted-foreground">
                        새 코멘트 알림 {subscribed ? 'ON' : 'OFF'}
                    </span>
                </div>
            </div>

            {replyTo && (
                <div className="text-xs text-muted-foreground flex items-center gap-1">
                    <Reply className="h-3 w-3" />
                    답글 작성 중
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-5 text-xs"
                        onClick={() => setReplyTo(null)}
                    >
                        취소
                    </Button>
                </div>
            )}
            <div className="flex gap-2">
                <textarea
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="코멘트 작성... (@멘션 가능)"
                    className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <Button
                    size="icon"
                    onClick={handleSubmit}
                    disabled={submitting || !newComment.trim()}
                >
                    <Send className="h-4 w-4" />
                </Button>
            </div>
            <ConfirmDialog
                open={!!deleteId}
                onOpenChange={() => setDeleteId(null)}
                title="코멘트 삭제"
                description="이 코멘트를 삭제하시겠습니까?"
                confirmText="삭제"
                variant="destructive"
                onConfirm={handleDelete}
            />
        </div>
    );
}
