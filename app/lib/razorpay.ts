import crypto from 'crypto'

// Razorpay configuration
const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || ''
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || ''

const RAZORPAY_API_BASE = 'https://api.razorpay.com/v1'

// Helper to make authenticated Razorpay API calls
async function razorpayRequest(
  endpoint: string,
  method: 'GET' | 'POST' | 'PATCH' = 'GET',
  body?: Record<string, unknown>
) {
  const auth = Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64')
  
  const response = await fetch(`${RAZORPAY_API_BASE}${endpoint}`, {
    method,
    headers: {
      'Authorization': `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error?.description || 'Razorpay API error')
  }

  return data
}

/**
 * Create a Razorpay order for one-time payment
 */
export async function createOrder({
  amount,
  currency = 'INR',
  receipt,
  notes,
}: {
  amount: number // Amount in paise (e.g., 49900 for ₹499)
  currency?: string
  receipt: string
  notes?: Record<string, string>
}) {
  return razorpayRequest('/orders', 'POST', {
    amount,
    currency,
    receipt,
    notes,
  })
}

/**
 * Verify Razorpay payment signature
 */
export function verifyPaymentSignature({
  orderId,
  paymentId,
  signature,
}: {
  orderId: string
  paymentId: string
  signature: string
}): boolean {
  // An empty secret would let anyone compute a valid signature
  if (!RAZORPAY_KEY_SECRET) return false

  const expectedSignature = crypto
    .createHmac('sha256', RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex')

  return expectedSignature === signature
}

/**
 * Fetch payment details from Razorpay
 */
export async function fetchPayment(paymentId: string) {
  return razorpayRequest(`/payments/${paymentId}`)
}

/**
 * Get the public Razorpay Key ID (safe to expose to client)
 */
export function getPublicKey(): string {
  return RAZORPAY_KEY_ID
}

/**
 * Check if Razorpay is configured
 */
export function isConfigured(): boolean {
  return Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET)
}
