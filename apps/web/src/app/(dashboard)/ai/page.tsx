'use client'

import { useState, useRef, useEffect } from 'react'
import { useT } from '@/i18n/use-t';

interface Message {
  role: 'user' | 'assistant'
  content: string
}

const SUGGESTED_KEYS = [
  'q_margin',
  'q_overdue',
  'q_dluxe',
  'q_history',
  'q_superl',
  'q_ml_recolor',
] as const

function getMockResponse(question: string, _t: (k: string, en?: string) => string): string {
  if (question.toLowerCase().includes('margin') || question.includes('마진') || question.includes('利润') || question.toLowerCase().includes('lợi nhuận')) {
    return `Q1 brand margin (sample):

| Brand | Selling | Buying | Margin | Margin % |
|-------|---------|--------|--------|----------|
| Coach | $812K   | $479K  | $333K  | 41.0%    |
| MK    | $385K   | $239K  | $146K  | 38.0%    |
| KS    | $37K    | $21K   | $16K   | 42.0%    |

MK is down -1.2%p vs prior month.
Cause: SUPERL price increase ($9.80→$10.50)`
  }
  if (question.toLowerCase().includes('superl') || question.includes('미수금') || question.toLowerCase().includes('phải thu') || question.includes('应收') || question.toLowerCase().includes('overdue')) {
    return `SUPERL receivables:
Total $113K (Normal $82.9K, Warning $21.9K, Critical $8.2K)

Critical (>60d): 2 cases
- SUPERL CAM: $5,200 (72d)
- MONTEREY PH: $3,000 (65d)

Avg recovery: 48 days (improved vs 52d last month)`
  }
  if (question.toLowerCase().includes('ml') || question.includes('리컬러') || question.toLowerCase().includes('recolor') || question.includes('补色')) {
    return `ML stock available for recolor: 2 cases
1. MK SIG SM / BROWN / 50m / FULIN / FA26
2. MK SOLTO CROSSGRAIN / ACORN / 156m / FULIN / FA25

Total 206m, est. recolor cost: $450`
  }
  return `Mock answer for: "${question}"\n\nReal DB queries via MCP coming soon.`
}

export default function AIPage() {
  const t = useT('ai_assistant')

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
    setMessages((prev) => [...prev, { role: 'user', content: question }])
    setIsLoading(true)

    await new Promise((r) => setTimeout(r, 1000))

    const response = getMockResponse(question, t)
    setMessages((prev) => [...prev, { role: 'assistant', content: response }])
    setIsLoading(false)
  }

  return (
    <div className="flex flex-col h-full">
      <div className="p-6 pb-0">
        <h1 className="text-2xl font-bold">{t('title', 'AI Assistant')}</h1>
        <p className="text-sm text-muted-foreground">{t('subtitle', 'Ask anything in natural language (MCP-based).')}</p>
      </div>

      {messages.length === 0 && (
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-lg text-center space-y-6">
            <span className="text-5xl">🤖</span>
            <p className="text-muted-foreground">{t('ask_anything', 'Ask anything')}</p>
            <div className="grid grid-cols-2 gap-2">
              {SUGGESTED_KEYS.map((key) => (
                <button
                  key={key}
                  onClick={() => handleSend(t(key))}
                  className="text-left text-sm px-4 py-3 rounded-lg border hover:bg-muted transition-colors"
                >
                  💡 {t(key)}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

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
                {t('analyzing', '🤖 Analyzing...')}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="border-t p-4">
        <form
          onSubmit={(e) => { e.preventDefault(); handleSend() }}
          className="flex gap-3 max-w-3xl mx-auto"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('input_placeholder', 'Type your question...')}
            className="flex-1 h-10 rounded-md border border-input bg-background px-4 text-sm"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="h-10 px-6 rounded-md bg-primary text-primary-foreground text-sm disabled:opacity-50"
          >
            {t('send', 'Send')}
          </button>
        </form>
      </div>
    </div>
  )
}
