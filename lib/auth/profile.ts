import { createClient } from '@/lib/supabase/server'

export type AccountRole = 'passenger' | 'government'

export interface SessionProfile {
  userId: string
  email: string | null
  role: AccountRole
  displayName: string | null
}

export async function getSessionProfile(): Promise<SessionProfile | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data: roleRow } = await supabase
    .from('user_roles')
    .select('role, display_name')
    .eq('user_id', user.id)
    .maybeSingle()

  const role: AccountRole = roleRow?.role === 'government' ? 'government' : 'passenger'
  return {
    userId: user.id,
    email: user.email ?? null,
    role,
    displayName: roleRow?.display_name ?? (user.user_metadata?.display_name as string | undefined) ?? null,
  }
}
