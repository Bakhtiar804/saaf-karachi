import { NextRequest, NextResponse } from 'next/server';
import { saafStore, UserRecord } from '@/lib/saaf-store';

function sanitizeUser(u: UserRecord) {
  const { passwordHash: _ph, otpCode: _otp, ...safe } = u;
  return safe;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, code, truckId, district, resend } = body as {
      email: string;
      code?: string;
      truckId?: string;
      district?: string;
      resend?: boolean;
    };

    const cleanEmail = email?.trim().toLowerCase();
    const user = saafStore.users.find((u) => u.email === cleanEmail);
    if (!user) {
      return NextResponse.json({ error: 'Driver account not found' }, { status: 404 });
    }

    if (resend) {
      const nextCode = String(Math.floor(100000 + Math.random() * 900000));
      user.otpCode = nextCode;
      return NextResponse.json({
        sent: true,
        devVerificationCode: nextCode,
      });
    }

    if (!code?.trim() || (user.otpCode && user.otpCode !== code.trim())) {
      return NextResponse.json(
        { error: 'Invalid verification code. Please check your Gmail code.' },
        { status: 400 }
      );
    }

    user.emailVerified = true;
    user.role = 'DRIVER';
    if (truckId?.trim()) user.truckId = truckId.trim().toUpperCase();
    if (district?.trim()) user.district = district.trim();
    user.otpCode = undefined;

    return NextResponse.json({
      verified: true,
      user: sanitizeUser(user),
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Driver verification failed' },
      { status: 500 }
    );
  }
}
