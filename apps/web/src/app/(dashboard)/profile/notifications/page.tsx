import { redirect } from 'next/navigation'

// /profile/notifications 는 /profile?tab=notifications 로 통합 (탭 UI 사용)
export default function NotificationSettingsPage() {
  redirect('/profile')
}
