import { createFileRoute, redirect } from '@tanstack/react-router'

import { UiPreview } from '@/features/ui-preview'
import { resolveAuthentication } from '@/lib/auth-session'
import { useAuthStore } from '@/stores/auth-store'

export const Route = createFileRoute('/ui-preview')({
  beforeLoad: async () => {
    await resolveAuthentication()

    const { auth } = useAuthStore.getState()
    if (!auth.user || !auth.accessToken) {
      throw redirect({ to: '/sign-in', search: { redirect: '/ui-preview' } })
    }
  },
  component: UiPreview,
})
