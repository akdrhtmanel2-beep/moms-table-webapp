import { NextRequest } from 'next/server'
import { readSettings, writeSettings } from '@/lib/settings'

export async function GET() {
  return Response.json(readSettings())
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const updated = writeSettings(body)
    return Response.json(updated)
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 })
  }
}
