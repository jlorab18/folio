import type { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

/** Datos personales guardados en user_metadata de Supabase Auth (sin tablas extra). */
export interface Profile {
  firstName: string
  lastName: string
  fullName: string
  initials: string
  email: string
}

export function getProfile(user: User | null | undefined): Profile {
  const meta = (user?.user_metadata ?? {}) as { first_name?: string; last_name?: string }
  const firstName = (meta.first_name ?? '').trim()
  const lastName = (meta.last_name ?? '').trim()
  const email = user?.email ?? ''
  const fullName = [firstName, lastName].filter(Boolean).join(' ')
  const initials = (fullName || email)
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
  return { firstName, lastName, fullName, initials, email }
}

export async function updateName(firstName: string, lastName: string) {
  const { error } = await supabase.auth.updateUser({
    data: { first_name: firstName.trim(), last_name: lastName.trim() },
  })
  if (error) throw new Error(error.message)
}

export async function updatePassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw new Error(error.message)
}
