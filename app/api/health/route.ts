import { NextResponse } from 'next/server'

const BUILD_TIME = new Date().toISOString()

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    buildTime: BUILD_TIME,
    uptime: process.uptime(),
  })
}
