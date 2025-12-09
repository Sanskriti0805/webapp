import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/db/prisma';
import bcrypt from 'bcryptjs';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email, phone, dateOfBirth, gender, password, consentToAlerts } = body;

    if (!name || !email || !phone || !dateOfBirth || !gender || !password) {
      return NextResponse.json(
        { success: false, error: 'All fields are required' },
        { status: 400 }
      );
    }

    // Check if patient already exists
    const existingPatient = await prisma.patient.findFirst({
      where: {
        OR: [
          { email },
          { phone },
        ],
      },
    });

    if (existingPatient) {
      return NextResponse.json(
        { success: false, error: 'An account with this email or phone already exists' },
        { status: 409 }
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create patient
    const patient = await prisma.patient.create({
      data: {
        name,
        email,
        phone,
        dateOfBirth: new Date(dateOfBirth),
        gender,
        password: hashedPassword,
        consentToAlerts: consentToAlerts || false,
        medicalHistory: [],
        allergies: [],
        currentMedications: [],
      },
    });

    // Create session cookie
    const cookieStore = await cookies();
    cookieStore.set('patient_session', patient.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return NextResponse.json({
      success: true,
      patient: {
        id: patient.id,
        name: patient.name,
        email: patient.email,
        phone: patient.phone,
      },
    });
  } catch (error) {
    console.error('Error signing up:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

