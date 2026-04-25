import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getServiceAdmin } from '@/lib/supabase/admin'
import type { Location } from '@/lib/supabase/types'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json() as { lat: number; lon: number; accuracy?: number; timestamp?: string }
  if (typeof body.lat !== 'number' || typeof body.lon !== 'number') {
    return NextResponse.json({ error: 'lat and lon required' }, { status: 400 })
  }

  const admin = getServiceAdmin()
  const { data, error } = await admin
    .from('locations')
    .insert({
      user_id: user.id,
      lat: body.lat,
      lon: body.lon,
      accuracy: body.accuracy ?? null,
      timestamp: body.timestamp ?? new Date().toISOString(),
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ data: data as Location }, { status: 201 })
}

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const limit = Math.min(Number(searchParams.get('limit') ?? '500'), 2000)

  const admin = getServiceAdmin()
  const { data, error } = await admin
    .from('locations')
    .select('*')
    .eq('user_id', user.id)
    .order('timestamp', { ascending: true })
    .limit(limit)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ data: data as Location[] })
}
