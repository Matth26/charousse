'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export default function RefreshPreviewOnSave(): null {
  const router = useRouter()

  useEffect(() => {
    const adminWindow = window.opener || window.parent
    if (adminWindow === window) return

    const refresh = (event: MessageEvent) => {
      if (
        event.origin === window.location.origin &&
        event.source === adminWindow &&
        event.data?.type === 'payload-document-event'
      ) {
        router.refresh()
      }
    }

    window.addEventListener('message', refresh)
    adminWindow.postMessage({ type: 'payload-live-preview', ready: true }, window.location.origin)
    return () => window.removeEventListener('message', refresh)
  }, [router])

  return null
}
