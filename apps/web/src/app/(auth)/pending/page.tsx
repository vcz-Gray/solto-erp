export default function PendingPage() {
    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-50">
            <div className="w-full max-w-md rounded-lg bg-white p-8 text-center shadow">
                <div className="mb-4 text-4xl">⏳</div>
                <h1 className="mb-2 text-xl font-semibold text-gray-900">관리자 승인 대기 중</h1>
                <p className="mb-6 text-sm text-gray-600">
                    회원가입이 완료되었습니다. 관리자가 승인하면 로그인할 수 있습니다.
                </p>
                <a
                    href="/login"
                    className="inline-block rounded bg-gray-100 px-4 py-2 text-sm text-gray-700 hover:bg-gray-200"
                >
                    로그인 페이지로 이동
                </a>
            </div>
        </div>
    );
}
