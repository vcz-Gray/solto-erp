'use client'

import { useState } from 'react'

const MOCK_USERS = [
  { id: '1', name: 'Stanley', email: 'stanley@solto.biz', role: 'mk_order', dept: 'MK 오더팀', location: 'KR', is_active: true, last_login: '2026-04-15 10:23' },
  { id: '2', name: 'Darlene', email: 'darlene@solto.biz', role: 'coach_order', dept: 'Coach 오더팀', location: 'KR', is_active: true, last_login: '2026-04-15 09:50' },
  { id: '3', name: 'Julia', email: 'julia@solto.biz', role: 'vn_sales', dept: 'VN Sales', location: 'VN', is_active: true, last_login: '2026-04-15 08:30' },
  { id: '4', name: 'James', email: 'james@solto.biz', role: 'mk_dev', dept: '개발팀', location: 'KR', is_active: true, last_login: '2026-04-14 18:00' },
  { id: '5', name: 'Michael Chang', email: 'michael@solto.biz', role: 'executive', dept: '경영진', location: 'KR', is_active: true, last_login: '2026-04-14 17:30' },
]

const PENDING_USERS = [
  { id: 'p1', name: '', email: 'newuser@solto.biz', created_at: '2026-04-15 09:00' },
  { id: 'p2', name: 'Tiana', email: 'tiana@solto.biz', created_at: '2026-04-14 14:00' },
]

export default function AdminUsersPage() {
  const [tab, setTab] = useState<'active' | 'pending'>('active')

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">사용자 관리</h1>

      <div className="flex gap-1">
        <button
          onClick={() => setTab('active')}
          className={`px-4 py-2 text-sm rounded-md ${tab === 'active' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
        >활성 사용자 ({MOCK_USERS.length})</button>
        <button
          onClick={() => setTab('pending')}
          className={`px-4 py-2 text-sm rounded-md ${tab === 'pending' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
        >승인 대기 ({PENDING_USERS.length})</button>
      </div>

      {tab === 'active' ? (
        <div className="card-elevated">
          <table className="erp-table">
            <thead>
              <tr>
                <th className="text-left">이름</th>
                <th className="text-left">이메일</th>
                <th className="text-left">역할</th>
                <th className="text-left">부서</th>
                <th className="text-center">위치</th>
                <th className="text-left">최근 로그인</th>
                <th className="text-center">상태</th>
                <th className="text-center">액션</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_USERS.map(u => (
                <tr key={u.id} className="">
                  <td className="font-medium">{u.name}</td>
                  <td className="text-xs">{u.email}</td>
                  <td className=""><span className="px-1.5 py-0.5 rounded bg-muted text-xs">{u.role}</span></td>
                  <td className="">{u.dept}</td>
                  <td className="text-center">{u.location === 'KR' ? '🇰🇷' : '🇻🇳'}</td>
                  <td className="p-2 text-xs text-muted-foreground">{u.last_login}</td>
                  <td className="text-center">{u.is_active ? '✅' : '❌'}</td>
                  <td className="text-center">
                    <button className="text-xs text-primary hover:underline">편집</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card-elevated">
          <table className="erp-table">
            <thead>
              <tr>
                <th className="text-left">이메일</th>
                <th className="text-left">이름</th>
                <th className="text-left">신청일</th>
                <th className="text-center">액션</th>
              </tr>
            </thead>
            <tbody>
              {PENDING_USERS.map(u => (
                <tr key={u.id} className="">
                  <td className="font-medium">{u.email}</td>
                  <td className="">{u.name || <span className="text-muted-foreground">미입력</span>}</td>
                  <td className="text-xs">{u.created_at}</td>
                  <td className="p-2 text-center space-x-2">
                    <button
                      onClick={() => alert('역할/부서 선택 모달 → 승인')}
                      className="px-3 py-1 text-xs bg-primary text-primary-foreground rounded hover:bg-primary/90"
                    >승인</button>
                    <button className="px-3 py-1 text-xs border rounded hover:bg-muted">거부</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
