import { NextRequest, NextResponse } from 'next/server';
import { saafStore, UserRecord } from '@/lib/saaf-store';

function sanitizeUser(u: UserRecord) {
  const { passwordHash: _ph, otpCode: _otp, ...safe } = u;
  return safe;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { provider, email, name, role, district, truckId } = body as {
      provider: 'GOOGLE' | 'FACEBOOK';
      email: string;
      name: string;
      role?: 'CITIZEN' | 'DRIVER';
      district?: string;
      truckId?: string;
    };

    if (!provider || !email?.trim()) {
      return NextResponse.json(
        { error: 'Provider and email are required' },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    let user = saafStore.users.find((u) => u.email === cleanEmail);

    if (!user) {
      const userRole = role === 'DRIVER' ? 'DRIVER' : 'CITIZEN';
      const otpCode =
        userRole === 'DRIVER'
          ? String(Math.floor(100000 + Math.random() * 900000))
          : undefined;

      user = {
        id: `usr-${Date.now()}`,
        name: name?.trim() || cleanEmail.split('@')[0],
        email: cleanEmail,
        provider,
        role: userRole,
        emailVerified: userRole === 'CITIZEN',
        district: district || 'Karachi South',
        truckId: userRole === 'DRIVER' ? truckId || 'KHI-TRK-04' : undefined,
        otpCode,
        createdAt: new Date().toISOString(),
      };
      saafStore.users.push(user);
    }

    let devCode = user.otpCode;
    if (user.role === 'DRIVER' && !user.emailVerified && !devCode) {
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
      { error: err instanceof Error ? err.message : 'Social auth failed' },
      { status: 500 }
    );
  }
}
