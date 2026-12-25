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
    const { email, password } = body as { email: string; password: string };

    if (!email?.trim() || !password?.trim()) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = saafStore.users.find((u) => u.email === cleanEmail);
    if (!user || (user.passwordHash && user.passwordHash !== hashPassword(password))) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    let devCode: string | undefined;
    if (user.role === 'DRIVER' && !user.emailVerified) {
      devCode = String(Math.floor(100000 + Math.random() * 900000));
      user.otpCode = devCode;
    }

    return NextResponse.json({
      user: sanitizeUser(user),
      requiresDriverVerification: user.role === 'DRIVER' && !user.emailVerified,
      devVerificationCode: devCode,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Login failed' },
      { status: 500 }
    );
  }
}
