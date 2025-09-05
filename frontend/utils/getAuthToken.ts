// frontend/utils/getAuthToken.ts
'use client'

import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'

const supabase = createClientComponentClient()

/**
 * Return a valid JWT for Authorization. If none, return null.
 */
export async function getAuthToken(): Promise<string | null> {
  try {
    // 1) Get current session (this will NOT create one if none exists)
    const { data: { session }, error: sessionError } = await supabase.auth.getSession()
    if (sessionError) {
      console.warn('getSession error:', sessionError.message)
      return null
    }
    if (!session) {
      // No session at all → user must (re)login
      return null
    }

    // 2) If token still valid for > 5 min, use it as-is
    const now = Math.floor(Date.now() / 1000)
    const fiveMinutes = 5 * 60
    const exp = session.expires_at ?? 0
    if (exp - now > fiveMinutes) {
      return session.access_token
    }

    // 3) Token expiring soon → refresh using existing refresh_token
    if (!session.refresh_token) {
      // Defensive: session exists but no refresh token (rare) → force re-login
      await supabase.auth.signOut()
      return null
    }

    const { data: refreshed, error: refreshError } = await supabase.auth.refreshSession({
      refresh_token: session.refresh_token,
    })

    if (refreshError) {
      console.error('refreshSession error:', refreshError.message)
      await supabase.auth.signOut()
      return null
    }

    return refreshed.session?.access_token ?? null
  } catch (err) {
    console.error('getAuthToken fatal error:', err)
    return null
  }
}
