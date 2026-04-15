import Link from 'next/link';
import { Clock } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@solto/ui';

export default function PendingPage() {
    return (
        <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
            <Card className="w-full max-w-sm text-center">
                <CardHeader>
                    <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                        <Clock className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <CardTitle className="text-xl font-semibold">승인 대기 중</CardTitle>
                    <CardDescription>
                        관리자 승인 후 로그인할 수 있습니다. 승인이 완료되면 등록하신 이메일로
                        안내드리겠습니다.
                    </CardDescription>
                </CardHeader>

                <CardContent />

                <CardFooter className="justify-center">
                    <Link
                        href="/login"
                        className="text-sm text-primary underline-offset-4 hover:underline"
                    >
                        로그인 페이지로 돌아가기
                    </Link>
                </CardFooter>
            </Card>
        </div>
    );
}
