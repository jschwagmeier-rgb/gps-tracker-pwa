import { createClient } from '@supabase/supabase-js'

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- untyped admin client; response types are cast at call sites
type AdminClient = ReturnType<typeof createClient<any>>

let _admin: AdminClient | null = null

export function getServiceAdmin(): AdminClient {
  if (_admin) return _admin
  _admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  )
  return _admin
}
