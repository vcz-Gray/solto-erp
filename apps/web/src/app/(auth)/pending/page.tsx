export default function PendingPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background">
      <div className="w-full max-w-md space-y-4 p-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-yellow-100">
          <span className="text-2xl">⏳</span>
        </div>
        <h1 className="text-xl font-bold">승인 대기 중</h1>
        <p className="text-muted-foreground">
          가입 신청이 완료되었습니다.<br />
          관리자가 승인하면 시스템을 사용할 수 있습니다.
        </p>
        <p className="text-sm text-muted-foreground">
          문의: 관리자에게 연락해주세요.
        </p>
        <a
          href="/login"
          className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent"
        >
          로그인 페이지로
        </a>
      </div>
    </main>
  )
}
