import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { hashPassword, setSessionCookie } from '@/lib/auth'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, email, password, phone, governorate, city, address } = body

    if (!name || !email || !password || !phone || !governorate || !city || !address) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 })
    }

    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 })
    }

    const existing = await db.user.findUnique({ where: { email: email.toLowerCase().trim() } })
    if (existing) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 409 })
    }

    const user = await db.user.create({
      data: {
        email: email.toLowerCase().trim(),
        passwordHash: hashPassword(password),
        name,
        role: 'MARKETER',
        status: 'PENDING',
        phone,
        governorate,
        city,
        address,
        wallet: { create: {} },
      },
    })

    // Notify all admins
    const admins = await db.user.findMany({ where: { role: 'ADMIN' } })
    await db.notification.createMany({
      data: admins.map((a) => ({
        userId: a.id,
        title: 'New Marketer Registration',
        message: `${name} has registered and is pending approval.`,
        type: 'REGISTRATION',
        relatedEntityType: 'USER',
        relatedEntityId: user.id,
      })),
    })

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      status: user.status,
    })

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        status: user.status,
        phone: user.phone,
        governorate: user.governorate,
        city: user.city,
        address: user.address,
      }
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Registration failed' }, { status: 500 })
  }
}
