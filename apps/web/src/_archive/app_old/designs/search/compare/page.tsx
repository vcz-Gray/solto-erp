'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, Button, Badge } from '@solto/ui';
import { ArrowRight, Image as ImageIcon, GitCompare } from 'lucide-react';

export default function DesignComparePage() {
    const searchParams = useSearchParams();
    const leftUrl = searchParams.get('left');
    const rightUrl = searchParams.get('right');
    const leftCode = searchParams.get('leftCode') || '신규 도안';
    const rightCode = searchParams.get('rightCode') || '기존 도안';
    const similarity = searchParams.get('similarity');

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">도안 비교</h1>
                {similarity && (
                    <Badge variant="secondary" className="text-lg px-4 py-1">
                        유사도: {(Number(similarity) * 100).toFixed(1)}%
                    </Badge>
                )}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm">{leftCode} (신규)</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="aspect-square bg-muted rounded-lg overflow-hidden flex items-center justify-center">
                            {leftUrl ? (
                                <img
                                    src={leftUrl}
                                    alt={leftCode}
                                    className="object-contain w-full h-full"
                                />
                            ) : (
                                <ImageIcon className="size-16 text-muted-foreground" />
                            )}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm">{rightCode} (기존)</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="aspect-square bg-muted rounded-lg overflow-hidden flex items-center justify-center">
                            {rightUrl ? (
                                <img
                                    src={rightUrl}
                                    alt={rightCode}
                                    className="object-contain w-full h-full"
                                />
                            ) : (
                                <ImageIcon className="size-16 text-muted-foreground" />
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="text-sm">추천 액션</CardTitle>
                </CardHeader>
                <CardContent>
                    {Number(similarity) >= 0.85 ? (
                        <div className="p-4 bg-green-50 rounded-lg text-sm text-green-700 space-y-2">
                            <p className="font-medium">높은 유사도 — 기존 리핏 파일 활용 가능</p>
                            <p>
                                기존 도안의 리핏 파일을 재사용하거나 약간의 수정으로 활용할 수
                                있습니다.
                            </p>
                            <Button size="sm" variant="outline">
                                기존 리핏 파일 보기 <ArrowRight className="size-4 ml-1" />
                            </Button>
                        </div>
                    ) : Number(similarity) >= 0.5 ? (
                        <div className="p-4 bg-yellow-50 rounded-lg text-sm text-yellow-700 space-y-2">
                            <p className="font-medium">중간 유사도 — 참고용으로 활용</p>
                            <p>기존 도안을 참고하되, 새로운 리핏 작업이 필요할 수 있습니다.</p>
                        </div>
                    ) : (
                        <div className="p-4 bg-gray-50 rounded-lg text-sm text-gray-700 space-y-2">
                            <p className="font-medium">낮은 유사도 — 신규 리핏 작업 필요</p>
                            <p>유사한 기존 도안이 없습니다. 신규 리핏 작업을 의뢰하세요.</p>
                            <Button size="sm" variant="outline">
                                리핏 작업 의뢰 <ArrowRight className="size-4 ml-1" />
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
