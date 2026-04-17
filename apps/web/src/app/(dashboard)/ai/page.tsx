'use client'

import { useState, useRef, useEffect } from 'react'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

const SUGGESTED_QUESTIONS = [
  '이번 달 브랜드별 마진 비교해줘',
  '미수금 60일 초과 현황',
  'DLUXE에서 온 미처리 PO',
  'T-79788-88 전체 이력',
  'SUPERL 미수금 현황',
  'ML 재고 중 리컬러 가능한 것',
]

// 목업 AI 응답
function getMockResponse(question: string): string {
  if (question.includes('마진')) {
    return `4월 브랜드별 마진 현황입니다:

| 브랜드 | 매출 | 매입 | 마진 | 마진율 |
|--------|------|------|------|--------|
| Coach | $812K | $479K | $333K | 41.0% |
| MK | $385K | $239K | $146K | 38.0% |
| KS | $37K | $21K | $16K | 42.0% |

MK가 전월 대비 -1.2%p 하락했습니다.
주요 원인: SUPERL 단가 인상 ($9.80→$10.50)`
  }
  if (question.includes('미수금') || question.includes('SUPERL')) {
    return `SUPERL 그룹 미수금 현황:
총 $113K (정상 $82.9K, 주의 $21.9K, 위험 $8.2K)

위험(60일↑): 2건
- SUPERL CAM: $5,200 (72일 경과)
- MONTEREY PH: $3,000 (65일 경과)

평균 회수일: 48일 (전월 52일 대비 개선)`
  }
  if (question.includes('ML') || question.includes('리컬러')) {
    return `리컬러 가능 ML 재고 2건:
1. MK SIG SM / BROWN / 50m / FULIN / FA26 시즌
2. MK SOLTO CROSSGRAIN / ACORN / 156m / FULIN / FA25 시즌

총 206m, 리컬러 비용 추정: $450`
  }
  return `"${question}"에 대한 답변입니다.

현재 목업 모드로 실제 DB 조회는 지원되지 않습니다.
DB 연동 후에는 MCP Tools를 통해 실시간 데이터를 조회합니다.`
}

export default function AIPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight)
  }, [messages])

  const handleSend = async (text?: string) => {
    const question = text || input
    if (!question.trim()) return

    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: question }])
    setIsLoading(true)

    // 목업 딜레이
    await new Promise(r => setTimeout(r, 1000))

    const response = getMockResponse(question)
    setMessages(prev => [...prev, { role: 'assistant', content: response }])
    setIsLoading(false)
  }

  return (
    <div className="flex flex-col h-full">
      <div className="p-6 pb-0">
        <h1 className="text-2xl font-bold">AI 어시스턴트</h1>
        <p className="text-sm text-muted-foreground">ERP 데이터를 자연어로 질의합니다. (MCP 기반)</p>
      </div>

      {/* 추천 질문 (대화 없을 때) */}
      {messages.length === 0 && (
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-lg text-center space-y-6">
            <span className="text-5xl">🤖</span>
            <p className="text-muted-foreground">무엇이든 물어보세요</p>
            <div className="grid grid-cols-2 gap-2">
              {SUGGESTED_QUESTIONS.map((q, i) => (
                <button
                  key={i}
                  onClick={() => handleSend(q)}
                  className="text-left text-sm px-4 py-3 rounded-lg border hover:bg-muted transition-colors"
                >
                  💡 {q}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 채팅 영역 */}
      {messages.length > 0 && (
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-2xl rounded-lg px-4 py-3 ${
                msg.role === 'user'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted'
              }`}>
                <pre className="text-sm whitespace-pre-wrap font-sans">{msg.content}</pre>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-muted rounded-lg px-4 py-3 text-sm text-muted-foreground">
                🤖 분석 중...
              </div>
            </div>
          )}
        </div>
      )}

      {/* 입력 */}
      <div className="border-t p-4">
        <form
          onSubmit={e => { e.preventDefault(); handleSend() }}
          className="flex gap-3 max-w-3xl mx-auto"
        >
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="질문을 입력하세요..."
            className="flex-1 h-10 rounded-md border border-input bg-background px-4 text-sm"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="h-10 px-6 rounded-md bg-primary text-primary-foreground text-sm disabled:opacity-50"
          >
            전송
          </button>
        </form>
      </div>
    </div>
  )
}
