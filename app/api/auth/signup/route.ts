import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { saafStore, UserRecord } from '@/lib/saaf-store';

function hashPassword(pw: string): string {
  return crypto.createHash('sha256').update(pw).digest('hex');
}

function sanitizeUser(u: UserRecord) {
  const { passwordHash: _ph, otpCode: _otp, ...safe } = u;
  return safe;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, password, role, district, truckId } = body as {
      name: string;
      email: string;
      password: string;
      role?: 'CITIZEN' | 'DRIVER';
      district?: string;
      truckId?: string;
    };

    if (!name?.trim() || !email?.trim() || !password?.trim()) {
      return NextResponse.json(
        { error: 'Name, email, and password are required' },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = saafStore.users.find((u) => u.email === cleanEmail);
    if (existing) {
      return NextResponse.json(
        { error: 'An account with this email already exists. Please sign in.' },
        { status: 409 }
      );
    }

    const userRole = role === 'DRIVER' ? 'DRIVER' : 'CITIZEN';
    const otpCode =
      userRole === 'DRIVER'
        ? String(Math.floor(100000 + Math.random() * 900000))
        : undefined;

    const newUser: UserRecord = {
      id: `usr-${Date.now()}`,
      name: name.trim(),
      email: cleanEmail,
      passwordHash: hashPassword(password),
      provider: 'EMAIL',
      role: userRole,
      emailVerified: userRole === 'CITIZEN',
      district: district || 'Karachi South',
      truckId: userRole === 'DRIVER' ? truckId || 'KHI-TRK-04' : undefined,
      otpCode,
      createdAt: new Date().toISOString(),
    };

    saafStore.users.push(newUser);

    return NextResponse.json(
      {
        user: sanitizeUser(newUser),
        requiresDriverVerification: userRole === 'DRIVER',
        devVerificationCode: otpCode,
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Signup failed' },
      { status: 500 }
    );
  }
}
