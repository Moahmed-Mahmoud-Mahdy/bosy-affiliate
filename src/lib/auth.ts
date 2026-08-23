import { db } from '@/lib/db'
import { cookies } from 'next/headers'
import crypto from 'crypto'

// Simple password hashing using scrypt (Node built-in, no external deps)
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':')
  if (!salt || !hash) return false
  const testHash = crypto.scryptSync(password, salt, 64).toString('hex')
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(testHash, 'hex'))
}

// Simple JWT-like token using HMAC
const SECRET = process.env.JWT_SECRET || 'bosy-affiliate-secret-key-change-in-prod'

export interface SessionPayload {
  userId: string
  email: string
  role: string
  name: string
  status: string
}

function base64url(str: string): string {
  return Buffer.from(str).toString('base64url')
}

function fromBase64url(str: string): string {
  return Buffer.from(str, 'base64url').toString('utf8')
}

export function signToken(payload: SessionPayload): string {
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const body = base64url(JSON.stringify({ ...payload, iat: Date.now() }))
  const data = `${header}.${body}`
  const signature = crypto.createHmac('sha256', SECRET).update(data).digest('base64url')
  return `${data}.${signature}`
}

export function verifyToken(token: string): SessionPayload | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const [header, body, signature] = parts
    const data = `${header}.${body}`
    const expectedSig = crypto.createHmac('sha256', SECRET).update(data).digest('base64url')
    if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSig))) return null
    const payload = JSON.parse(fromBase64url(body))
    // Token expires in 7 days
    if (Date.now() - payload.iat > 7 * 24 * 60 * 60 * 1000) return null
    return payload as SessionPayload
  } catch {
    return null
  }
}

const SESSION_COOKIE = 'bosy_session'

export async function setSessionCookie(payload: SessionPayload) {
  const token = signToken(payload)
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60, // 7 days
    path: '/',
  })
}

export async function clearSessionCookie() {
  const cookieStore = await cookies()
  cookieStore.delete(SESSION_COOKIE)
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value
  if (!token) return null
  return verifyToken(token)
}

export async function getCurrentUser() {
  const session = await getSession()
  if (!session) return null
  const user = await db.user.findUnique({
    where: { id: session.userId },
    include: { wallet: true },
  })
  if (!user) return null
  return user
}

export async function requireAdmin() {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') {
    return null
  }
  return user
}

export async function requireMarketer() {
  const user = await getCurrentUser()
  if (!user || user.role !== 'MARKETER') return null
  // BR-001: Marketer cannot create orders unless approved
  if (user.status !== 'APPROVED' && user.status !== 'ACTIVE') return null
  return user
}

export async function requireAuth() {
  const user = await getCurrentUser()
  if (!user) return null
  if (user.role === 'MARKETER' && user.status !== 'APPROVED' && user.status !== 'ACTIVE') return null
  return user
}
