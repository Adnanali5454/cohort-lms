import { NextResponse } from 'next/server'

// Check if Google OAuth is properly configured
const isGoogleConfigured =
  process.env.GOOGLE_CLIENT_ID &&
  process.env.GOOGLE_CLIENT_SECRET &&
  !process.env.GOOGLE_CLIENT_ID.includes('your-') &&
  !process.env.GOOGLE_CLIENT_SECRET.includes('your-')

// GET /api/auth/providers - Return available auth providers
export async function GET() {
  return NextResponse.json({
    providers: {
      credentials: true,
      google: isGoogleConfigured,
    },
  })
}
