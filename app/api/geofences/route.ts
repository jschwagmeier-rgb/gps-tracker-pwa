import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getServiceAdmin } from '@/lib/supabase/admin'
import { polygonAreaSqm } from '@/lib/location/geo'
import type { Geofence, LatLon } from '@/lib/supabase/types'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json() as { name: string; polygon_points: LatLon[] }
  if (!body.name || !Array.isArray(body.polygon_points) || body.polygon_points.length < 3) {
    return NextResponse.json({ error: 'name and polygon_points (min 3) required' }, { status: 400 })
  }

  const area_sqm = polygonAreaSqm(body.polygon_points)

  const admin = getServiceAdmin()
  const { data, error } = await admin
    .from('geofences')
    .insert({
      user_id: user.id,
      name: body.name,
      polygon_points: body.polygon_points,
      area_sqm,
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ data: data as Geofence }, { status: 201 })
}

export async function GET() {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const admin = getServiceAdmin()
  const { data, error } = await admin
    .from('geofences')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ data: data as Geofence[] })
}
