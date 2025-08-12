import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const q = (searchParams.get('q') || '').trim()
    if (!q) {
      return NextResponse.json({ success: true, data: [] })
    }

    const patients = await prisma.patient.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: q } },
          { email: { contains: q } },
          { phone: { contains: q } },
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
      },
    })

    return NextResponse.json({ success: true, data: patients })
  } catch (error) {
    console.error('Patient search error:', error)
    return NextResponse.json({ error: 'Failed to search patients' }, { status: 500 })
  }
} 