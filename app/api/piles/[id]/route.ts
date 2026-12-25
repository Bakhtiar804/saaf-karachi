import { NextRequest, NextResponse } from 'next/server';
import { saafStore, uploadImageToCloudinary } from '@/lib/saaf-store';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const { action, volunteerName, afterPhotoBase64 } = body as {
      action: 'CLAIM' | 'DONE';
      volunteerName: string;
      afterPhotoBase64?: string;
    };

    const pile = saafStore.piles.find((p) => p.id === id);
    if (!pile) {
      return NextResponse.json({ error: 'Pile not found' }, { status: 404 });
    }

    if (action === 'CLAIM') {
      pile.status = 'CLAIMED';
      pile.claimedBy = volunteerName || 'Volunteer';
      return NextResponse.json({ pile, pointsAwarded: 0 });
    }

    if (action === 'DONE') {
      pile.status = 'CLEANED';
      pile.claimedBy = volunteerName || pile.claimedBy || 'Volunteer';
      if (afterPhotoBase64) {
        pile.afterPhotoUrl = await uploadImageToCloudinary(afterPhotoBase64);
      }
      pile.civicPointsAwarded = 50;
      return NextResponse.json({ pile, pointsAwarded: 50 });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update pile' },
      { status: 500 }
    );
  }
}
